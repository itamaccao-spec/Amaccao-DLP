import { SMTPServer } from 'smtp-server';
import { simpleParser } from 'mailparser';
import nodemailer from 'nodemailer';
import { config } from './config.js';
import { ensureIdentity, getPolicy, reportEmail } from './client.js';
import { scanAttachments } from './rules.js';
import { encryptBuffer } from './crypto.js';

// Relay SMTP: nhận thư, quét đính kèm theo bannedExtensions. Vi phạm + mode=block thì từ chối;
// còn lại chuyển tiếp lên máy chủ mail thật. Chỉ áp cho mail hosting nội bộ đi qua relay này.
const id = await ensureIdentity();
console.log('mail-relay đã đăng ký, deviceId=%d', id.deviceId);

const forwarder = nodemailer.createTransport({
  host: config.upstreamHost,
  port: config.upstreamPort,
  secure: false,
});

const server = new SMTPServer({
  authOptional: true,
  async onData(stream, session, callback) {
    try {
      const chunks: Buffer[] = [];
      for await (const chunk of stream) chunks.push(chunk as Buffer);
      const raw = Buffer.concat(chunks);

      const parsed = await simpleParser(raw);
      const attachments = (parsed.attachments ?? []).map((a) => ({
        filename: a.filename ?? '',
        size: a.size ?? 0,
      }));

      const policy = await getPolicy(id).catch(() => ({
        version: 0,
        mode: 'block' as const,
        content: { bannedExtensions: [] as string[], monitoring: { encryptOnSend: false } },
        encryptionKey: undefined as string | undefined,
      }));
      const result = scanAttachments(attachments, policy.content.bannedExtensions ?? []);
      const detail = {
        from: parsed.from?.text ?? null,
        subject: parsed.subject ?? null,
        offending: result.offending,
      };

      if (result.blocked && policy.mode === 'block') {
        await reportEmail(id, 'blocked', 'Đính kèm bị cấm qua mail', detail).catch(() => {});
        return callback(new Error('550 Đính kèm bị cấm theo chính sách DLP công ty'));
      }

      const to = session.envelope.rcptTo.map((r) => r.address);
      const from = session.envelope.mailFrom ? session.envelope.mailFrom.address : '';
      const key = policy.encryptionKey;
      const doEncrypt = policy.content.monitoring?.encryptOnSend === true && attachments.length > 0 && !!key;

      if (doEncrypt) {
        // Thay đính kèm bằng bản mã hoá .amcenc: người ngoài không mở được, máy có agent DLP mới giải mã.
        await forwarder.sendMail({
          from: parsed.from?.text ?? from,
          to,
          subject: parsed.subject ?? undefined,
          text: parsed.text ?? undefined,
          html: typeof parsed.html === 'string' ? parsed.html : undefined,
          attachments: (parsed.attachments ?? []).map((a) => ({
            filename: `${a.filename ?? 'file'}.amcenc`,
            content: encryptBuffer(a.content, key as string),
          })),
        });
        await reportEmail(id, 'logged', 'Đã mã hoá đính kèm email gửi ra ngoài', detail).catch(() => {});
      } else {
        await forwarder.sendMail({ envelope: { from, to }, raw });
        if (result.offending.length > 0) {
          await reportEmail(id, 'logged', 'Đính kèm bị cấm qua mail', detail).catch(() => {});
        }
      }
      callback();
    } catch (err) {
      callback(err as Error);
    }
  },
});

server.on('error', (err) => console.error('mail-relay lỗi:', err.message));
server.listen(config.listenPort, () => console.log('mail-relay nghe cổng', config.listenPort));
