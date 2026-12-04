/* ---------------------------------------------------------------
   GET /api/np: підказки Нової пошти для кошика (лише Україна).
     ?type=city&q=біла       -> населені пункти, де є відділення
     ?type=wh&city=<ref>&q=5 -> відділення й поштомати цього міста
   Лише читає довідник Нової пошти, нічого не створює.
   Ключ NP_API_KEY необов'язковий: довідник відкритий, ключ дає
   стабільніші ліміти. Ключ ніколи не йде у відповідь.
   --------------------------------------------------------------- */
var guard = require('../lib/guard.js');
var limited = guard.limiter(300, 10 * 60 * 1000);

var NP_URL = 'https://api.novaposhta.ua/v2.0/json/';
var REF_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function apiKey() {
  return String(process.env.NP_API_KEY || '').replace(/[\s\u00AD\u200B-\u200F\u2028\u2029\u2060\uFEFF]/g, '');
}

/* Текст запиту: лише літери, цифри, пробіл, дефіс, апостроф, крапка, кома */
function cleanQuery(q) {
  return String(q || '').replace(/[^0-9A-Za-zА-ЯЁЄІЇҐа-яёєіїґʼ'’\s.,-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 50);
}

/* Стан ключа для заголовка X-NP-Key: none | ok | rejected (сам ключ не розкривається) */
var keyState = 'none';

async function npPost(key, model, method, props, f) {
  var res;
  try {
    res = await f(NP_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apiKey: key, modelName: model, calledMethod: method, methodProperties: props }),
      signal: AbortSignal.timeout(7000)
    });
  } catch (e) {
    throw new Error(e && e.name === 'TimeoutError' ? 'np_timeout' : 'np_fetch');
  }
  if (!res.ok) { throw new Error('np_http_' + res.status); }
  return res.json();
}

async function npCall(model, method, props, fetchImpl) {
  var f = fetchImpl || fetch;
  var key = apiKey();
  var data = null, why = '';
  if (key) {
    try { data = await npPost(key, model, method, props, f); } catch (e) { why = e && e.message; }
    if (data && data.success === true) { keyState = 'ok'; }
    // Ключ не прийняли (401/403 або success:false): довідник відкритий,
    // тож пробуємо без ключа, щоб кошик не зламався
    else if (why !== 'np_timeout') {
      console.error('np key rejected', why || (data && data.errorCodes ? String(data.errorCodes).slice(0, 80) : ''));
      keyState = 'rejected';
      data = null;
    }
  }
  if (!data) {
    if (!key) { keyState = 'none'; }
    data = await npPost('', model, method, props, f);
  }
  if (!data || data.success !== true) {
    var e = new Error('np_fail');
    e.detail = data && data.errorCodes ? String(data.errorCodes).slice(0, 80) : '';
    throw e;
  }
  return data.data || [];
}

async function cities(q, fetchImpl) {
  var data = await npCall('Address', 'searchSettlements', { CityName: q, Limit: '20', Page: '1' }, fetchImpl);
  var list = (data[0] && data[0].Addresses) || [];
  return list.filter(function (a) { return a && REF_RE.test(a.DeliveryCity || '') && Number(a.Warehouses) > 0; })
    .slice(0, 15)
    .map(function (a) { return { ref: a.DeliveryCity, name: String(a.MainDescription || ''), label: String(a.Present || a.MainDescription || '') }; });
}

async function warehouses(cityRef, q, fetchImpl) {
  var props = { CityRef: cityRef, Limit: '40', Page: '1', Language: 'UA' };
  // Номер відділення шукаємо точно, інше як текст в описі
  if (/^\d{1,5}$/.test(q)) { props.WarehouseId = q; } else if (q) { props.FindByString = q; }
  var data = await npCall('Address', 'getWarehouses', props, fetchImpl);
  // Точного номера немає (напр. «1» на шляху до «15»): шукаємо як текст
  if (!data.length && props.WarehouseId) {
    delete props.WarehouseId;
    props.FindByString = q;
    data = await npCall('Address', 'getWarehouses', props, fetchImpl);
  }
  return data.filter(function (w) { return w && w.Description; })
    .slice(0, 40)
    .map(function (w) {
      return { name: String(w.Description), locker: String(w.CategoryOfWarehouse || '') === 'Postomat' };
    });
}

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.setHeader('Cache-Control', 'no-store');
    return res.status(405).json({ ok: false });
  }
  if (!guard.originAllowed(req)) { res.setHeader('Cache-Control', 'no-store'); return res.status(403).json({ ok: false }); }
  if (limited(guard.clientIp(req))) { res.setHeader('Cache-Control', 'no-store'); return res.status(429).json({ ok: false }); }
  var query = req.query || {};
  var type = String(query.type || '');
  var q = cleanQuery(query.q);
  try {
    var items;
    if (type === 'city') {
      if (q.length < 2) { return res.status(400).json({ ok: false }); }
      items = await cities(q);
    } else if (type === 'wh') {
      var ref = String(query.city || '').toLowerCase();
      if (!REF_RE.test(ref)) { return res.status(400).json({ ok: false }); }
      items = await warehouses(ref, q);
    } else {
      return res.status(400).json({ ok: false });
    }
    // Довідник змінюється рідко: кешуємо на CDN на годину
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    res.setHeader('X-NP-Key', keyState);
    return res.status(200).json({ ok: true, items: items });
  } catch (e) {
    console.error('np', type, e && e.message, e && e.detail);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(502).json({ ok: false });
  }
};

module.exports.cities = cities;
module.exports.warehouses = warehouses;
module.exports.cleanQuery = cleanQuery;
