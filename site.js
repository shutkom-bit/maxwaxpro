/* MAX WAX PRO: спільна поведінка всіх сторінок.
   - меню мов з іконкою перекладу і перемикач теми (усі сторінки);
   - мобільне меню, переклад UA/EN і лічильник кошика (лише внутрішні сторінки:
     на головній це робить її власний скрипт разом із кошиком). */
(function(){
  var root = document.documentElement;
  var HOME = !!document.getElementById('mosaic');
  var LANG_KEY = 'mwp-lang-v1';
  var CART_KEY = 'mwp-cart-v2';
  var THEME_KEY = 'mwp-theme';

  // ---------------- тема ----------------
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function effectiveTheme(){
    var t = root.getAttribute('data-theme');
    if(t === 'dark' || t === 'light'){ return t; }
    return mq && mq.matches ? 'dark' : 'light';
  }
  function syncTheme(){ root.setAttribute('data-theme-eff', effectiveTheme()); }
  document.querySelectorAll('[data-theme-toggle]').forEach(function(btn){
    btn.addEventListener('click', function(){
      var next = effectiveTheme() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try{ localStorage.setItem(THEME_KEY, next); }catch(e){}
      syncTheme();
    });
  });
  if(mq && mq.addEventListener){ mq.addEventListener('change', syncTheme); }
  syncTheme();

  // ---------------- меню мов ----------------
  var trigger = document.getElementById('langTrigger');
  var list = document.getElementById('langList');
  function closeLang(focusBack){
    if(!list || list.hidden){ return; }
    list.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    if(focusBack){ trigger.focus(); }
  }
  if(trigger && list){
    trigger.addEventListener('click', function(e){
      e.stopPropagation();
      var open = list.hidden;
      list.hidden = !open;
      trigger.setAttribute('aria-expanded', String(open));
      if(open){ var a = list.querySelector('.lang-btn.active') || list.querySelector('.lang-btn'); if(a){ a.focus(); } }
    });
    list.addEventListener('click', function(e){ if(e.target.closest('.lang-btn')){ closeLang(true); } });
    document.addEventListener('click', function(e){ if(!e.target.closest('.lang-menu')){ closeLang(false); } });
    document.addEventListener('keydown', function(e){ if(e.key === 'Escape'){ closeLang(true); } });
  }
  function syncLangLabel(){
    var cur = root.getAttribute('data-lang') === 'en' ? 'EN' : 'UA';
    document.querySelectorAll('.lang-cur').forEach(function(el){ el.textContent = cur; });
  }
  if(window.MutationObserver){
    new MutationObserver(syncLangLabel).observe(root, { attributes:true, attributeFilter:['data-lang'] });
  }
  syncLangLabel();

  // На головній на телефоні кнопка WhatsApp не перекриває «У кошик»: з'являється після першого екрана
  var wa = document.querySelector('.wa-float'), heroEl = document.getElementById('products');
  if(HOME && wa && heroEl && window.IntersectionObserver && window.matchMedia){
    var narrow = window.matchMedia('(max-width:760px)');
    new IntersectionObserver(function(entries){
      var e = entries[0];
      wa.classList.toggle('wa-off', narrow.matches && e.isIntersecting && e.intersectionRatio > 0.25);
    }, { threshold:[0, 0.25, 0.5] }).observe(heroEl);
  }

  // Поява блоків під час прокрутки. Лише те, що нижче першого екрана, і без анімації,
  // якщо людина просила менше руху. Сусідні картки з'являються з невеликим кроком.
  var REVEAL = '.sec-head,.why-shot,.step,.kit,.kit-extra,.rv-track,.rv-write-head,.ice-specs,.form-card,.card,.p-card,.req-card,.contact-box,.quote,.tone';
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(window.IntersectionObserver && !calm){
    var revealIO = new IntersectionObserver(function(entries){
      entries.forEach(function(e){
        if(!e.isIntersecting){ return; }
        var el = e.target;
        revealIO.unobserve(el);
        el.classList.add('in');
        setTimeout(function(){ el.classList.remove('reveal', 'in'); el.style.removeProperty('--rd'); }, 1000);
      });
    }, { rootMargin:'0px 0px -8% 0px' });
    document.querySelectorAll(REVEAL).forEach(function(el){
      if(el.closest('[hidden]') || el.getBoundingClientRect().top < window.innerHeight){ return; }
      var sibs = Array.prototype.filter.call(el.parentNode.children, function(c){ return c.matches(REVEAL); });
      var i = sibs.indexOf(el);
      if(i > 0){ el.style.setProperty('--rd', Math.min(i, 4) * 80 + 'ms'); }
      el.classList.add('reveal');
      revealIO.observe(el);
    });
  }

  // ---------------- смуга «Новинка»: велосипедист везе текст, у кінці механік на станку ----------------
  (function(){
    var link = document.querySelector('.announce-link');
    var txt = link && link.querySelector('.ride-text');
    if(!txt || link.querySelector('.ride-bike')){ return; }
    var BIKE = '<svg class="ride-bike" viewBox="0 0 40 26" width="40" height="26" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><g class="ride-body"><path class="ride-far" stroke-opacity=".45" d="M24 8.5L17.22 11.92L16.6 19.5"><animate attributeName="d" dur="0.9s" repeatCount="indefinite" values="M24 8.5L17.22 11.92L16.6 19.5;M24 8.5L18.49 13.74L17.06 21.2;M24 8.5L20.21 15.09L18.3 22.44;M24 8.5L20.66 15.33L20 22.9;M24 8.5L20.09 15.02L21.7 22.44;M24 8.5L19.34 14.51L22.94 21.2;M24 8.5L18.47 13.71L23.4 19.5;M24 8.5L17.52 12.47L22.94 17.8;M24 8.5L16.75 10.79L21.7 16.56;M24 8.5L16.45 9.38L20 16.1;M24 8.5L16.43 9.19L18.3 16.56;M24 8.5L16.6 10.21L17.06 17.8;M24 8.5L17.22 11.92L16.6 19.5"/></path><g><circle cx="8" cy="19.5" r="5.6"/><g stroke-width="1"><path d="M8 13.9v11.2M2.4000000000000004 19.5h11.2"/><animateTransform attributeName="transform" type="rotate" from="0 8 19.5" to="-360 8 19.5" dur="0.7s" repeatCount="indefinite"/></g></g><g><circle cx="32" cy="19.5" r="5.6"/><g stroke-width="1"><path d="M32 13.9v11.2M26.4 19.5h11.2"/><animateTransform attributeName="transform" type="rotate" from="0 32 19.5" to="-360 32 19.5" dur="0.7s" repeatCount="indefinite"/></g></g><path stroke-width="1.2" d="M32 19.5L20 19.5L24.5 10M20 19.5L11.5 10.5M24.5 10L12 10.5M11.5 10.5L8 19.5M11.5 10.5l-.6-2.4h-2"/><path d="M23 9h3.5"/><path d="M24 8.5L17 4.2L11 8.2"/><circle cx="15.2" cy="2.4" r="2.2" fill="currentColor" stroke="none"/><path stroke-width="2" d="M24 8.5L18.47 13.71L23.4 19.5"><animate attributeName="d" dur="0.9s" repeatCount="indefinite" values="M24 8.5L18.47 13.71L23.4 19.5;M24 8.5L17.52 12.47L22.94 17.8;M24 8.5L16.75 10.79L21.7 16.56;M24 8.5L16.45 9.38L20 16.1;M24 8.5L16.43 9.19L18.3 16.56;M24 8.5L16.6 10.21L17.06 17.8;M24 8.5L17.22 11.92L16.6 19.5;M24 8.5L18.49 13.74L17.06 21.2;M24 8.5L20.21 15.09L18.3 22.44;M24 8.5L20.66 15.33L20 22.9;M24 8.5L20.09 15.02L21.7 22.44;M24 8.5L19.34 14.51L22.94 21.2;M24 8.5L18.47 13.71L23.4 19.5"/></path></g></svg>';
    var STAND = '<svg class="ride-stand" viewBox="0 0 40 26" width="40" height="26" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M18 25V8.5M13 25h10M18 8.5l1.8-1.5"/><g><circle cx="7" cy="11" r="4.8"/><g stroke-width="1"><path d="M7 6.2v9.6M2.2 11h9.6"/><animateTransform attributeName="transform" type="rotate" from="0 7 11" to="-360 7 11" dur="1.1s" repeatCount="indefinite"/></g></g><g><circle cx="27" cy="11" r="4.8"/><g stroke-width="1"><path d="M27 6.2v9.6M22.2 11h9.6"/><animateTransform attributeName="transform" type="rotate" from="0 27 11" to="-360 27 11" dur="1.1s" repeatCount="indefinite"/></g></g><path d="M27 11L17 11.8L20.5 5M17 11.8L9.8 5.4M20.5 5L10 5.4M9.8 5.4L7 11M19.5 4.6h2.6"/><circle cx="35" cy="4.4" r="2" fill="currentColor" stroke="none"/><path d="M35 7v9M35 16l-2 9M35 16l2 9"/><path d="M35 9L29.5 11.5"><animateTransform attributeName="transform" type="rotate" values="-14 35 9;10 35 9;-14 35 9" dur="1.1s" repeatCount="indefinite"/></path></svg>';
    txt.insertAdjacentHTML('beforebegin', BIKE);
    txt.insertAdjacentHTML('afterend', STAND);
    var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(still){
      link.querySelectorAll('svg').forEach(function(s){ if(s.pauseAnimations){ s.pauseAnimations(); } });
    } else {
      link.classList.add('ride-in');
    }
  })();

  if(HOME){ return; }

  // ---------------- внутрішні сторінки ----------------
  function applyLang(lang){
    root.setAttribute('lang', lang);
    root.setAttribute('data-lang', lang);
    var attr = lang === 'en' ? 'data-en' : 'data-uk';
    document.querySelectorAll('[data-en]').forEach(function(el){
      var val = el.getAttribute(attr);
      if(val !== null){ el.textContent = val; }
    });
    var htmlAttr = lang === 'en' ? 'data-en-html' : 'data-uk-html';
    document.querySelectorAll('[data-en-html]').forEach(function(el){
      var val = el.getAttribute(htmlAttr);
      if(val !== null){ el.innerHTML = val; }
    });
    document.querySelectorAll('[data-en-alt]').forEach(function(el){
      el.setAttribute('alt', el.getAttribute(lang === 'en' ? 'data-en-alt' : 'data-uk-alt'));
    });
    var titleEl = document.querySelector('title[data-en]');
    if(titleEl){ document.title = titleEl.textContent; }
    document.querySelectorAll('.lang-btn').forEach(function(b){
      b.classList.toggle('active', b.getAttribute('data-lang') === lang);
    });
    try{ localStorage.setItem(LANG_KEY, lang); }catch(e){}
  }
  document.querySelectorAll('.lang-btn').forEach(function(b){
    b.addEventListener('click', function(){ applyLang(b.getAttribute('data-lang')); });
  });

  var menuToggle = document.getElementById('menuToggle');
  var mobilePanel = document.getElementById('mobilePanel');
  if(menuToggle && mobilePanel){
    menuToggle.addEventListener('click', function(){
      var isOpen = mobilePanel.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });
  }

  // Кількість товарів у кошику (сам кошик живе на головній)
  var countEl = document.getElementById('cartCount');
  if(countEl){
    try{
      var saved = JSON.parse(localStorage.getItem(CART_KEY)) || [];
      countEl.textContent = Array.isArray(saved) ? saved.length : 0;
    }catch(e){}
  }

  var savedLang;
  try{ savedLang = localStorage.getItem(LANG_KEY); }catch(e){}
  applyLang(savedLang === 'en' ? 'en' : 'uk');

  // /faq#shipping: відкриваємо потрібне питання й прокручуємо до нього
  function openHashDetails(){
    var id = location.hash.slice(1);
    var el = id && /^[a-z0-9-]+$/i.test(id) ? document.getElementById(id) : null;
    if(el && el.tagName === 'DETAILS'){ el.open = true; el.scrollIntoView({ block: 'start' }); }
  }
  openHashDetails();
  window.addEventListener('hashchange', openHashDetails);
})();
