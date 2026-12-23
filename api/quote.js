/* ---------------------------------------------------------------
   POST /api/quote: доставка й сума до оплати для показу в кошику.
   Нічого не створює і нікуди не пересилає.
   --------------------------------------------------------------- */
var guard = require('../lib/guard.js');
var quote = require('../lib/quote.js').quote;
var EU = require('../lib/shipping.js').EU;
var limited = guard.limiter(60, 10 * 60 * 1000);

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false });
  }
  if (!guard.originAllowed(req)) { return res.status(403).json({ ok: false }); }
  if (limited(guard.clientIp(req))) { return res.status(429).json({ ok: false }); }
  var body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  if (!body || typeof body !== 'object' || JSON.stringify(body).length > 20000) {
    return res.status(400).json({ ok: false });
  }
  var q = await quote(body, { preview: true });
  if (!q.ok) { return res.status(q.status).json({ ok: false, error: q.error }); }
  return res.status(200).json({
    ok: true,
    currency: q.order.currency,
    goods: q.order.total,
    shipping: q.ship.amount,
    total: q.order.total + q.ship.amount,
    eu: EU.indexOf(q.order.countryCode) !== -1,
    roomG: q.ship.roomG > 0 ? q.ship.roomG : 0,
    recipientPays: !!q.ship.recipientPays,
    promo: q.order.promoCode || '',
    discount: q.order.promoDiscount || 0
  });
};
