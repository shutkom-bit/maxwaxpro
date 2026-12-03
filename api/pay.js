/* ---------------------------------------------------------------
   POST /api/pay: онлайн-оплата карткою через monobank.
   1. Перевіряє замовлення й рахує суму ТІЛЬКИ за catalog.js.
   2. Додає доставку (lib/shipping.js). Немає тарифу: 409, рахує менеджер.
   3. Створює рахунок monobank і пересилає замовлення в Make
      з позначкою «очікує оплату».
   4. Повертає браузеру адресу сторінки оплати monobank.
   Змінні Vercel: MONO_TOKEN, MAKE_WEBHOOK_URL, MAKE_API_KEY.
   --------------------------------------------------------------- */
var crypto = require('crypto');
var CATALOG = require('../catalog.js');
var buildOrder = require('../lib/order.js').buildOrder;
var shippingFor = require('../lib/shipping.js').shippingFor;
var mono = require('../lib/mono.js');
var guard = require('../lib/guard.js');
var sendToMake = require('../lib/make.js').sendToMake;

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

  var result = buildOrder(body, CATALOG);
  if (!result.ok) { return res.status(400).json({ ok: false, error: result.error }); }
  if (result.spam) { return res.status(400).json({ ok: false, error: 'bad_request' }); }
  var order = result.payload;

  var ship = shippingFor({
    countryCode: order.countryCode,
    delivery: order.delivery,
    currency: order.currency,
    items: (body.items || []).map(function (i) { return { id: i.id, v: Number(i.v) }; })
  });
  if (!ship.ok) { return res.status(409).json({ ok: false, error: 'shipping_manual' }); }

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
    return res.status(502).json({ ok: false, error: 'payment_unavailable' });
  }

  order.requestType = 'order';
  order.paymentMethod = 'monobank';
  order.paymentStatus = 'awaiting_payment';
  order.paymentReference = reference;
  order.invoiceId = invoice.invoiceId;
  order.goodsTotal = goods;
  order.shippingCost = ship.amount;
  order.parcelWeightG = ship.weight;
  order.total = total;
  order.totalText = total + unit;
  order.itemsText += '\nДоставка: ' + ship.amount + unit;
  order.comment = 'ОНЛАЙН-ОПЛАТА monobank, очікує оплату. Номер: ' + reference + '\n' + order.comment;

  try {
    await sendToMake(order);
  } catch (e) {
    // без запису замовлення гроші не приймаємо
    await mono.removeInvoice(invoice.invoiceId);
    return res.status(502).json({ ok: false, error: 'upstream_error' });
  }
  return res.status(200).json({ ok: true, pageUrl: invoice.pageUrl, invoiceId: invoice.invoiceId, reference: reference, total: total, shipping: ship.amount });
};
