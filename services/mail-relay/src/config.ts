// Cấu hình đọc từ biến môi trường. Bản triển khai thật ghi đè khi chạy.
export const config = {
  dlpServerUrl: process.env.DLP_SERVER_URL ?? 'http://localhost:4100',
  enrollSecret: process.env.AGENT_ENROLL_SECRET ?? 'dev-enroll-secret',
  statePath: process.env.RELAY_STATE_PATH ?? './data/relay-identity.json',
  listenPort: Number(process.env.RELAY_PORT ?? 2525),
  // Máy chủ mail thật để chuyển tiếp thư hợp lệ.
  upstreamHost: process.env.UPSTREAM_SMTP_HOST ?? '127.0.0.1',
  upstreamPort: Number(process.env.UPSTREAM_SMTP_PORT ?? 25),
};
