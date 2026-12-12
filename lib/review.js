/* ---------------------------------------------------------------
   Перевірка відгуків із форми на сайті (без мережі: легко тестувати).
   Відгук не публікується автоматично: він іде в Make (Telegram і
   Google Таблиця), власник вирішує, чи ставити його на сайт.
   Поля payload збігаються з полями замовлення, щоб наявні модулі
   Make (Telegram, Таблиця) розуміли відгук без переналаштування.
   --------------------------------------------------------------- */
var REVIEW_LIMITS = { name: 60, city: 80, contact: 120, text: 1500, textMin: 20 };
var REVIEW_PRODUCTS = [
  'PRO Blue', 'PRO Green', 'PRO Yellow', 'PRO Red',
  'Royal Eggs Black Diamond', 'Royal Eggs Ice Diamond', 'Інше'
];

function cleanText(value, max) {
  if (typeof value !== 'string') { return ''; }
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, max);
}

/* Вільний текст клієнта (ім'я, місто, коментар) іде в Telegram, Gmail і Таблицю.
   Кутові дужки замінюємо схожими символами, щоб текст не став HTML-посиланням,
   а значення, що починається з = + - @, позначаємо апострофом, щоб Таблиця
   не виконала його як формулу. */
function neutral(value) {
  var v = value.replace(/</g, '\u2039').replace(/>/g, '\u203A');
  return /^[=+\-@\t\r]/.test(v) ? "'" + v : v;
}
function freeText(value, max) { return neutral(cleanText(value, max)); }

function stars(n) {
  var s = '';
  for (var i = 1; i <= 5; i++) { s += i <= n ? '★' : '☆'; }
  return s;
}

/* Повертає { ok:true, spam:bool, payload } або { ok:false, error } */
function buildReview(body) {
  body = body || {};
  var spam = cleanText(body.website, 200) !== '';
  var name = freeText(body.name, REVIEW_LIMITS.name);
  var city = freeText(body.city, REVIEW_LIMITS.city);
  var contact = cleanText(body.contact, REVIEW_LIMITS.contact);
  var text = freeText(body.text, REVIEW_LIMITS.text);
  var product = REVIEW_PRODUCTS.indexOf(body.product) !== -1 ? body.product : '';
  var rating = Number(body.rating);

  if (!name || !product) { return { ok: false, error: 'missing_fields' }; }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) { return { ok: false, error: 'bad_rating' }; }
  if (text.length < REVIEW_LIMITS.textMin) { return { ok: false, error: 'text_too_short' }; }
  if (body.consent !== true) { return { ok: false, error: 'no_consent' }; }

  var isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
  // контакт (email або телефон) теж іде в лист і Таблицю
  contact = neutral(contact);
  var header = 'Відгук з сайту: ' + stars(rating) + ' ' + rating + '/5\nСуміш: ' + product +
    (city ? '\nМісто: ' + city : '') + '\nЗгода на публікацію: так';

  return {
    ok: true, spam: spam,
    payload: {
      customerName: name,
      customerPhone: isEmail ? '' : contact,
      customerEmail: isEmail ? contact : '',
      city: city,
      comment: header + '\n\n' + text,
      items: [],
      itemsText: header + '\n\n' + text,
      total: 0,
      currency: 'UAH',
      source: 'maxwaxpro.com (форма відгуку)',
      requestType: 'review',
      rating: rating,
      product: product,
      reviewText: text,
      consent: true
    }
  };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { buildReview: buildReview, REVIEW_LIMITS: REVIEW_LIMITS, REVIEW_PRODUCTS: REVIEW_PRODUCTS };
}
