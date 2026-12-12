/* ---------------------------------------------------------------
   POST /api/mono-webhook: monobank повідомляє про зміну статусу оплати.
   - Підпис x-sign перевіряється над СИРИМ тілом (ECDSA, SHA-256).
     Без правильного підпису нічого не робимо.
   - Банк не гарантує порядок і може повторювати повідомлення, тому
     актуальний статус ще раз беремо в банку за invoiceId.
   - У Make іде коротке оновлення: номер замовлення, статус, сума.
   --------------------------------------------------------------- */
var mono = require('../lib/mono.js');
var sendToMake = require('../lib/make.js').sendToMake;
var clientIp = require('../lib/guard.js').clientIp;

/* Ліміт лише на запити з невірним підписом: справжні сповіщення банку не рахуються.
   Понад 20 невдалих спроб з одного IP за 10 хвилин — відповідаємо 429 без перевірки. */
var BAD_MAX = 20, BAD_WINDOW_MS = 10 * 60 * 1000;
var badSigns = new Map(); // ip -> [час невдалих спроб]
function recentBad(ip, now) {
  return (badSigns.get(ip) || []).filter(function (t) { return now - t < BAD_WINDOW_MS; });
}

var FORWARD = ['success', 'failure', 'reversed', 'expired', 'hold'];
var seen = new Map(); // invoiceId:status:modifiedDate, щоб не дублювати в межах інстансу

function readRaw(req) {
  return new Promise(function (resolve, reject) {
    var chunks = [], size = 0;
    req.on('data', function (c) {
      size += c.length;
      if (size > 64 * 1024) { reject(new Error('too_large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', function () { resolve(Buffer.concat(chunks)); });
    req.on('error', reject);
  });
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).end();
  }
  if (!mono.configured()) { return res.status(503).end(); }

  var raw;
  try { raw = await readRaw(req); } catch (e) { return res.status(413).end(); }

  var ip = clientIp(req);
  if (recentBad(ip, Date.now()).length >= BAD_MAX) { return res.status(429).end(); }

  var ok = false;
  try { ok = await mono.verifyWebhook(raw, req.headers['x-sign']); } catch (e) { return res.status(500).end(); }
  if (!ok) {
    var now = Date.now();
    var list = recentBad(ip, now);
    list.push(now);
    badSigns.set(ip, list);
    if (badSigns.size > 5000) { badSigns.clear(); }
    return res.status(401).end();
  }

  var event;
  try { event = JSON.parse(raw.toString('utf8')); } catch (e) { return res.status(400).end(); }
  if (!event || !mono.validInvoiceId(event.invoiceId)) { return res.status(400).end(); }

  // справжній поточний стан питаємо в банку
  var st;
  try { st = await mono.invoiceStatus(event.invoiceId); } catch (e) { return res.status(502).end(); }
  if (FORWARD.indexOf(st.status) === -1) { return res.status(200).end(); }

  var key = st.invoiceId + ':' + st.status + ':' + st.modifiedDate;
  if (seen.has(key)) { return res.status(200).end(); }

  var amount = typeof st.finalAmount === 'number' ? st.finalAmount : st.amount;
  var currency = st.ccy === 978 ? 'EUR' : 'UAH';
  try {
    await sendToMake({
      requestType: 'payment_update',
      source: 'monobank',
      paymentReference: String(st.reference || ''),
      invoiceId: st.invoiceId,
      paymentStatus: st.status,
      paid: st.status === 'success',
      amount: typeof amount === 'number' ? amount / 100 : null,
      currency: currency,
      failureReason: st.failureReason ? String(st.failureReason).slice(0, 200) : '',
      modifiedDate: st.modifiedDate || ''
    });
  } catch (e) {
    return res.status(502).end(); // банк повторить
  }
  seen.set(key, true);
  if (seen.size > 5000) { seen.clear(); }
  return res.status(200).end();
};

module.exports.config = { api: { bodyParser: false } };
