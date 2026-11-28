using System.Diagnostics;
using System.Security.Cryptography;

namespace DlpAgent;

// Mã hoá/giải mã file bằng AES-256-GCM với khoá công ty. Định dạng:
// MAGIC(6 "AMCENC") + VER(1) + NONCE(12) + TAG(16) + CIPHERTEXT. Dùng chung với relay (Node).
// shortcut: đọc cả file vào RAM; file rất lớn nên chuyển sang stream ở bản sau.
public static class FileEncryptor
{
    private static readonly byte[] Magic = "AMCENC"u8.ToArray();
    private const byte Version = 1;
    private const int Header = 6 + 1 + 12 + 16; // 35
    public const string Ext = ".amcenc";

    public static bool IsEncrypted(ReadOnlySpan<byte> data) =>
        data.Length >= Header && data[..6].SequenceEqual(Magic);

    public static byte[] Encrypt(byte[] plain, byte[] key)
    {
        var nonce = RandomNumberGenerator.GetBytes(12);
        var cipher = new byte[plain.Length];
        var tag = new byte[16];
        using var aes = new AesGcm(key, 16);
        aes.Encrypt(nonce, plain, cipher, tag);

        var o = new byte[Header + cipher.Length];
        Magic.CopyTo(o, 0);
        o[6] = Version;
        nonce.CopyTo(o, 7);
        tag.CopyTo(o, 19);
        cipher.CopyTo(o, 35);
        return o;
    }

    public static byte[] Decrypt(byte[] data, byte[] key)
    {
        if (!IsEncrypted(data)) throw new InvalidOperationException("Không phải file mã hoá hợp lệ");
        var nonce = data.AsSpan(7, 12).ToArray();
        var tag = data.AsSpan(19, 16).ToArray();
        var cipher = data.AsSpan(35).ToArray();
        var plain = new byte[cipher.Length];
        using var aes = new AesGcm(key, 16);
        aes.Decrypt(nonce, cipher, tag, plain);
        return plain;
    }

#if DEBUG
    public static void SelfCheck()
    {
        var key = new byte[32];
        for (int i = 0; i < 32; i++) key[i] = (byte)i;
        var msg = System.Text.Encoding.UTF8.GetBytes("bí mật công ty AMACCAO");
        var enc = Encrypt(msg, key);
        Debug.Assert(IsEncrypted(enc));
        Debug.Assert(!IsEncrypted(msg));
        Debug.Assert(Decrypt(enc, key).SequenceEqual(msg));
    }
#endif
}
