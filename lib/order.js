/* ---------------------------------------------------------------
   Перевірка замовлень і заявок дилерів (без мережі: легко тестувати).
   Сума рахується ТІЛЬКИ за прайсом із catalog.js; ціни, які прислав
   браузер, ігноруються.
   --------------------------------------------------------------- */
var LIMITS = {
  name: 100, phone: 30, email: 120, city: 160, comment: 1000,
  companyName: 160, country: 80, items: 50,
  firstName: 60, lastName: 60, address: 160, town: 80, postcode: 20
};

function clean(value, max) {
  if (typeof value !== 'string') { return ''; }
  // прибираємо керуючі символи, обрізаємо пробіли та довжину
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, max);
}

function validPhone(phone) {
  var digits = phone.replace(/\D/g, '');
  return /^[+\d\s()\-.]+$/.test(phone) && digits.length >= 9 && digits.length <= 15;
}

function validEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function fail(error) { return { ok: false, error: error }; }

function priceItems(rawItems, catalog, currency) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) { return fail('empty_cart'); }
  if (rawItems.length > LIMITS.items) { return fail('too_many_items'); }
  var items = [];
  for (var i = 0; i < rawItems.length; i++) {
    var raw = rawItems[i] || {};
    var product = null;
    for (var j = 0; j < catalog.length; j++) {
      if (catalog[j].id === raw.id) { product = catalog[j]; break; }
    }
    var v = Number(raw.v);
    if (!product || !Number.isInteger(v) || !product.variants[v]) { return fail('unknown_item'); }
    var variant = product.variants[v];
    var price = catalog.priceFor ? catalog.priceFor(variant, currency) : variant.price;
    if (typeof price !== 'number') { return fail('no_price'); }
    items.push({ id: product.id, v: v, name: product.name + ', ' + variant.label, price: price });
  }
  return { ok: true, items: items };
}

/* Повертає { ok:true, spam:bool, payload } або { ok:false, error } */
function buildOrder(body, catalog) {
  body = body || {};
  var spam = clean(body.website, 200) !== ''; // honeypot: людина це поле не бачить
  var type = body.type === 'dealer' ? 'dealer' : 'order';

  if (type === 'dealer') {
    var companyName = clean(body.companyName, LIMITS.companyName);
    var contactName = clean(body.contactName, LIMITS.name);
    var dEmail = clean(body.email, LIMITS.email);
    var dPhone = clean(body.phone, LIMITS.phone);
    var country = clean(body.country, LIMITS.country);
    if (!companyName || !contactName || !country) { return fail('missing_fields'); }
    if (!validEmail(dEmail)) { return fail('bad_email'); }
    if (!validPhone(dPhone)) { return fail('bad_phone'); }
    return {
      ok: true, spam: spam,
      payload: {
        customerName: contactName,
        customerPhone: dPhone,
        customerEmail: dEmail,
        city: '',
        comment: 'Заявка дилера. Компанія: ' + companyName + '. Країна: ' + country,
        items: [],
        itemsText: 'Заявка дилера\nКомпанія: ' + companyName + '\nКраїна: ' + country + '\nКонтактна особа: ' + contactName,
        total: 0,
        currency: 'UAH',
        source: 'maxwaxpro.com (B2B форма)',
        requestType: 'dealer_application',
        companyName: companyName,
        country: country
      }
    };
  }

  var name = clean(body.name, LIMITS.name);
  var phone = clean(body.phone, LIMITS.phone);
  var email = clean(body.email, LIMITS.email);
  var city = clean(body.city, LIMITS.city);
  var comment = clean(body.comment, LIMITS.comment);
  var countryName = clean(body.country, LIMITS.country);
  var countryCode = clean(body.countryCode, 8).toUpperCase().replace(/[^A-Z]/g, '');
  var delivery = ['np', 'branch', 'courier'].indexOf(body.delivery) !== -1 ? body.delivery : '';
  if (!name) { return fail('missing_fields'); }
  if (!validPhone(phone)) { return fail('bad_phone'); }
  if (!validEmail(email)) { return fail('bad_email'); } // email обовʼязковий для замовлення

  var currency = body.currency === 'EUR' ? 'EUR' : 'UAH';
  var unit = currency === 'EUR' ? ' €' : ' грн';
  var priced = priceItems(body.items, catalog, currency);
  // Згода на розсилку (галочки у формі, за замовчуванням вимкнені)
  var optEmail = body.optEmail === true, optPhone = body.optPhone === true;
  var consentText = 'Згода на розсилку: email ' + (optEmail ? 'так' : 'ні') + ', WhatsApp/Telegram ' + (optPhone ? 'так' : 'ні');
  comment = comment ? comment + '\n' + consentText : consentText;
  if (!priced.ok) { return priced; }
  var total = priced.items.reduce(function (sum, it) { return sum + it.price; }, 0);

  return {
    ok: true, spam: spam,
    payload: {
      customerName: name,
      customerPhone: phone,
      customerEmail: email,
      city: city,
      comment: comment,
      items: priced.items.map(function (it) { return { id: it.id, name: it.name, price: it.price }; }),
      itemsText: priced.items.map(function (it) { return it.name + ': ' + it.price + unit; }).join('\n'),
      total: total,
      totalText: total + unit,
      currency: currency,
      source: 'maxwaxpro.com',
      requestType: 'order',
      marketingEmail: optEmail,
      marketingPhone: optPhone,
      country: countryName,
      countryCode: countryCode,
      delivery: delivery,
      firstName: clean(body.firstName, LIMITS.firstName),
      lastName: clean(body.lastName, LIMITS.lastName),
      address: clean(body.address, LIMITS.address),
      town: clean(body.town, LIMITS.town),
      postcode: clean(body.postcode, LIMITS.postcode)
    }
  };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { buildOrder: buildOrder, LIMITS: LIMITS };
}
