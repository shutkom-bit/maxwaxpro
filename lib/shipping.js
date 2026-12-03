/* ---------------------------------------------------------------
   Доставка для онлайн-оплати. Сервер додає її до суми рахунку.
   ЦИФРИ ЗАПОВНЮЄ ВЛАСНИК: поки таблиці порожні, онлайн-оплата для
   такої адреси недоступна, і замовлення йде менеджеру, як раніше.

   WEIGHTS: вага товару в упаковці (брутто), грами, за id і варіантом:
     'pro-pro-red': [550, 1080]   // варіант 0 = 500 г, варіант 1 = 1 кг
   RATES: тариф за країною, способом доставки й вагою коробки:
     UA: { np: [ { upTo: 2000, UAH: 0 } ] }
     PL: { branch: [ { upTo: 2000, EUR: 0, UAH: 0 } ], courier: [...] }
   Сходинки за зростанням upTo (грами). Важче за останню: до менеджера.
   --------------------------------------------------------------- */
var WEIGHTS = {};
var PACKAGING_G = 0; // вага коробки й пакування, грами
var RATES = {};

function cartWeight(items, weights, pack) {
  var total = pack;
  for (var i = 0; i < items.length; i++) {
    var w = weights[items[i].id];
    var g = w && w[items[i].v];
    if (typeof g !== 'number' || g <= 0) { return null; }
    total += g;
  }
  return total;
}

/* { ok:true, amount, weight } або { ok:false } (рахує менеджер) */
function shippingFor(o, tables) {
  var weights = (tables && tables.WEIGHTS) || WEIGHTS;
  var rates = (tables && tables.RATES) || RATES;
  var pack = tables && typeof tables.PACKAGING_G === 'number' ? tables.PACKAGING_G : PACKAGING_G;
  var weight = cartWeight(o.items || [], weights, pack);
  if (weight === null) { return { ok: false }; }
  var country = rates[o.countryCode];
  var steps = country && country[o.delivery];
  if (!Array.isArray(steps)) { return { ok: false }; }
  for (var i = 0; i < steps.length; i++) {
    if (weight <= steps[i].upTo) {
      var amount = steps[i][o.currency];
      if (typeof amount !== 'number' || amount < 0) { return { ok: false }; }
      return { ok: true, amount: amount, weight: weight };
    }
  }
  return { ok: false };
}

module.exports = { shippingFor: shippingFor };
