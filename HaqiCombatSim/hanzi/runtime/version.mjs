import crypto from 'node:crypto';

export const RUNTIME_VERSION = '2.0.0';

export function sha256Short(text, length = 12) {
  return crypto.createHash('sha256').update(String(text).replace(/\r\n/g, '\n'), 'utf8').digest('hex').slice(0, length);
}

export function formatRuntimeTag(kind, body) {
  const normalized = String(body).replace(/\r\n/g, '\n').trim();
  const hash = sha256Short(normalized);
  return `<script data-haqi-runtime="${kind}@${RUNTIME_VERSION}" data-haqi-sha256="${hash}">\n${normalized}\n</script>`;
}
