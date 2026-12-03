/* ---------------------------------------------------------------
   Доставка Новою поштою для онлайн-оплати. Сервер додає її до рахунку.
   Тарифи: офіційні таблиці Нової пошти, грн з ПДВ, відділення-відділення.
     Україна: novaposhta.ua/shipping-cost, дійсні з 10.09.2026
     Закордон: PDF «Міжнародна доставка» від 12.11.2026
   Мита й податки країни отримувача сюди НЕ входять: їх сплачує отримувач.
   Велика Британія, США й інші країни поза таблицею: рахує менеджер.

   WEIGHTS: вага відправлення за id і номером варіанта, грами.
   Товару немає в списку: онлайн-оплата для кошика з ним недоступна.
   --------------------------------------------------------------- */
// Правило власника (04.12.2026): Нова пошта не приймає наші пакети як «до 1 кг»
// (ці сходинки лише для документів). Усе пакується в коробку 2 кг і
// рахується щонайменше як 2 кг; важче: за фактичною вагою вмісту.
// WEIGHTS: вага товару в упаковці, грами. Кілька товарів: ваги додаються.
// Інші лінійки на сайті не продаються, тож поки без ваги.
var WEIGHTS = {
  'pro-pro-red': [500, 1000],
  'pro-pro-yellow': [500, 1000],
  'pro-pro-green': [500, 1000],
  'pro-pro-blue': [500, 1000],
  'diamond-royal-eggs-black-diamond': [500],
  'diamond-royal-eggs-ice-diamond': [500],
  'diamond-royal-eggs-diamond-pearl': [500]
};
var BOX_G = 0;            // вагу коробки не додаємо: мінімум 2 кг її покриває
var MIN_BILLED_G = 2000;  // коробка 2 кг: менше Нова пошта не рахує
var MAX_ABROAD_G = 5000; // до 5 кг Нова пошта рахує за фактичною вагою

// Україна: між відділеннями «По Україні»
var UA_STEPS = [{ upTo: 2000, uah: 90 }, { upTo: 10000, uah: 135 }, { upTo: 30000, uah: 200 }];
var UA_COURIER = 60; // «Доставка або забір кур'єром» до 30 кг: +60 грн

// Закордон: сходинки до 0,1 / 0,25 / 0,5 / 1 / 1,5 / 2 / 2,5 / 3 кг, далі за кожен кг
var STEPS_G = [100, 250, 500, 1000, 1500, 2000, 2500, 3000];
var ZONES = {
  1: { rates: [385, 410, 440, 470, 490, 505, 525, 540], perKg: 45, courier: 100 },
  2: { rates: [610, 630, 660, 800, 880, 950, 1000, 1200], perKg: 100, courier: 200 },
  3: { rates: [970, 990, 1010, 1040, 1080, 1115, 1160, 1190], perKg: 150, courier: 200 },
  4: { rates: [1160, 1180, 1210, 1260, 1315, 1365, 1420, 1470], perKg: 200, courier: 200 },
  5: { rates: [1320, 1375, 1430, 1485, 1540, 1590, 1645, 1695], perKg: 105, courier: 0 },
  6: { rates: [2150, 2170, 2200, 2310, 2350, 2390, 2430, 2470], perKg: 80, courier: 0 },
  7: { rates: [2150, 2170, 2200, 2310, 2420, 2530, 2640, 2750], perKg: 220, courier: 0 }
};
// GB (зона 4) свідомо відсутня: до 135 GBP продавець має бути платником VAT у Британії
var COUNTRY_ZONE = {
  PL: 1, MD: 1,
  DE: 2, CZ: 2, RO: 2, LT: 2, SK: 2,
  IT: 3, LV: 3, EE: 3, NL: 3,
  AT: 4, ES: 4, FR: 4,
  BE: 5, BG: 5, DK: 5, GR: 5, IE: 5, LU: 5, PT: 5, SI: 5, HU: 5, FI: 5, HR: 5, SE: 5,
  NO: 6, CH: 6,
  IS: 7, CY: 7, MT: 7
};
var COMMISSION_FROM_EUR = 150; // понад 150 € фактурної вартості: 0,5%
var COMMISSION_RATE = 0.005;

function cartWeight(items, weights, box) {
  if (!items.length) { return null; }
  var total = box;
  for (var i = 0; i < items.length; i++) {
    var w = weights[items[i].id];
    var g = w && w[items[i].v];
    if (typeof g !== 'number' || g <= 0) { return null; }
    total += g;
  }
  return total;
}

function abroadUah(zone, weight) {
  for (var i = 0; i < STEPS_G.length; i++) {
    if (weight <= STEPS_G[i]) { return zone.rates[i]; }
  }
  var extraKg = Math.ceil((weight - STEPS_G[STEPS_G.length - 1]) / 1000);
  return zone.rates[zone.rates.length - 1] + extraKg * zone.perKg;
}

/* o: { countryCode, delivery ('np'|'branch'|'courier'), currency, items:[{id,v}],
        goodsEur (сума товарів у €, для комісії), eurRate (грн за 1 € за НБУ) }
   Повертає { ok:true, amount, uah, weight, roomG } або { ok:false } (рахує менеджер).
   roomG: скільки грамів ще влазить у ту саму ціну доставки (до 2 кг). */
function shippingFor(o, tables) {
  var weights = (tables && tables.WEIGHTS) || WEIGHTS;
  var box = tables && typeof tables.BOX_G === 'number' ? tables.BOX_G : BOX_G;
  var content = cartWeight(o.items || [], weights, box);
  if (content === null) { return { ok: false }; }
  var weight = Math.max(content, MIN_BILLED_G);

  if (o.countryCode === 'UA') {
    if (o.currency !== 'UAH') { return { ok: false }; }
    for (var i = 0; i < UA_STEPS.length; i++) {
      if (weight <= UA_STEPS[i].upTo) {
        var ua = UA_STEPS[i].uah + (o.delivery === 'courier' ? UA_COURIER : 0);
        return { ok: true, amount: ua, uah: ua, weight: weight, roomG: MIN_BILLED_G - content };
      }
    }
    return { ok: false };
  }

  var zone = ZONES[COUNTRY_ZONE[o.countryCode]];
  if (!zone || weight > MAX_ABROAD_G) { return { ok: false }; }
  var uah = abroadUah(zone, weight);
  if (o.delivery === 'courier') { uah += zone.courier; }
  else if (o.delivery !== 'branch') { return { ok: false }; }
  if (typeof o.goodsEur === 'number' && o.goodsEur > COMMISSION_FROM_EUR) {
    uah += Math.ceil(o.goodsEur * COMMISSION_RATE * (o.eurRate || 0));
  }

  if (o.currency === 'UAH') { return { ok: true, amount: uah, uah: uah, weight: weight, roomG: MIN_BILLED_G - content }; }
  if (o.currency === 'EUR') {
    if (typeof o.eurRate !== 'number' || !(o.eurRate > 1)) { return { ok: false }; }
    // за курсом НБУ, вгору до цілого євро
    return { ok: true, amount: Math.ceil(uah / o.eurRate), uah: uah, weight: weight, roomG: MIN_BILLED_G - content };
  }
  return { ok: false };
}

/* Країни, де отримувач сплачує податки ЄС; для підказки в кошику */
var EU = ['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE'];

module.exports = { shippingFor: shippingFor, COUNTRY_ZONE: COUNTRY_ZONE, EU: EU };
