// /diamond: ціни й комплект беруться з catalog.js; кошик спільний з головною (localStorage),
// оформлення на головній: /#cart відкриває кошик.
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
    return n.toLocaleString('uk-UA') + ' ' + (en ? 'UAH' : 'грн');
  }
  function render(){
    document.querySelectorAll('.panel[data-uid]').forEach(function(sec){
      var p = find(sec.getAttribute('data-uid'));
      if(!p){ return; }
      var v = p.variants[0];
      var cur = currency, price = C.priceFor ? C.priceFor(v, cur) : v.price;
      if(typeof price !== 'number'){ cur = 'UAH'; price = v.price; }
      sec.querySelector('[data-price]').textContent = fmt(price, cur);
      sec.querySelector('[data-kit]').textContent = (lang() === 'en' && v.labelEn) ? v.labelEn : v.label;
    });
  }

  var toast = document.getElementById('dmToast'), toastText = document.getElementById('dmToastText'), toastTimer;
  function showToast(name){
    toastText.textContent = (lang() === 'en' ? 'Added to cart: ' : 'Додано в кошик: ') + name;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function(){ toast.hidden = true; }, 6000);
  }
  document.querySelectorAll('.panel .add-btn').forEach(function(btn){
    btn.addEventListener('click', function(){
      var id = btn.closest('.panel').getAttribute('data-uid');
      var p = find(id);
      if(!p){ return; }
      var cart = [];
      try{ cart = JSON.parse(localStorage.getItem(CART_KEY)) || []; }catch(e){}
      if(!Array.isArray(cart)){ cart = []; }
      cart.push({ id: id, v: 0 });
      try{ localStorage.setItem(CART_KEY, JSON.stringify(cart)); }catch(e){}
      var count = document.getElementById('cartCount');
      if(count){ count.textContent = cart.length; }
      var cb = document.querySelector('.cart-btn');
      if(cb){ cb.classList.remove('bump'); void cb.offsetWidth; cb.classList.add('bump'); }
      showToast(p.name.replace(/^Royal Eggs\s+/, ''));
    });
  });

  // Панно як у PRO: відкрите одне; взимку Ice, решту року Black (просто стартовий вибір)
  var mosaic = document.getElementById('dmMosaic');
  function openPanel(tone, user){
    mosaic.querySelectorAll('.panel').forEach(function(el){
      var on = el.getAttribute('data-tone') === tone;
      el.classList.toggle('is-open', on);
      el.querySelector('.panel-toggle').setAttribute('aria-pressed', String(on));
      if(on){
        var img = el.querySelector('.shot img'); if(img){ img.removeAttribute('loading'); }
        if(user && window.matchMedia('(max-width:760px)').matches){
          var top = el.getBoundingClientRect().top;
          if(top < 70 || top > window.innerHeight * 0.6){ el.scrollIntoView({ block:'start' }); }
        }
      }
    });
  }
  var m = new Date().getMonth() + 1;
  var hashTone = (location.hash || '').slice(1);
  openPanel(['ice','pearl','black'].indexOf(hashTone) !== -1 ? hashTone : (m >= 11 || m <= 3 ? 'ice' : 'black'));
  mosaic.addEventListener('click', function(e){
    var t = e.target.closest('.panel-toggle');
    if(t){ openPanel(t.closest('.panel').getAttribute('data-tone'), true); return; }
    var th = e.target.closest('.thumb');
    if(th){
      var img = th.closest('.panel').querySelector('.shot img');
      img.src = th.getAttribute('data-src');
      th.parentNode.querySelectorAll('.thumb').forEach(function(b){ b.setAttribute('aria-pressed', String(b === th)); });
    }
  });
  window.addEventListener('hashchange', function(){
    var h = location.hash.slice(1);
    if(['ice','pearl','black'].indexOf(h) !== -1){ openPanel(h); document.getElementById('dmMosaic').scrollIntoView({ block:'start' }); }
  });
  function syncAlts(){
    var en = lang() === 'en';
    document.querySelectorAll('.shot img[data-alt-uk]').forEach(function(i){ i.alt = i.getAttribute(en ? 'data-alt-en' : 'data-alt-uk'); });
    document.querySelectorAll('[data-aria-uk]').forEach(function(e){ e.setAttribute('aria-label', e.getAttribute(en ? 'data-aria-en' : 'data-aria-uk')); });
  }
  syncAlts();
  if(window.MutationObserver){ new MutationObserver(syncAlts).observe(root, { attributes:true, attributeFilter:['data-lang'] }); }

  // Валюта: як на головній. Не з України: ціни в євро.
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
