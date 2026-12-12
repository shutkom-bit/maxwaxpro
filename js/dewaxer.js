// /dewaxer: ціни з catalog.js, кошик спільний з головною (localStorage), оформлення на /#cart.
(function(){
  var C = window.MWP_CATALOG || [];
  var D = {"red": {"name": "Red", "tu": "+25°C … +45°C", "te": "+25°C … +45°C", "mu": "Для спеки і сухих доріг, у парі з воском Red.", "me": "For heat and dry roads, paired with Red wax."}, "yellow": {"name": "Yellow", "tu": "+18°C … +25°C", "te": "+18°C … +25°C", "mu": "Для теплої погоди, основний сезон, у парі з воском Yellow.", "me": "For warm weather, the main season, paired with Yellow wax."}, "green": {"name": "Green", "tu": "+5°C … +18°C", "te": "+5°C … +18°C", "mu": "Для міжсезоння, прохолоди і мокрих доріг, у парі з воском Green.", "me": "For the shoulder season, cool air and wet roads, paired with Green wax."}, "blue": {"name": "Blue", "tu": "−20°C … +5°C", "te": "−20°C … +5°C", "mu": "Для холоду і морозу, у парі з воском Blue.", "me": "For cold and frost, paired with Blue wax."}};
  var root = document.documentElement;
  var CART_KEY = 'mwp-cart-v2', CURRENCY_KEY = 'mwp-currency', GEO_KEY = 'mwp-geo-country';
  var currency = 'UAH', key = 'yellow';
  var img = document.getElementById('wwImg'), shot = document.getElementById('wwShot');
  function lang(){ return root.getAttribute('data-lang') === 'en' ? 'en' : 'uk'; }
  function find(id){ for(var i = 0; i < C.length; i++){ if(C[i].id === id){ return C[i]; } } return null; }
  function fmt(n, cur){
    var en = lang() === 'en';
    if(cur === 'EUR'){ return en ? '€' + n : n + ' €'; }
    return n.toLocaleString('uk-UA') + ' ' + (en ? 'UAH' : 'грн');
  }
  function render(){
    var en = lang() === 'en', d = D[key], p = find('dewaxer-' + key), v = p && p.variants[0];
    document.getElementById('wwName').innerHTML = 'Chain <span class="nw">De-Waxer</span> ' + d.name;
    document.getElementById('wwTemp').textContent = en ? d.te : d.tu;
    document.getElementById('wwMeta').textContent = en ? d.me : d.mu;
    img.alt = en ? 'Chain De-Waxer ' + d.name + ' 100 g pouch and a 25 g disc' : 'Пакет Chain De-Waxer ' + d.name + ', 100 г, і шайба 25 г';
    if(v){
      var cur = currency, price = C.priceFor ? C.priceFor(v, cur) : v.price;
      if(typeof price !== 'number'){ cur = 'UAH'; price = v.price; }
      document.getElementById('wwPrice').textContent = fmt(price, cur);
    }
    document.querySelectorAll('.sw').forEach(function(b){ b.setAttribute('aria-pressed', String(b.getAttribute('data-key') === key)); });
  }
  function showImg(){
    var next = '/images/dewaxer-' + key + '.webp';
    if(img.getAttribute('src') !== next){
      shot.classList.add('is-swapping');
      var pre = new Image();
      pre.onload = pre.onerror = function(){ img.src = next; shot.classList.remove('is-swapping'); };
      pre.src = next;
    }
  }
  function select(k, user){
    if(!D[k] || k === key && !user){ render(); return; }
    key = k; showImg(); render();
    if(user && history.replaceState){ history.replaceState(null, '', '#' + k); }
  }
  document.getElementById('wwSw').addEventListener('click', function(e){
    var b = e.target.closest('.sw'); if(b){ select(b.getAttribute('data-key'), true); }
  });
  window.addEventListener('load', function(){ Object.keys(D).forEach(function(k){ var i = new Image(); i.src = '/images/dewaxer-' + k + '.webp'; }); });

  var toast = document.getElementById('dmToast'), toastText = document.getElementById('dmToastText'), toastTimer;
  document.getElementById('wwAdd').addEventListener('click', function(){
    var id = 'dewaxer-' + key, p = find(id);
    if(!p || typeof p.variants[0].price !== 'number'){ return; }
    var cart = [];
    try{ cart = JSON.parse(localStorage.getItem(CART_KEY)) || []; }catch(e){}
    if(!Array.isArray(cart)){ cart = []; }
    cart.push({ id: id, v: 0 });
    try{ localStorage.setItem(CART_KEY, JSON.stringify(cart)); }catch(e){}
    var count = document.getElementById('cartCount');
    if(count){ count.textContent = cart.length; }
    var cb = document.querySelector('.cart-btn');
    if(cb){ cb.classList.remove('bump'); void cb.offsetWidth; cb.classList.add('bump'); }
    if(window.mwpTrack){ window.mwpTrack('add_to_cart', { item_id: id, item_name: p.name, price: p.variants[0].price, currency: 'UAH' }); }
    toastText.textContent = (lang() === 'en' ? 'Added to cart: ' : 'Додано в кошик: ') + p.name;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function(){ toast.hidden = true; }, 6000);
  });

  var h0 = (location.hash || '').slice(1);
  select(D[h0] ? h0 : 'yellow');
  window.addEventListener('hashchange', function(){ var h = location.hash.slice(1); if(D[h]){ select(h); } });

  function syncAria(){
    var en = lang() === 'en';
    document.querySelectorAll('[data-aria-uk]').forEach(function(e){ e.setAttribute('aria-label', e.getAttribute(en ? 'data-aria-en' : 'data-aria-uk')); });
  }
  syncAria();
  if(window.MutationObserver){ new MutationObserver(function(){ render(); syncAria(); }).observe(root, { attributes:true, attributeFilter:['data-lang'] }); }

  function setCurrency(c){ currency = c === 'EUR' ? 'EUR' : 'UAH'; render(); }
  var savedCur, geo;
  try{ savedCur = localStorage.getItem(CURRENCY_KEY); geo = sessionStorage.getItem(GEO_KEY); }catch(e){}
  if(savedCur === 'EUR' || savedCur === 'UAH'){ setCurrency(savedCur); }
  else if(geo){ setCurrency(geo !== 'UA' ? 'EUR' : 'UAH'); }
  else {
    var testCountry = (location.search.match(/[?&]country=([A-Za-z]{2})/) || [])[1];
    fetch('/api/geo' + (testCountry ? '?country=' + testCountry : ''), { headers:{ 'Accept':'application/json' } })
      .then(function(r){ return r.ok ? r.json() : null; })
      .then(function(d){ if(!d || !d.ok){ return; } try{ sessionStorage.setItem(GEO_KEY, d.country); }catch(e){} setCurrency(d.country !== 'UA' ? 'EUR' : 'UAH'); })
      .catch(function(){});
  }
})();
