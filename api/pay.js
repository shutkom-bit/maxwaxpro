/* ---------------------------------------------------------------
   POST /api/pay: онлайн-оплата карткою через monobank.
   1. Перевіряє замовлення й рахує суму ТІЛЬКИ за catalog.js.
   2. Додає доставку (lib/quote.js, lib/shipping.js). Немає тарифу: 409, рахує менеджер. Україна: доставку сплачує отримувач.
   3. Створює рахунок monobank і пересилає замовлення в Make
      з позначкою «очікує оплату».
   4. Повертає браузеру адресу сторінки оплати monobank.
   Змінні Vercel: MONO_TOKEN, MAKE_WEBHOOK_URL, MAKE_API_KEY, RECAPTCHA_SECRET.
   --------------------------------------------------------------- */
var crypto = require('crypto');
var quote = require('../lib/quote.js').quote;
var mono = require('../lib/mono.js');
var guard = require('../lib/guard.js');
var sendToMake = require('../lib/make.js').sendToMake;
var checkCaptcha = require('../lib/captcha.js').checkCaptcha;

var limited = guard.limiter(5, 10 * 60 * 1000);

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'method_not_allowed' });
  }
  if (!guard.originAllowed(req)) { return res.status(403).json({ ok: false, error: 'forbidden' }); }
  if (limited(guard.clientIp(req))) { return res.status(429).json({ ok: false, error: 'too_many_requests' }); }
  if (!mono.configured() || !process.env.MAKE_WEBHOOK_URL) {
    return res.status(503).json({ ok: false, error: 'payments_off' });
  }

  var body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  if (!body || typeof body !== 'object' || JSON.stringify(body).length > 20000) {
    return res.status(400).json({ ok: false, error: 'bad_request' });
  }

  var captcha = await checkCaptcha(body.captcha, 'pay', guard.clientIp(req));
  if (!captcha.ok) { return res.status(403).json({ ok: false, error: 'captcha' }); }

  var q = await quote(body);
  if (!q.ok) { return res.status(q.status).json({ ok: false, error: q.error }); }
  var order = q.order, ship = q.ship;

  var unit = order.currency === 'EUR' ? ' €' : ' грн';
  var goods = order.total;
  var total = goods + ship.amount;
  var reference = 'MW-' + Date.now().toString(36).toUpperCase() + '-' + crypto.randomBytes(3).toString('hex').toUpperCase();
  var site = guard.siteUrl(req);

  var invoice;
  try {
    invoice = await mono.createInvoice({
      amount: total,
      currency: order.currency,
      reference: reference,
      destination: 'Замовлення ' + reference + ', MAX WAX PRO',
      redirectUrl: site + '/paid',
      webHookUrl: site + '/api/mono-webhook'
    });
  } catch (e) {
    // код помилки без секретів: допомагає зрозуміти причину зі скриншота
    var code = String((e && (e.code || e.message)) || 'unknown').replace(/[^A-Za-z0-9_.-]/g, '').slice(0, 80);
    console.error('pay: invoice failed', code);
    // подробиці про токен (довжина, позиція символу) лишаються тільки в лозі Vercel
    var publicCode = /^token_/.test(code) ? 'token_invalid' : code;
    return res.status(502).json({ ok: false, error: 'payment_unavailable', code: publicCode });
  }

  order.requestType = 'order';
  order.paymentMethod = 'monobank';
  order.paymentStatus = 'awaiting_payment';
  order.paymentReference = reference;
  order.invoiceId = invoice.invoiceId;
  order.goodsTotal = goods;
  order.shippingCost = ship.amount;
  order.shippingCostUah = ship.uah;
  order.parcelWeightG = ship.weight;
  order.total = total;
  order.totalText = total + unit;
  order.itemsText += ship.recipientPays ? '\nДоставка: сплачує отримувач при отриманні' : '\nДоставка: ' + ship.amount + unit;
  order.comment = 'ОНЛАЙН-ОПЛАТА monobank, очікує оплату. Номер: ' + reference + '\n' + order.comment;

  try {
    await sendToMake(order);
  } catch (e) {
    // без запису замовлення гроші не приймаємо
    console.error('pay: make failed');
    await mono.removeInvoice(invoice.invoiceId);
    return res.status(502).json({ ok: false, error: 'upstream_error', code: 'make' });
  }
  return res.status(200).json({ ok: true, pageUrl: invoice.pageUrl, invoiceId: invoice.invoiceId, reference: reference, total: total, shipping: ship.amount });
};
