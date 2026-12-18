// /sting: перемикач фасування (200 г / 333 г), ціна з catalog.js у гривнях або євро,
// кнопка «У кошик». Кошик спільний з головною (localStorage), оформлення: /#cart.
(function(){
  var C = window.MWP_CATALOG || [];
  var root = document.documentElement;
  var CART_KEY = 'mwp-cart-v2', CURRENCY_KEY = 'mwp-currency', GEO_KEY = 'mwp-geo-country';
  var currency = 'UAH';
  function lang(){ return root.getAttribute('data-lang') === 'en' ? 'en' : 'uk'; }
  function find(id){ for(var i = 0; i < C.length; i++){ if(C[i].id === id){ return C[i]; } } return null; }
  function fmt(n, cur){
    var en = lang() === 'en';
    if(cur === 'EUR'){ return en ? '€' + n : n + ' €'; }
    return n.toLocaleString(en ? 'en-US' : 'uk-UA') + ' ' + (en ? 'UAH' : 'грн');
  }
  function selected(buy){
    var b = buy.querySelector('.sn-size[aria-pressed="true"]');
    return b ? Number(b.getAttribute('data-v')) || 0 : 0;
  }
  function renderOne(buy){
    var p = find(buy.getAttribute('data-uid'));
    var el = buy.querySelector('.sn-price');
    if(!p || !el){ return; }
    var v = p.variants[selected(buy)] || p.variants[0];
    var cur = currency, price = C.priceFor ? C.priceFor(v, cur) : v.price;
    if(typeof price !== 'number'){ cur = 'UAH'; price = v.price; }
    // ціна вже в потрібній мові; знімаємо data-uk/en, щоб site.js її не перезаписав
    el.removeAttribute('data-uk'); el.removeAttribute('data-en');
    el.textContent = fmt(price, cur);
  }
  function render(){
    document.querySelectorAll('.sn-buy[data-uid]').forEach(renderOne);
    var en = lang() === 'en';
    document.querySelectorAll('img[data-alt-uk]').forEach(function(i){ i.alt = i.getAttribute(en ? 'data-alt-en' : 'data-alt-uk'); });
  }

  var toast = document.getElementById('snToast'), toastText = document.getElementById('snToastText'), toastTimer;
  function showToast(text){
    if(!toast){ return; }
    toastText.textContent = (lang() === 'en' ? 'Added to cart: ' : 'Додано в кошик: ') + text;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function(){ toast.hidden = true; }, 6000);
  }
  function addToCart(buy){
    var id = buy.getAttribute('data-uid'), p = find(id), v = selected(buy);
    if(!p || !p.variants[v]){ return; }
    var cart = [];
    try{ cart = JSON.parse(localStorage.getItem(CART_KEY)) || []; }catch(e){}
    if(!Array.isArray(cart)){ cart = []; }
    cart.push({ id: id, v: v });
    try{ localStorage.setItem(CART_KEY, JSON.stringify(cart)); }catch(e){}
    var count = document.getElementById('cartCount');
    if(count){ count.textContent = cart.length; }
    var cb = document.querySelector('.cart-btn');
    if(cb){ cb.classList.remove('bump'); void cb.offsetWidth; cb.classList.add('bump'); }
    var size = p.variants[v][lang() === 'en' ? 'shortEn' : 'short'] || '';
    showToast(p.name.replace(/^ROYAL STING\s+/, '') + (size ? ', ' + size : ''));
    if(window.mwpTrack){
      window.mwpTrack('add_to_cart', { currency: 'UAH', value: p.variants[v].price, items: [{ item_id: id, item_name: p.name }] });
    }
  }

  document.addEventListener('click', function(e){
    var add = e.target.closest('.sn-add');
    if(add){ addToCart(add.closest('.sn-buy')); return; }
    var b = e.target.closest('.sn-size');
    if(!b){ return; }
    var buy = b.closest('.sn-buy');
    buy.querySelectorAll('.sn-size').forEach(function(x){ x.setAttribute('aria-pressed', String(x === b)); });
    renderOne(buy);
  });

  // Валюта: як на головній і /diamond. Не з України: ціни в євро.
  function setCurrency(c){ currency = c === 'EUR' ? 'EUR' : 'UAH'; render(); }
  var savedCur, geo;
  try{ savedCur = localStorage.getItem(CURRENCY_KEY); geo = sessionStorage.getItem(GEO_KEY); }catch(e){}
  if(savedCur === 'EUR' || savedCur === 'UAH'){ setCurrency(savedCur); }
  else if(geo){ setCurrency(geo !== 'UA' ? 'EUR' : 'UAH'); }
  else {
    render();
    var testCountry = (location.search.match(/[?&]country=([A-Za-z]{2})/) || [])[1];
    fetch('/api/geo' + (testCountry ? '?country=' + testCountry : ''), { headers:{ 'Accept':'application/json' } })
      .then(function(r){ return r.ok ? r.json() : null; })
      .then(function(d){
        if(!d || !d.ok){ return; }
        try{ sessionStorage.setItem(GEO_KEY, d.country); }catch(e){}
        setCurrency(d.country !== 'UA' ? 'EUR' : 'UAH');
      })
      .catch(function(){});
  }
  if(window.MutationObserver){
    new MutationObserver(render).observe(root, { attributes:true, attributeFilter:['data-lang'] });
  }
})();

// сніжинки над верхнім і нижнім снiжними блоками
(function(){
  if(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches){ return; }
  document.querySelectorAll('.snow-flakes').forEach(function(box){
    var sec = box.parentNode;
    var n = window.innerWidth < 600 ? 22 : 45, html = '';
    for(var i = 0; i < n; i++){
      var s = (2 + Math.random() * 4.5).toFixed(1), d = (9 + Math.random() * 10).toFixed(1);
      html += '<i class="flake" style="--x:' + (Math.random() * 100).toFixed(1) + '%;--s:' + s + 'px;--o:' + (.45 + Math.random() * .5).toFixed(2) +
        ';--d:' + d + 's;--delay:-' + (Math.random() * d).toFixed(1) + 's;--sway:' + Math.round(Math.random() * 50 - 25) + 'px"></i>';
    }
    box.insertAdjacentHTML('beforeend', html);
    function fall(){ box.style.setProperty('--fall', (sec.offsetHeight + 24) + 'px'); }
    fall();
    window.addEventListener('resize', fall);
  });
})();
