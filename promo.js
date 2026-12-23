/* ---------------------------------------------------------------
   MAX WAX PRO: промокоди (єдине джерело правил).
   Використовується і кошиком на сторінці (window.MWP_PROMO),
   і сервером (/api/order, /api/quote, /api/pay через lib/order.js),
   тож сума на сайті й у замовленні рахується однаково.
   Новий код: додайте запис у PROMOS. Час у UTC (Київ узимку = UTC+2).
   --------------------------------------------------------------- */
(function(root){
var PROMOS = {
  // Telegram, 25–27.12.2026: Diamond по 1680 грн за упаковку, якщо в кошику 2+ упаковки Diamond.
  // Діє лише на три Diamond, лише в гривнях, не сумується з іншими знижками.
  VELOBRO: {
    from:  '2026-12-24T22:00:00Z', // 25.12 00:00 за Києвом
    until: '2026-12-27T22:00:00Z', // до 27.12 23:59:59 за Києвом
    ids: ['diamond-royal-eggs-black-diamond', 'diamond-royal-eggs-ice-diamond', 'diamond-royal-eggs-diamond-pearl'],
    minQty: 2,
    unitPrice: { UAH: 1680 }
  }
};

function normalize(code){
  return typeof code === 'string' ? code.replace(/\s+/g, '').toUpperCase().slice(0, 40) : '';
}

/* items: [{ id, price }] (ціни вже з каталогу, без знижок промокоду).
   Повертає { ok:true, code, items (нові ціни), discount, count }
   або { ok:false, code, error, need? }. Помилки:
   unknown, not_started, expired, currency, no_items, min_qty */
function applyPromo(rawCode, items, currency, now){
  var code = normalize(rawCode);
  var p = PROMOS[code];
  if(!p){ return { ok:false, code:code, error:'unknown' }; }
  var t = typeof now === 'number' ? now : Date.now();
  if(t < Date.parse(p.from)){ return { ok:false, code:code, error:'not_started' }; }
  if(t >= Date.parse(p.until)){ return { ok:false, code:code, error:'expired' }; }
  var unit = p.unitPrice[currency];
  if(typeof unit !== 'number'){ return { ok:false, code:code, error:'currency' }; }
  var count = 0;
  items.forEach(function(it){ if(p.ids.indexOf(it.id) !== -1){ count++; } });
  if(count === 0){ return { ok:false, code:code, error:'no_items' }; }
  if(count < p.minQty){ return { ok:false, code:code, error:'min_qty', need: p.minQty - count }; }
  var discount = 0;
  var out = items.map(function(it){
    if(p.ids.indexOf(it.id) === -1 || it.price <= unit){ return it; }
    discount += it.price - unit;
    var copy = {}; for(var k in it){ if(Object.prototype.hasOwnProperty.call(it, k)){ copy[k] = it[k]; } }
    copy.fullPrice = it.price;
    copy.price = unit;
    return copy;
  });
  return { ok:true, code:code, items:out, discount:discount, count:count };
}

var API = { PROMOS: PROMOS, normalize: normalize, applyPromo: applyPromo };
if (typeof module !== 'undefined' && module.exports) { module.exports = API; }
else { root.MWP_PROMO = API; }
})(this);
