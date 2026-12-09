/* ---------------------------------------------------------------
   GET /api/track?ttn=20450000000000: статус посилки Нової пошти.
   Номер телефону не питаємо, тож Нова пошта не віддає ПІБ і
   телефони, а ми все одно повертаємо лише статус, міста,
   відділення і дати. Ключ NP_API_KEY необов'язковий.
   --------------------------------------------------------------- */
var guard = require('../lib/guard.js');
var limited = guard.limiter(30, 10 * 60 * 1000);

var NP_URL = 'https://api.novaposhta.ua/v2.0/json/';

function apiKey() {
  return String(process.env.NP_API_KEY || '').replace(/[\s\u00AD\u200B-\u200F\u2028\u2029\u2060\uFEFF]/g, '');
}

/* Номер накладної: цифри (Україна) або латиниця з цифрами (Nova Post за кордоном) */
function cleanTtn(v) {
  var s = String(v || '').toUpperCase().replace(/[\s-]/g, '');
  return /^[A-Z0-9]{8,24}$/.test(s) ? s : '';
}

function pick(d) {
  return {
    number: String(d.Number || ''),
    code: String(d.StatusCode || ''),
    status: String(d.Status || ''),
    created: String(d.DateCreated || ''),
    citySender: String(d.CitySender || ''),
    cityRecipient: String(d.CityRecipient || ''),
    warehouse: String(d.WarehouseRecipient || ''),
    scheduled: String(d.ScheduledDeliveryDate || ''),
    received: String(d.RecipientDateTime || d.ActualDeliveryDate || '')
  };
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ ok: false, error: 'method_not_allowed' });
  }
  if (!guard.originAllowed(req)) { return res.status(403).json({ ok: false, error: 'forbidden' }); }
  if (limited(guard.clientIp(req))) { return res.status(429).json({ ok: false, error: 'too_many_requests' }); }

  var ttn = cleanTtn(req.query && req.query.ttn);
  if (!ttn) { return res.status(400).json({ ok: false, error: 'bad_number' }); }

  var data;
  try {
    var npRes = await fetch(NP_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        apiKey: apiKey(),
        modelName: 'TrackingDocument',
        calledMethod: 'getStatusDocuments',
        methodProperties: { Documents: [{ DocumentNumber: ttn }] }
      }),
      signal: AbortSignal.timeout(7000)
    });
    if (!npRes.ok) { throw new Error('np_http_' + npRes.status); }
    data = await npRes.json();
  } catch (e) {
    console.error('track: NP unavailable', e && e.message);
    return res.status(502).json({ ok: false, error: 'np_unavailable' });
  }

  var doc = data && data.success && Array.isArray(data.data) ? data.data[0] : null;
  if (!doc) { return res.status(502).json({ ok: false, error: 'np_unavailable' }); }
  var out = pick(doc);
  if (out.code === '3') { return res.status(404).json({ ok: false, error: 'not_found', number: ttn }); }
  return res.status(200).json({ ok: true, parcel: out });
};
