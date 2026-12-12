// /warmer: ціни з catalog.js, кошик спільний з головною (localStorage), оформлення на /#cart.
(function(){
  var C = window.MWP_CATALOG || [];
  var D = {"red": {"name": "Red", "tu": "+25°C … +45°C", "te": "+25°C … +45°C", "su": "Аромат полуниці.", "se": "Strawberry scent.", "mu": "Спека і сухі дороги.", "me": "Heat and dry roads."}, "yellow": {"name": "Yellow", "tu": "+18°C … +25°C", "te": "+18°C … +25°C", "su": "Аромат лимона.", "se": "Lemon scent.", "mu": "Комфортна погода, основний сезон.", "me": "Comfortable weather, the main season."}, "green": {"name": "Green", "tu": "+5°C … +18°C", "te": "+5°C … +18°C", "su": "Аромат кави.", "se": "Coffee scent.", "mu": "Міжсезоння: прохолода і мокрі дороги.", "me": "Shoulder season: cool air and wet roads."}, "blue": {"name": "Blue", "tu": "−20°C … +5°C", "te": "−20°C … +5°C", "su": "Аромат кокоса.", "se": "Coconut scent.", "mu": "Зима і мороз.", "me": "Winter and frost."}, "power": {"name": "Power", "tu": "E-Bike", "te": "E-Bike", "su": "", "se": "", "mu": "Для електровелосипедів: більша тяга і навантаження на ланцюг.", "me": "For e-bikes: more torque and more load on the chain."}, "gravel": {"name": "Gravel", "tu": "МТБ · гревел", "te": "MTB · gravel", "su": "", "se": "", "mu": "Бездоріжжя: пил, бруд і волога.", "me": "Off-road: dust, mud and water."}, "ultimate": {"name": "Ultimate", "tu": "+20°C … +45°C", "te": "+20°C … +45°C", "su": "Аромат кави і чорниці.", "se": "Coffee and blueberry scent.", "mu": "Літо і спека, великі пробіги. Посилена формула з трьома присадками.", "me": "Summer and heat, high mileage. A reinforced formula with three additives."}};
  var root = document.documentElement;
  var CART_KEY = 'mwp-cart-v2', CURRENCY_KEY = 'mwp-currency', GEO_KEY = 'mwp-geo-country';
  var currency = 'UAH', key = 'yellow', view = 'puck';
  var prod = document.getElementById('wwProd'), img = document.getElementById('wwImg'), shot = document.getElementById('wwShot');
  function lang(){ return root.getAttribute('data-lang') === 'en' ? 'en' : 'uk'; }
  function find(id){ for(var i = 0; i < C.length; i++){ if(C[i].id === id){ return C[i]; } } return null; }
  function fmt(n, cur){
    var en = lang() === 'en';
    if(cur === 'EUR'){ return en ? '€' + n : n + ' €'; }
    return n.toLocaleString('uk-UA') + ' ' + (en ? 'UAH' : 'грн');
  }
  function render(){
    var en = lang() === 'en', d = D[key], p = find('warmer-' + key), v = p && p.variants[0];
    document.getElementById('wwName').textContent = 'Wax Warmer ' + d.name;
    document.getElementById('wwTemp').textContent = en ? d.te : d.tu;
    document.getElementById('wwScent').textContent = en ? d.se : d.su;
    document.getElementById('wwMeta').textContent = en ? d.me : d.mu;
    var ult = key === 'ultimate';
    // Фото комплекту для кожного кольору (images/warmer-kit-<колір>.webp). Ultimate має інший комплект: поки лише шайба.
    var kit = view === 'kit' && !ult;
    img.alt = kit ? (en ? 'Wax Warmer ' + d.name + ' kit: 320 g puck, two 20 g balls and a chain holder' : 'Комплект Wax Warmer ' + d.name + ': шайба 320 г, дві кульки по 20 г і фіксатор ланцюга')
                  : (en ? 'Wax Warmer ' + d.name + ' puck, 320 g' : 'Шайба Wax Warmer ' + d.name + ', 320 г');
    document.getElementById('wwCap').textContent = kit ? (en ? 'Kit: puck, 2 balls, chain holder' : 'Комплект: шайба, 2 кульки, фіксатор') : (en ? '320 g puck, Ø 100 × 48 mm' : 'Шайба 320 г, Ø 100 × 48 мм');
    document.getElementById('wwThumbs').hidden = ult;
    if(!ult){ document.getElementById('wwThumbKit').src = '/images/warmer-kit-' + key + '.webp'; }
    document.getElementById('wwAddv').textContent = ult
      ? (en ? 'Additives: tungsten disulfide (WS₂), molybdenum disulfide (MoS₂), boron nitride (BN)' : 'Присадки: дисульфід вольфраму (WS₂), дисульфід молібдену (MoS₂), нітрид бору (BN)')
      : (en ? 'Additive: boron nitride (BN)' : 'Присадка: нітрид бору (BN)');
    var up = find('warmer-ultimate'), uv = up && up.variants[0];
    if(uv){ var uc = currency, upr = C.priceFor ? C.priceFor(uv, uc) : uv.price; if(typeof upr !== 'number'){ uc = 'UAH'; upr = uv.price; } document.getElementById('ultPrice').textContent = fmt(upr, uc); }
    document.getElementById('wwThumbPuck').src = '/images/warmer-' + key + '.webp';
    document.querySelectorAll('.ww-thumb').forEach(function(b){ b.setAttribute('aria-pressed', String(b.getAttribute('data-view') === (kit ? 'kit' : 'puck'))); });
    prod.classList.toggle('is-ult', ult);
    document.getElementById('wwKitStd').hidden = ult;
    document.getElementById('wwKitUlt').hidden = !ult;
    document.getElementById('wwKitH').textContent = ult ? (en ? 'Ultimate kit' : 'Комплект Ultimate') : (en ? 'In the box, 360 g of wax' : 'У комплекті 360 г суміші');
    var onReq = !v || typeof v.price !== 'number';
    document.getElementById('wwAdd').hidden = onReq;
    document.getElementById('wwAsk').hidden = !onReq;
    var priceEl = document.getElementById('wwPrice');
    if(onReq){ priceEl.textContent = en ? 'Price on request' : 'Ціна за запитом'; }
    else {
      var cur = currency, price = C.priceFor ? C.priceFor(v, cur) : v.price;
      if(typeof price !== 'number'){ cur = 'UAH'; price = v.price; }
      priceEl.textContent = fmt(price, cur);
    }
    document.querySelectorAll('.sw').forEach(function(b){ b.setAttribute('aria-pressed', String(b.getAttribute('data-key') === key)); });
  }
  function showImg(){
    var next = (view === 'kit' && key !== 'ultimate') ? '/images/warmer-kit-' + key + '.webp' : '/images/warmer-' + key + '.webp';
    if(img.getAttribute('src') !== next){
      shot.classList.add('is-swapping');
      var pre = new Image();
      pre.onload = pre.onerror = function(){ img.src = next; shot.classList.remove('is-swapping'); };
      pre.src = next;
    }
  }
  document.getElementById('wwThumbs').addEventListener('click', function(e){
    var b = e.target.closest('.ww-thumb'); if(!b){ return; }
    view = b.getAttribute('data-view'); showImg(); render();
  });
  document.getElementById('ultPick').addEventListener('click', function(){
    select('ultimate', true);
    prod.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  });
  document.getElementById('wwPlay').addEventListener('click', function(){
    var f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/eXokPu4hsKw?autoplay=1&rel=0&playsinline=1';
    f.title = lang() === 'en' ? 'Waxing a chain in a wax pot, MAX WAX PRO test' : 'Варіння ланцюга у воскоплаві, тест MAX WAX PRO';
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.allowFullscreen = true;
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    var box = document.getElementById('wwVideo'); box.innerHTML = ''; box.appendChild(f);
    if(window.mwpTrack){ window.mwpTrack('video_play', { video_id: 'eXokPu4hsKw' }); }
  });
  function select(k, user){
    if(!D[k] || k === key && !user){ render(); return; }
    key = k;
    showImg();
    render();
    if(user && history.replaceState){ history.replaceState(null, '', '#' + k); }
  }
  document.getElementById('wwSw').addEventListener('click', function(e){
    var b = e.target.closest('.sw'); if(b){ select(b.getAttribute('data-key'), true); }
  });
  // попередньо завантажити інші кольори, коли сторінка вже показана
  window.addEventListener('load', function(){ Object.keys(D).forEach(function(k){ var i = new Image(); i.src = '/images/warmer-' + k + '.webp'; }); });

  var toast = document.getElementById('dmToast'), toastText = document.getElementById('dmToastText'), toastTimer;
  document.getElementById('wwAdd').addEventListener('click', function(){
    var id = 'warmer-' + key, p = find(id);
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
    document.querySelectorAll('img[data-alt-uk]').forEach(function(i){ i.alt = i.getAttribute(en ? 'data-alt-en' : 'data-alt-uk'); });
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
