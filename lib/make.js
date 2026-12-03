/* Пересилання в Make (адреса й ключ тільки у змінних Vercel) */
async function sendToMake(payload) {
  var webhook = process.env.MAKE_WEBHOOK_URL;
  if (!webhook) { throw new Error('not_configured'); }
  var headers = { 'Content-Type': 'application/json' };
  if (process.env.MAKE_API_KEY) { headers['x-make-apikey'] = process.env.MAKE_API_KEY; }
  var res = await fetch(webhook, {
    method: 'POST', headers: headers, body: JSON.stringify(payload), signal: AbortSignal.timeout(8000)
  });
  if (!res.ok) {
    console.error('Make responded', res.status);
    throw new Error('upstream_error');
  }
}
module.exports = { sendToMake: sendToMake };
