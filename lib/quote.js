/* ---------------------------------------------------------------
   Розрахунок суми до оплати: товари за catalog.js + доставка.
   Спільний для /api/quote (показ у кошику) і /api/pay (рахунок).
   --------------------------------------------------------------- */
var CATALOG = require('../catalog.js');
var buildOrder = require('./order.js').buildOrder;
var shipping = require('./shipping.js');
var nbu = require('./nbu.js');

/* { ok:true, order, ship } | { ok:false, status, error }
   opts.preview: лише розрахунок для кошика, коли контакти ще не заповнені
   (підставляємо заглушки, щоб перевірка контактів не заважала). */
async function quote(body, opts) {
  if (opts && opts.preview) {
    body = Object.assign({}, body, { name: 'preview', phone: '+380000000000', email: 'preview@example.com', website: '' });
  }
  var result = buildOrder(body, CATALOG);
  if (!result.ok) { return { ok: false, status: 400, error: result.error }; }
  if (result.spam) { return { ok: false, status: 400, error: 'bad_request' }; }
  var order = result.payload;

  var rate = null;
  if (order.countryCode !== 'UA') {
    try { rate = await nbu.eurRate(); } catch (e) { return { ok: false, status: 409, error: 'shipping_manual' }; }
  }
  var ship = shipping.shippingFor({
    countryCode: order.countryCode,
    delivery: order.delivery,
    currency: order.currency,
    items: (body.items || []).map(function (i) { return { id: i.id, v: Number(i.v) }; }),
    goodsEur: order.currency === 'EUR' ? order.total : null,
    eurRate: rate
  });
  if (!ship.ok) { return { ok: false, status: 409, error: 'shipping_manual' }; }
  return { ok: true, order: order, ship: ship };
}

module.exports = { quote: quote };
