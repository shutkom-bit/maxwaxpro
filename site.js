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

  // ---------------- новорічна гірлянда під шапкою (1 грудня … 14 січня) ----------------
  (function(){
    var d = new Date(), m = d.getMonth(), day = d.getDate();
    var head = document.querySelector('header');
    if(!head || !(m === 11 || (m === 0 && day <= 14))){ return; }
    root.classList.add('xmas');
    // шапка Санти на бджолі в логотипі
    var mark = head.querySelector('.logo-mark');
    if(mark){
      var hat = document.createElement('span');
      hat.className = 'logo-hat';
      hat.setAttribute('aria-hidden', 'true');
      hat.innerHTML = '<svg viewBox="0 0 120 92"><path d="M12 72C16 44 38 16 72 12c20-2 34 10 38 30-8-9-20-12-28-7 10 12 15 25 18 37z" fill="#d6402b"/><path d="M72 12c20-2 34 10 38 30-8-9-20-12-28-7-4-8-6-15-10-23z" fill="#a8301f"/><circle cx="110" cy="46" r="10" fill="#fff"/><rect x="4" y="64" width="104" height="22" rx="11" fill="#fff"/><path d="M10 80h92" stroke="#dfe7ef" stroke-width="5" stroke-linecap="round"/></svg>';
      mark.parentNode.insertBefore(hat, mark.nextSibling);
      // сніг на короні (координати в системі логотипа 360×236)
      var snow = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      snow.setAttribute('class', 'logo-snow');
      snow.setAttribute('viewBox', '0 0 360 236');
      snow.setAttribute('aria-hidden', 'true');
      snow.innerHTML = '<path d="M128 44c2-6 6-9 10-8 3-5 8-6 12-3 4-4 10-4 14 0 4-6 12-7 17-2 5-5 13-5 18 0 4-4 10-4 14 0 4-3 9-2 12 3 4-1 8 2 10 8z"/><ellipse cx="125" cy="22.5" rx="7" ry="3.6"/><ellipse cx="151" cy="15" rx="7" ry="3.6"/><ellipse cx="181" cy="2" rx="7.5" ry="3.8"/><ellipse cx="213" cy="15" rx="7" ry="3.6"/><ellipse cx="235" cy="22.5" rx="7" ry="3.6"/><path d="M142 61c4-5 10-6 15-3 5-4 12-4 17-1 5-4 13-4 18 0 5-3 11-3 16 1 4-2 9-1 12 3z"/>';
      mark.parentNode.insertBefore(snow, hat);
      // кучугури снігу під написом MAX WAX PRO
      var word = head.querySelector('.brand-word');
      var drift = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      drift.setAttribute('class', 'brand-drift');
      drift.setAttribute('viewBox', '0 0 200 16');
      drift.setAttribute('preserveAspectRatio', 'none');
      drift.setAttribute('aria-hidden', 'true');
      drift.innerHTML = '<path d="M0 15C4 9 10 7 16 9C22 3 32 2 40 7C46 4 54 4 60 8C68 1 82 1 90 7C96 4 104 4 110 8C118 2 130 2 138 7C144 4 152 4 158 8C166 3 178 3 186 8C192 9 198 12 200 15Z"/>';
      if(word){ word.parentNode.insertBefore(drift, word.nextSibling); }
      var placeHat = function(){
        var w = mark.offsetWidth, h = mark.offsetHeight;
        hat.style.left = (mark.offsetLeft + w * .335) + 'px';
        hat.style.top = (mark.offsetTop + h * .235) + 'px';
        hat.style.width = (w * .34) + 'px';
        snow.style.left = mark.offsetLeft + 'px';
        snow.style.top = mark.offsetTop + 'px';
        snow.style.width = w + 'px';
        snow.style.height = h + 'px';
        if(word){
          drift.style.left = (word.offsetLeft - 6) + 'px';
          drift.style.top = (word.offsetTop + word.offsetHeight - 7) + 'px';
          drift.style.width = (word.offsetWidth + 12) + 'px';
        }
      };
      placeHat();
      window.addEventListener('resize', placeHat);
    }
    var g = document.createElement('div');
    g.className = 'garland';
    g.setAttribute('aria-hidden', 'true');
    head.appendChild(g);
    // ялинкова гірлянда-змійка попід пунктами меню
    var nav = head.querySelector('nav.links');
    var pine = null;
    if(nav){
      pine = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      pine.setAttribute('class', 'pine');
      pine.setAttribute('aria-hidden', 'true');
      nav.insertBefore(pine, nav.firstChild);
    }
    function drawPine(){
      if(!pine){ return; }
      var links = nav.querySelectorAll('a');
      if(!links.length || !links[0].offsetWidth){ pine.innerHTML = ''; return; }
      var W = nav.offsetWidth, H = nav.offsetHeight, top = 9, low = H - 3, mid = H / 2 - 2;
      var pts = [[-22, top]];
      for(var i = 0; i < links.length - 1; i++){
        var a = links[i], b = links[i + 1];
        pts.push([(a.offsetLeft + a.offsetWidth + b.offsetLeft) / 2, mid]);
      }
      pts.push([W + 22, top]);
      var d = 'M' + pts[0][0] + ' ' + pts[0][1];
      for(var j = 1; j < pts.length; j++){
        var p = pts[j - 1], q = pts[j];
        var c = 2 * low - (p[1] + q[1]) / 2;
        d += 'Q' + ((p[0] + q[0]) / 2) + ' ' + c + ' ' + q[0] + ' ' + q[1];
      }
      var balls = '';
      var COLORS = ['#d6402b', '#f2c230', '#d6402b', '#5aa9ff', '#f2c230'];
      for(var k = 1; k < pts.length - 1; k++){
        var x = pts[k][0], y = pts[k][1];
        balls += '<g class="pine-ball"><path d="M' + x + ' ' + (y + 1) + 'v5" stroke="#c9a34a" stroke-width="1"/><rect x="' + (x - 2) + '" y="' + (y + 5) + '" width="4" height="2.5" rx=".6" fill="#c9a34a"/><circle cx="' + x + '" cy="' + (y + 11.5) + '" r="4.6" fill="' + COLORS[(k - 1) % COLORS.length] + '"/><circle cx="' + (x - 1.6) + '" cy="' + (y + 10) + '" r="1.3" fill="#fff" opacity=".7"/></g>';
      }
      pine.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      pine.innerHTML = '<path class="pine-1" d="' + d + '"/><path class="pine-2" d="' + d + '"/><path class="pine-3" d="' + d + '"/>' + balls;
    }
    var STEP = 64;
    function hang(){
      var n = Math.ceil(head.clientWidth / STEP), html = '';
      for(var i = 0; i < n; i++){ html += '<i style="left:' + (i * STEP + 27) + 'px"></i>'; }
      g.innerHTML = html;
    }
    hang();
    window.addEventListener('resize', hang);
    drawPine();
    window.addEventListener('resize', drawPine);
    if(document.fonts && document.fonts.ready){ document.fonts.ready.then(function(){ drawPine(); if(window.dispatchEvent){ window.dispatchEvent(new Event('resize')); } }); }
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

/* Невидима Google reCAPTCHA v3 для форм (замовлення, оплата, дилер, відгук).
   Скрипт Google вантажимо лише тоді, коли людина почала заповнювати форму.
   Порожній ключ = перевірка вимкнена, форми працюють як раніше. */
(function(){
  var SITE_KEY = '6LecgUMuAAAAAJkNgFjc3Y_9WSZt1ROLTX9L64Ge';
  var loading = null;
  function load(){
    if(!SITE_KEY){ return Promise.resolve(null); }
    if(loading){ return loading; }
    loading = new Promise(function(resolve){
      var s = document.createElement('script');
      s.src = 'https://www.google.com/recaptcha/api.js?render=' + encodeURIComponent(SITE_KEY);
      s.async = true;
      s.onload = function(){ window.grecaptcha.ready(function(){ resolve(window.grecaptcha); }); };
      s.onerror = function(){ loading = null; resolve(null); };
      document.head.appendChild(s);
    });
    return loading;
  }
  // Токен живе 2 хвилини, тому беремо його безпосередньо перед відправленням.
  window.mwpCaptcha = function(action){
    var done = load().then(function(g){
      if(!g){ return ''; }
      return g.execute(SITE_KEY, { action: action }).then(function(t){ return t || ''; }, function(){ return ''; });
    });
    var timeout = new Promise(function(resolve){ setTimeout(function(){ resolve(''); }, 8000); });
    return Promise.race([done, timeout]);
  };
  document.addEventListener('focusin', function(e){
    if(e.target && e.target.closest && e.target.closest('form')){ load(); }
  });
})();

/* ---------------------------------------------------------------
   Google Analytics 4. Вмикається лише після згоди відвідувача
   (банер внизу). Вибір зберігається в localStorage 'mwp-consent'.
   Події з інших скриптів: window.mwpTrack('add_to_cart', {...}).
   --------------------------------------------------------------- */
(function(){
  var GA_ID = 'G-2M352EE4J2';
  var KEY = 'mwp-consent';
  var loaded = false;
  window.dataLayer = window.dataLayer || [];
  function gtag(){ window.dataLayer.push(arguments); }
  function get(){ try{ return localStorage.getItem(KEY); }catch(e){ return null; } }
  function put(v){ try{ localStorage.setItem(KEY, v); }catch(e){} }
  function load(){
    if(loaded){ gtag('consent', 'update', { analytics_storage: 'granted' }); return; }
    loaded = true;
    window.gtag = gtag;
    gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
    gtag('js', new Date());
    gtag('config', GA_ID);
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(s);
  }
  function revoke(){
    if(loaded){ gtag('consent', 'update', { analytics_storage: 'denied' }); }
    // прибираємо cookie Google Analytics, якщо вони вже встигли зʼявитися
    document.cookie.split(';').forEach(function(c){
      var n = c.split('=')[0].trim();
      if(/^_ga/.test(n)){
        var host = location.hostname.replace(/^www\./, '');
        ['', '; domain=.' + host, '; domain=' + location.hostname].forEach(function(d){
          document.cookie = n + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + d;
        });
      }
    });
  }
  window.mwpTrack = function(name, params){
    if(loaded && get() === 'granted'){ gtag('event', name, params || {}); }
  };

  var T = {
    uk: { text: 'Ми використовуємо cookie Google Analytics, щоб бачити, як працює сайт і звідки приходять покупці. Без вашої згоди вони не вмикаються.', more: 'Детальніше', yes: 'Прийняти', no: 'Відхилити' },
    en: { text: 'We use Google Analytics cookies to see how the site works and where customers come from. They stay off without your consent.', more: 'Learn more', yes: 'Accept', no: 'Decline' }
  };
  var bar = null;
  function hide(){ if(bar){ bar.remove(); bar = null; } }
  function show(){
    if(bar){ return; }
    var l = document.documentElement.getAttribute('data-lang') === 'en' ? 'en' : 'uk';
    bar = document.createElement('div');
    bar.className = 'consent';
    bar.setAttribute('role', 'dialog');
    bar.setAttribute('aria-label', 'Cookie');
    bar.innerHTML =
      '<p><span data-uk="' + T.uk.text + '" data-en="' + T.en.text + '">' + T[l].text + '</span> ' +
      '<a href="/privacy#cookies" data-uk="' + T.uk.more + '" data-en="' + T.en.more + '">' + T[l].more + '</a></p>' +
      '<div class="consent-btns">' +
      '<button type="button" class="btn btn-accent consent-yes" data-uk="' + T.uk.yes + '" data-en="' + T.en.yes + '">' + T[l].yes + '</button>' +
      '<button type="button" class="btn consent-no" data-uk="' + T.uk.no + '" data-en="' + T.en.no + '">' + T[l].no + '</button>' +
      '</div>';
    document.body.appendChild(bar);
    bar.querySelector('.consent-yes').addEventListener('click', function(){ put('granted'); hide(); load(); });
    bar.querySelector('.consent-no').addEventListener('click', function(){ put('denied'); hide(); revoke(); });
  }
  // кнопка «Змінити вибір cookie» в політиці конфіденційності
  window.mwpConsent = show;
  document.querySelectorAll('[data-consent-open]').forEach(function(b){ b.addEventListener('click', show); });

  var c = get();
  if(c === 'granted'){ load(); }
  else if(c !== 'denied'){
    if(document.readyState === 'loading'){ document.addEventListener('DOMContentLoaded', show); } else { show(); }
  }
})();
