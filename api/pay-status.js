/* ---------------------------------------------------------------
   GET /api/pay-status?invoiceId=...: статус оплати для сторінки /paid.
   Віддає лише статус, без сум і даних клієнта.
   --------------------------------------------------------------- */
var mono = require('../lib/mono.js');
var guard = require('../lib/guard.js');
var limited = guard.limiter(40, 10 * 60 * 1000);

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ ok: false });
  }
  if (limited(guard.clientIp(req))) { return res.status(429).json({ ok: false }); }
  var id = req.query && req.query.invoiceId;
  if (!mono.validInvoiceId(id)) { return res.status(400).json({ ok: false }); }
  if (!mono.configured()) { return res.status(503).json({ ok: false }); }
  try {
    var st = await mono.invoiceStatus(id);
    var status = mono.STATUSES.indexOf(st.status) !== -1 ? st.status : 'processing';
    return res.status(200).json({ ok: true, status: status });
  } catch (e) {
    return res.status(502).json({ ok: false });
  }
};
