/* Пересилання в Make (адреса й ключ тільки у змінних Vercel) */
async function sendToMake(payload) {
  var webhook = String(process.env.MAKE_WEBHOOK_URL || '').trim();
  if (!webhook) { throw new Error('not_configured'); }
  // ключ обов'язковий: без нього вебхук Make лишився б незахищеним
  var key = String(process.env.MAKE_API_KEY || '').trim();
  if (!key) { console.error('MAKE_API_KEY is not set'); throw new Error('not_configured'); }
  var headers = { 'Content-Type': 'application/json', 'x-make-apikey': key };
  var res = await fetch(webhook, {
    method: 'POST', headers: headers, body: JSON.stringify(payload), signal: AbortSignal.timeout(8000)
  });
  if (!res.ok) {
    console.error('Make responded', res.status);
    throw new Error('upstream_error');
  }
}
module.exports = { sendToMake: sendToMake };
