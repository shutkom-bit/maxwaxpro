(function(){
  var CATALOG = window.MWP_CATALOG || [];
  // Акція (див. SALE у catalog.js): поки діє, акційна ціна стає ціною, стара лишається для показу
  var SALE_ON = !!(CATALOG.saleOn && CATALOG.saleOn());
  if(SALE_ON){
    CATALOG.forEach(function(p){ p.variants.forEach(function(v){ if(v.sale){ v.oldPrice = v.price; v.price = v.sale; } }); });
  }

  function currentLang(){
    return document.documentElement.getAttribute('data-lang') === 'en' ? 'en' : 'uk';
  }
  // Валюта: відвідувачі не з України бачать ціни в євро (variant.eur у catalog.js).
  // Країну визначає /api/geo за IP; вибір у кошику (₴ / €) запам'ятовується.
  var CURRENCY_KEY = 'mwp-currency', GEO_KEY = 'mwp-geo-country';
  var CURRENCY = 'UAH';
  function hasEur(v){ return typeof v.eur === 'number'; }
  function useEur(v){ return CURRENCY === 'EUR' && hasEur(v); }
  function fmtPrice(n, cur){
    var en = currentLang() === 'en';
    if((cur || 'UAH') === 'EUR'){ return en ? '€' + n : n + ' €'; }
    return n.toLocaleString('uk-UA') + ' ' + (en ? 'UAH' : 'грн');
  }
  // Ціна варіанта: під час акції стара закреслена, поруч нова і мітка Black Friday
  function priceMarkup(v){
    if(useEur(v)){ return fmtPrice(v.eur, 'EUR'); }
    if(!v.oldPrice){ return fmtPrice(v.price); }
    return '<s class="old-price" aria-label="' + (currentLang() === 'en' ? 'was ' : 'було ') + fmtPrice(v.oldPrice) + '">' + fmtPrice(v.oldPrice) + '</s> ' +
      fmtPrice(v.price) + ' <span class="sale-tag">Black Friday −' + Math.round((1 - v.price / v.oldPrice) * 100) + '%</span>';
  }

  function findProductByUid(uid){
    for(var i = 0; i < CATALOG.length; i++){
      if(CATALOG[i].id === uid){ return CATALOG[i]; }
    }
    return null;
  }

  // ---------------------------------------------------------------
  // Мозаїка: чотири панно лінійки PRO. Назви, температури, аромати,
  // фото й ціни беруться з catalog.js. Які категорії показувати: VISIBLE_CATS.
  // ---------------------------------------------------------------
  // Щоб показати нову лінійку, додайте її категорію сюди, наприклад ['pro', 'warmer'].
  // PRO живе в мозаїці, решта автоматично з'являється карточками в блоці «Інші лінійки».
  var VISIBLE_CATS = ['pro'];
  var SHOWN = CATALOG.filter(function(p){ return VISIBLE_CATS.indexOf(p.cat) !== -1; });
  var EXTRA = SHOWN.filter(function(p){ return p.cat !== 'pro'; });
  var TONE_ORDER = ['blue','green','yellow','red'];
  function toneOf(p){
    for(var i = 0; i < TONE_ORDER.length; i++){ if(p.id.indexOf(TONE_ORDER[i]) !== -1){ return TONE_ORDER[i]; } }
    return 'none';
  }
  var PANELS = SHOWN.filter(function(p){ return p.cat === 'pro'; }).sort(function(a, b){ return TONE_ORDER.indexOf(toneOf(a)) - TONE_ORDER.indexOf(toneOf(b)); });

  // Нейтральні мотиви: сніг, крапля, сонце за обрієм, повне сонце
  var MOTIFS = {
    blue:'<path d="M26 4v44M7 15l38 22M7 37l38-22" /><path d="M20 8l6 5 6-5M20 44l6-5 6 5M5 22l8 1 3-7M47 30l-8-1-3 7M5 30l8-1 3 7M47 22l-8 1-3-7" />',
    green:'<path d="M26 5C26 5 11 23 11 33a15 15 0 0 0 30 0C41 23 26 5 26 5z" /><path d="M19 34a7 7 0 0 0 7 7" />',
    yellow:'<path d="M8 38h36" /><path d="M14 38a12 12 0 0 1 24 0" /><path d="M26 14v6M12 22l4 4M40 22l-4 4M4 30h5M43 30h5" />',
    red:'<circle cx="26" cy="26" r="9" /><path d="M26 3v8M26 41v8M3 26h8M41 26h8M10 10l6 6M36 36l6 6M42 10l-6 6M16 36l-6 6" />'
  };

  // Сезон за замовчуванням: просто стартовий вибір за місяцем, не твердження
  // Іконки аромату: один стиль, лінія 1.7, без заливки (крім насінин).
  var SCENT_ICONS = {
    red:    '<path d="M12 8.5c-4 0-6.5 1.9-6.5 4.8 0 3.4 3.1 6.6 6.5 8.2 3.4-1.6 6.5-4.8 6.5-8.2 0-2.9-2.5-4.8-6.5-4.8z"/><path d="M7.8 7.2c1.6.1 3 .7 4.2 1.8 1.2-1.1 2.6-1.7 4.2-1.8M12 9V3.8"/><g fill="currentColor" stroke="none"><circle cx="9.6" cy="12.6" r=".8"/><circle cx="14.4" cy="12.6" r=".8"/><circle cx="12" cy="15.4" r=".8"/><circle cx="10" cy="17.6" r=".8"/><circle cx="14" cy="17.6" r=".8"/></g>',
    yellow: '<g transform="rotate(-30 12 12)"><path d="M5.2 12c0-3.4 3-5.8 6.8-5.8s6.8 2.4 6.8 5.8-3 5.8-6.8 5.8-6.8-2.4-6.8-5.8z"/><path d="M3.4 12h1.8M18.8 12h1.8M9 10.2c.8-.9 1.8-1.4 3-1.5"/></g>',
    green:  '<g transform="rotate(35 12 12)"><ellipse cx="12" cy="12" rx="5.6" ry="8.2"/><path d="M12.4 4c-2.2 2.6-2.2 5.3 0 8s2.2 5.4-.4 8"/></g>',
    blue:   '<ellipse cx="12" cy="10" rx="8.5" ry="3"/><ellipse cx="12" cy="10" rx="5.6" ry="1.7"/><path d="M3.5 10c0 5.6 3.8 9.6 8.5 9.6s8.5-4 8.5-9.6"/>'
  };

  function defaultTone(){
    var m = new Date().getMonth() + 1;
    if(m === 12 || m <= 2 || m === 11){ return 'blue'; }
    if(m === 3 || m === 4 || m === 10){ return 'green'; }
    if(m === 5 || m === 9){ return 'yellow'; }
    return 'red';
  }
  var state = { tone: defaultTone(), size: {}, shot: {} };

  function splitTemp(t){
    var parts = String(t).split('…');
    return { lo: (parts[0] || '').trim(), hi: (parts[1] || '').trim() };
  }

  var PERKS = [
    { uk:'Відправка за 1–2 робочі дні', en:'Ships in 1–2 working days', icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 6h11v9H2zM13 9h4l3 3v3h-7"/><circle cx="6" cy="17.5" r="1.8"/><circle cx="16.5" cy="17.5" r="1.8"/></svg>' },
    { uk:'Картка, Apple Pay, Google Pay', en:'Card, Apple Pay, Google Pay', icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6 15h4"/></svg>' },
    { uk:'Повернення 14 днів (невідкритий пакет)', en:'14-day returns on unopened packs', icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>' }
  ];
  function perksMarkup(lang){
    return '<ul class="perks">' + PERKS.map(function(k){ return '<li>' + k.icon + '<span>' + (lang === 'en' ? k.en : k.uk) + '</span></li>'; }).join('') + '</ul>';
  }
  // Рядок під назвою: що це, форма, фасування (дані з catalog.js)
  function productLine(p, lang){
    var sizes = p.variants.map(function(v){ return ((lang === 'en' && v.shortEn) ? v.shortEn : (v.short || v.label)).replace(/ /g, '\u00a0'); }).join(' / ');
    return (lang === 'en' ? 'Chain wax · Pellets · ' : 'Віск для ланцюга · Дропси · ') + sizes;
  }

  var mosaicEl = document.getElementById('mosaic');

  function renderMosaic(){
    var lang = currentLang();
    var L = lang === 'en'
      ? { add:'Add to cart', size:'Pack size', kit:"What's in the box", km:'800+ km per treatment', shots:'Photos' }
      : { add:'У кошик', size:'Фасування', kit:'Що в комплекті', km:'800+ км на одній проварці', shots:'Фото' };

    mosaicEl.innerHTML = PANELS.map(function(p){
      var tone = toneOf(p);
      var open = tone === state.tone;
      var t = splitTemp(p.temp);
      var vi = state.size[p.id] || 0;
      var gi = state.shot[p.id] || 0;
      var scent = (lang === 'en' && p.scentEn) ? p.scentEn : p.scent;
      var shortName = p.name.replace(/^PRO\s+/, '');
      var shotAlt = function(g){ return p.name + ', ' + ((lang === 'en' && g.altEn) ? g.altEn : g.alt); };
      var gallery = p.gallery || [];
      return (
        '<div class="panel' + (open ? ' is-open' : '') + '" data-tone="' + tone + '" data-uid="' + p.id + '">' +
          '<button type="button" class="panel-toggle" aria-pressed="' + open + '" aria-controls="pb-' + tone + '" aria-label="' + p.name + ', ' + p.temp + '">' +
            '<svg class="motif" viewBox="0 0 52 52" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square" aria-hidden="true">' + MOTIFS[tone] + '</svg>' +
            '<span class="scale" aria-hidden="true"><span>' + t.hi + '</span><span class="bar"></span><span>' + t.lo + '</span></span>' +
            '<span class="panel-name" aria-hidden="true">' + shortName + '</span>' +
          '</button>' +
          '<div class="panel-body" id="pb-' + tone + '">' +
            '<figure class="shot" data-shot="' + gi + '">' +
              '<img src="' + (gallery[gi] ? gallery[gi].src : '') + '" alt="' + (gallery[gi] ? shotAlt(gallery[gi]) : p.name) + '" width="580" height="1100" decoding="async"' + (open ? '' : ' loading="lazy"') + '>' +
            '</figure>' +
            '<div class="info">' +
              '<h3>' + p.name + '</h3>' +
              '<p class="p-line">' + productLine(p, lang) + '</p>' +
              '<div class="t">' + p.temp + '</div>' +
              '<p class="meta">' + (scent ? '<span class="scent"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + SCENT_ICONS[tone] + '</svg>' + scent.charAt(0).toUpperCase() + scent.slice(1) + '.</span> ' : '') + L.km + '.</p>' +
              (gallery.length > 1 ? '<div class="thumbs" role="group" aria-label="' + L.shots + '">' + gallery.map(function(g, i){
                return '<button type="button" class="thumb" data-uid="' + p.id + '" data-gi="' + i + '" aria-pressed="' + (i === gi) + '" aria-label="' + shotAlt(g) + '"><img src="' + g.src + '" alt="" loading="lazy" decoding="async"></button>';
              }).join('') + '</div>' : '') +
              '<div class="sizes" role="group" aria-label="' + L.size + '">' + p.variants.map(function(v, i){
                return '<button type="button" class="size" data-uid="' + p.id + '" data-vi="' + i + '" aria-pressed="' + (i === vi) + '">' + ((lang === 'en' && v.shortEn) ? v.shortEn : (v.short || v.label)) + '</button>';
              }).join('') + '</div>' +
              '<div class="buy">' +
                '<span class="price" data-price-for="' + p.id + '">' + priceMarkup(p.variants[vi]) + '</span>' +
                '<button type="button" class="btn add-btn" data-uid="' + p.id + '">' + L.add + '</button>' +
              '</div>' +
              perksMarkup(lang) +
              '<a class="kit-link" href="#kit">' + L.kit + '</a>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }).join('');
  }

  function openPanel(tone, silent){
    if(state.tone === tone){ return; }
    state.tone = tone;
    renderKitBuy();
    mosaicEl.querySelectorAll('.panel').forEach(function(el){
      var isOpen = el.getAttribute('data-tone') === tone;
      el.classList.toggle('is-open', isOpen);
      el.querySelector('.panel-toggle').setAttribute('aria-pressed', String(isOpen));
      if(isOpen){
        var img = el.querySelector('.shot img');
        if(img){ img.removeAttribute('loading'); }
        if(!silent && window.matchMedia('(max-width:760px)').matches){
          var top = el.getBoundingClientRect().top;
          if(top < 70 || top > window.innerHeight * 0.6){ el.scrollIntoView({ block:'start', behavior: reduceMotion() ? 'auto' : 'smooth' }); }
        }
      }
    });
  }
  function reduceMotion(){ return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }

  mosaicEl.addEventListener('click', function(e){
    var toggle = e.target.closest('.panel-toggle');
    if(toggle){ state.touched = true; var tn = toggle.closest('.panel').getAttribute('data-tone'); openPanel(tn); if(window.mwpTrack){ window.mwpTrack('view_item', { items: [{ item_id: 'pro-pro-' + tn, item_name: 'PRO ' + tn.charAt(0).toUpperCase() + tn.slice(1) }] }); } return; }

    var size = e.target.closest('.size');
    if(size){
      var uid = size.getAttribute('data-uid'), vi = Number(size.getAttribute('data-vi'));
      state.size[uid] = vi;
      size.parentNode.querySelectorAll('.size').forEach(function(b){ b.setAttribute('aria-pressed', String(b === size)); });
      mosaicEl.querySelector('[data-price-for="' + uid + '"]').innerHTML = priceMarkup(findProductByUid(uid).variants[vi]);
      return;
    }

    var thumb = e.target.closest('.thumb');
    if(thumb){
      var tuid = thumb.getAttribute('data-uid'), gi = Number(thumb.getAttribute('data-gi'));
      var product = findProductByUid(tuid);
      state.shot[tuid] = gi;
      var shot = thumb.closest('.panel').querySelector('.shot');
      var img = shot.querySelector('img');
      img.src = product.gallery[gi].src;
      img.alt = thumb.getAttribute('aria-label');
      shot.setAttribute('data-shot', String(gi));
      thumb.parentNode.querySelectorAll('.thumb').forEach(function(b){ b.setAttribute('aria-pressed', String(b === thumb)); });
      return;
    }

    var add = e.target.closest('.add-btn');
    if(add){
      var auid = add.getAttribute('data-uid');
      addToCart(auid, state.size[auid] || 0);
    }
  });

  // ---------------------------------------------------------------
  // Погода відвідувача: /api/weather визначає місто за IP (Vercel)
  // і бере прогноз у MET Norway. Підказує суміш і відкриває її панно,
  // якщо людина ще сама нічого не вибрала. Немає даних: блок не показуємо.
  // ---------------------------------------------------------------
  var wxEl = document.getElementById('wx');
  var wx = null, wxShown = false;
  var TONE_NAME = { blue:'Blue', green:'Green', yellow:'Yellow', red:'Red' };
  function toneForTemp(t){ return t < 5 ? 'blue' : t < 18 ? 'green' : t < 25 ? 'yellow' : 'red'; }
  function signed(n){ return (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n); }
  function placeName(lang){
    if(wx.city){ return wx.city; }
    try{ return new Intl.DisplayNames([lang === 'en' ? 'en' : 'uk'], { type:'region' }).of(wx.country); }catch(e){ return wx.country || ''; }
  }
  function joinList(arr, last){ return arr.length < 2 ? arr.join('') : arr.slice(0, -1).join(', ') + last + arr[arr.length - 1]; }
  // Стан неба з коду MET Norway (clearsky_day, lightrain, sleet, snowshowers_night ...)
  function skyOf(sym){
    sym = String(sym || '');
    var night = /_night$/.test(sym), k = 'cloudy';
    if(/thunder/.test(sym)){ k = 'thunder'; }
    else if(/sleet/.test(sym)){ k = 'sleet'; }
    else if(/snow/.test(sym)){ k = 'snow'; }
    else if(/rain/.test(sym)){ k = 'rain'; }
    else if(/fog/.test(sym)){ k = 'fog'; }
    else if(/partlycloudy|fair/.test(sym)){ k = 'partly'; }
    else if(/clearsky/.test(sym)){ k = 'clear'; }
    else if(!sym){ k = ''; }
    return { k:k, night:night, light:/^light/.test(sym), heavy:/^heavy/.test(sym) };
  }
  var SKY_TEXT = {
    uk:{ clear:'Ясно', clearN:'Ясна ніч', partly:'Мінлива хмарність', cloudy:'Хмарно', fog:'Туман', rain:'Дощ', rainL:'Невеликий дощ', rainH:'Злива', sleet:'Мокрий сніг', snow:'Сніг', snowL:'Невеликий сніг', snowH:'Снігопад', thunder:'Гроза' },
    en:{ clear:'Clear', clearN:'Clear night', partly:'Partly cloudy', cloudy:'Cloudy', fog:'Fog', rain:'Rain', rainL:'Light rain', rainH:'Heavy rain', sleet:'Sleet', snow:'Snow', snowL:'Light snow', snowH:'Heavy snow', thunder:'Thunderstorm' }
  };
  function skyText(sky, lang){
    var t = SKY_TEXT[lang === 'en' ? 'en' : 'uk'];
    if(sky.k === 'clear' && sky.night){ return t.clearN; }
    if((sky.k === 'rain' || sky.k === 'snow') && (sky.light || sky.heavy)){ return t[sky.k + (sky.light ? 'L' : 'H')]; }
    return t[sky.k] || '';
  }
  function skyIcon(sky){
    var CL = '<path class="cl" d="M19 47h27a10 10 0 0 0 1-20 14 14 0 0 0-27-2.5A11.2 11.2 0 0 0 19 47z" fill="#e9edf2"/>';
    var CLD = '<path class="cl" d="M19 45h27a10 10 0 0 0 1-20 14 14 0 0 0-27-2.5A11.2 11.2 0 0 0 19 45z" fill="#aeb6c1"/>';
    var SUN = function(cx, cy, r){ var rays = ''; for(var i = 0; i < 8; i++){ var a = i * Math.PI / 4, x1 = cx + Math.cos(a) * (r + 4), y1 = cy + Math.sin(a) * (r + 4), x2 = cx + Math.cos(a) * (r + 9), y2 = cy + Math.sin(a) * (r + 9); rays += '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '"/>'; }
      return '<g class="rays" style="transform-origin:' + cx + 'px ' + cy + 'px" stroke="#ffd75e" stroke-width="3" stroke-linecap="round">' + rays + '</g><circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="#ffd75e"/>'; };
    var MOON = function(cx, cy){ return '<path d="M' + (cx + 4) + ' ' + (cy - 12) + 'a12 12 0 1 0 9 19 10 10 0 0 1-9-19z" fill="#f4f2ec"/><circle class="st" cx="' + (cx + 15) + '" cy="' + (cy - 10) + '" r="1.6" fill="#fff"/><circle class="st" cx="' + (cx + 19) + '" cy="' + (cy + 2) + '" r="1.2" fill="#fff"/>'; };
    var drops = '<g stroke="#8fc4ff" stroke-width="2.6" stroke-linecap="round"><line class="dp" x1="24" y1="50" x2="22" y2="56"/><line class="dp" x1="33" y1="50" x2="31" y2="56"/><line class="dp" x1="42" y1="50" x2="40" y2="56"/></g>';
    var flakes = '<g fill="#fff"><circle class="fk" cx="24" cy="52" r="2.4"/><circle class="fk" cx="33" cy="54" r="2.4"/><circle class="fk" cx="42" cy="52" r="2.4"/></g>';
    var mix = '<g><line class="dp" x1="25" y1="50" x2="23" y2="56" stroke="#8fc4ff" stroke-width="2.6" stroke-linecap="round"/><circle class="fk" cx="33" cy="53" r="2.4" fill="#fff"/><line class="dp" x1="42" y1="50" x2="40" y2="56" stroke="#8fc4ff" stroke-width="2.6" stroke-linecap="round"/></g>';
    var body = '';
    switch(sky.k){
      case 'clear': body = sky.night ? MOON(26, 32) : SUN(32, 32, 11); break;
      case 'partly': body = (sky.night ? MOON(20, 22) : SUN(24, 22, 8)) + CL; break;
      case 'fog': body = '<g stroke="#e9edf2" stroke-width="3.2" stroke-linecap="round"><line class="fg" x1="12" y1="24" x2="52" y2="24"/><line class="fg" x1="8" y1="33" x2="48" y2="33"/><line class="fg" x1="14" y1="42" x2="54" y2="42"/></g>'; break;
      case 'rain': body = CL + drops; break;
      case 'sleet': body = CL + mix; break;
      case 'snow': body = CL + flakes; break;
      case 'thunder': body = CLD + '<path class="bt" d="M33 44l-6 10h6l-3 8 10-12h-6l3-6z" fill="#ffd75e"/>' + drops.replace('stroke="#8fc4ff"', 'stroke="#8fc4ff" opacity=".7"'); break;
      default: body = CL;
    }
    return '<svg class="wx-ico" viewBox="0 0 64 64" aria-hidden="true">' + body + '</svg>';
  }
  var skyEl = document.getElementById('wxSky'), skyKind = null;
  function renderSky(sky){
    var kind = sky.k === 'thunder' ? 'thunder' : (sky.k === 'rain' || sky.k === 'snow' || sky.k === 'sleet') ? sky.k : '';
    if(kind === skyKind){ return; }
    skyKind = kind;
    if(!kind || reduceMotion()){ skyEl.innerHTML = ''; skyEl.classList.remove('on'); return; }
    var narrow = window.matchMedia('(max-width:760px)').matches;
    var n = (kind === 'snow' ? 34 : 46) * (sky.heavy ? 1.4 : sky.light ? .6 : 1) * (narrow ? .5 : 1);
    var html = '';
    for(var i = 0; i < Math.round(n); i++){
      var snowy = kind === 'snow' || (kind === 'sleet' && i % 2);
      var x = (Math.random() * 100).toFixed(1) + '%';
      var d = snowy ? (7 + Math.random() * 6) : (0.9 + Math.random() * 0.6);
      var dl = -(Math.random() * d).toFixed(2);
      var dx = snowy ? ((Math.random() * 80 - 40).toFixed(0) + 'px') : '-60px';
      var sz = (3 + Math.random() * 3).toFixed(1) + 'px';
      html += '<i class="' + (snowy ? 's' : 'r') + '" style="--x:' + x + ';--d:' + d.toFixed(2) + 's;--dl:' + dl + 's;--dx:' + dx + ';--sz:' + sz + '"></i>';
    }
    if(kind === 'thunder'){ html += '<div class="wx-flash"></div>'; }
    skyEl.innerHTML = html;
    requestAnimationFrame(function(){ skyEl.classList.add('on'); });
  }

  function renderWeather(animate){
    if(!wx){ return; }
    var lang = currentLang();
    var main = toneForTemp(wx.now);
    var sky = skyOf(wx.sym);
    renderSky(sky);
    var also = [];
    TONE_ORDER.forEach(function(tn){
      var lo = { blue:-99, green:5, yellow:18, red:25 }[tn], hi = { blue:5, green:18, yellow:25, red:99 }[tn];
      if(tn !== main && wx.max >= lo && wx.min < hi){ also.push(tn); }
    });
    var chip = function(tn){ return '<b style="--c:var(--' + tn + ')">' + TONE_NAME[tn] + '</b>'; };
    var mi = TONE_ORDER.indexOf(main);
    var colder = also.filter(function(tn){ return TONE_ORDER.indexOf(tn) < mi; });
    var warmer = also.filter(function(tn){ return TONE_ORDER.indexOf(tn) > mi; });
    var range = lang === 'en'
      ? 'This week ' + signed(wx.min) + '…' + signed(wx.max) + '°C.'
      : 'На тижні ' + signed(wx.min) + '…' + signed(wx.max) + '°C.';
    if(colder.length){ range += lang === 'en' ? ' For colder days: ' + joinList(colder.map(chip), ' or ') + '.' : ' Для холодніших днів: ' + joinList(colder.map(chip), ' або ') + '.'; }
    if(warmer.length){ range += lang === 'en' ? ' For warmer days: ' + joinList(warmer.map(chip), ' or ') + '.' : ' Для тепліших днів: ' + joinList(warmer.map(chip), ' або ') + '.'; }
    var pick = (lang === 'en' ? 'Your blend now: ' : 'Ваша суміш зараз: ') + chip(main);
    var go = '<button type="button" class="wx-go" id="wxGo" style="--c:var(--' + main + ')">' + (lang === 'en' ? 'Show ' : 'Показати ') + TONE_NAME[main] + ' ↓</button>';
    wxEl.innerHTML =
      '<div class="wx-now">' + skyIcon(sky) + '<span class="wx-city">' + escapeHtml(placeName(lang)) + (lang === 'en' ? ', now' : ', зараз') + (skyText(sky, lang) ? '<small>' + skyText(sky, lang) + '</small>' : '') + '</span>' +
      '<span class="wx-t" id="wxT">' + signed(wx.now) + '°C</span></div>' +
      '<p class="wx-pick">' + pick + '</p>' +
      '<p class="wx-more">' + range + '</p>' +
      '<div class="wx-foot">' + go +
      '<a class="wx-src" href="https://www.met.no/en" target="_blank" rel="noopener">' + (lang === 'en' ? 'Weather: MET Norway' : 'Погода: MET Norway') + '</a></div>';
    document.getElementById('wxGo').addEventListener('click', function(){
      state.touched = true;
      openPanel(main, true);
      var m = document.getElementById('mosaic');
      if(m){ m.scrollIntoView({ block:'start', behavior: reduceMotion() ? 'auto' : 'smooth' }); }
    });
    wxEl.hidden = false;
    wxEl.parentNode.classList.add('has-wx');
    if(animate && !reduceMotion()){
      wxEl.classList.add('on');
      var el = document.getElementById('wxT'), start = null, to = wx.now, dur = 700;
      var step = function(ts){
        if(start === null){ start = ts; }
        var k = Math.min(1, (ts - start) / dur), e = 1 - Math.pow(1 - k, 3);
        el.textContent = signed(Math.round(to * e)) + '°C';
        if(k < 1){ requestAnimationFrame(step); }
      };
      requestAnimationFrame(step);
    }
    if(!wxShown){
      wxShown = true;
      if(!state.touched){ openPanel(main, true); }
    }
  }
  try{
    fetch('/api/weather' + location.search.replace(/^\?(?!.*\blat=).*$/, ''), { headers:{ 'Accept':'application/json' } })
      .then(function(r){ return r.ok ? r.json() : null; })
      .then(function(d){
        if(d && d.ok && typeof d.now === 'number'){ wx = d; renderWeather(true); }
      })
      .catch(function(){});
  }catch(e){}

  // Ціни в блоці «Що в комплекті» беремо з каталогу, щоб не розходились
  // ---------------------------------------------------------------
  // Інші лінійки: картки товарів, згруповані за категорією
  // ---------------------------------------------------------------
  var PHOTO_BY_KEY = {
    red:'images/photo-red.png', yellow:'images/photo-yellow.png', green:'images/photo-green.png',
    blue:'images/photo-blue.png', grey:'images/photo-grey.jpg', 'diamond-red':'images/photo-diamond-red.jpg'
  };
  var CAT_LABELS = {
    uk:{ warmer:'Wax Warmer', bn:'Royal Eggs NB', diamond:'Black Diamond / Ice Diamond', degreaser:'Дегризери', sets:'Набори' },
    en:{ warmer:'Wax Warmer', bn:'Royal Eggs NB', diamond:'Black Diamond / Ice Diamond', degreaser:'Degreasers', sets:'Sets' }
  };
  var catalogSection = document.getElementById('catalog');
  var catalogGroups = document.getElementById('catalogGroups');
  var extraPick = {};

  function renderCatalog(){
    if(!EXTRA.length){ catalogSection.hidden = true; return; }
    catalogSection.hidden = false;
    var lang = currentLang();
    var cats = [];
    EXTRA.forEach(function(p){ if(cats.indexOf(p.cat) === -1){ cats.push(p.cat); } });
    catalogGroups.innerHTML = cats.map(function(cat){
      var items = EXTRA.filter(function(p){ return p.cat === cat; });
      return '<h3 style="margin:28px 0 14px;font-size:var(--fs-20)">' + escapeHtml((CAT_LABELS[lang][cat]) || cat) + '</h3>' +
        '<div class="p-grid">' + items.map(function(p){
          var vi = extraPick[p.id] || 0;
          var photo = (p.gallery && p.gallery[0] && p.gallery[0].src) || PHOTO_BY_KEY[p.photoKey] || '';
          var temp = (lang === 'en' && p.tempEn) ? p.tempEn : (p.temp || '');
          return '<div class="p-card" data-tone="' + toneOf(p) + '">' +
            '<div class="p-photo">' + (photo ? '<img src="' + photo + '" alt="' + escapeHtml(p.name) + '" loading="lazy" decoding="async">' : '<span class="ph">' + (lang === 'en' ? 'photo coming soon' : 'фото додається') + '</span>') + '</div>' +
            '<div class="p-body">' +
              '<h3>' + escapeHtml(p.name) + '</h3>' +
              (temp ? '<div class="p-temp">' + escapeHtml(temp) + '</div>' : '') +
              (p.variants.length > 1 ? '<div class="p-vars" role="group" aria-label="' + (lang === 'en' ? 'Option' : 'Варіант') + '">' + p.variants.map(function(v, i){
                var label = (lang === 'en' && v.labelEn) ? v.labelEn : v.label;
                return '<button type="button" class="p-var" data-uid="' + p.id + '" data-vi="' + i + '" aria-pressed="' + (i === vi) + '">' + escapeHtml(label) + '</button>';
              }).join('') + '</div>' : '<div class="p-temp">' + escapeHtml((lang === 'en' && p.variants[0].labelEn) ? p.variants[0].labelEn : p.variants[0].label) + '</div>') +
              '<div class="p-foot">' +
                '<span class="p-price" data-xprice-for="' + p.id + '">' + priceMarkup(p.variants[vi]) + '</span>' +
                '<button type="button" class="btn btn-dark p-add" data-uid="' + p.id + '">' + (lang === 'en' ? 'Add to cart' : 'У кошик') + '</button>' +
              '</div>' +
            '</div>' +
          '</div>';
        }).join('') + '</div>';
    }).join('');
  }
  catalogGroups.addEventListener('click', function(e){
    var v = e.target.closest('.p-var');
    if(v){
      var uid = v.getAttribute('data-uid'), vi = Number(v.getAttribute('data-vi'));
      extraPick[uid] = vi;
      v.parentNode.querySelectorAll('.p-var').forEach(function(b){ b.setAttribute('aria-pressed', String(b === v)); });
      catalogGroups.querySelector('[data-xprice-for="' + uid + '"]').innerHTML = priceMarkup(findProductByUid(uid).variants[vi]);
      return;
    }
    var add = e.target.closest('.p-add');
    if(add){ var auid = add.getAttribute('data-uid'); addToCart(auid, extraPick[auid] || 0); }
  });

  function renderSaleBar(){
    var bar = document.querySelector('.sale-bar');
    var ice = document.querySelector('.announce-bar');
    if(!bar){ return; }
    if(!SALE_ON){ bar.hidden = true; if(ice){ ice.hidden = false; } return; }
    var en = currentLang() === 'en';
    var ref = PANELS[0] || CATALOG[0];
    var v0 = ref.variants[0], v1 = ref.variants[1];
    var pct = Math.round((1 - v0.price / v0.oldPrice) * 100);
    var until = new Date(CATALOG.SALE.until).toLocaleDateString(en ? 'en-GB' : 'uk-UA', {day:'numeric', month:'long', timeZone:'Europe/Kyiv'});
    var msg = en
      ? '<b>Black Friday −' + pct + '%</b> on the whole PRO line until ' + until + ' · 500 g for ' + fmtPrice(v0.price, 'UAH') + ' · 1 kg for ' + fmtPrice(v1.price, 'UAH') + ' · pick your wax →'
      : '<b>Black Friday −' + pct + '%</b> на всю лінійку PRO до ' + until + ' · 500 г за ' + fmtPrice(v0.price) + ' · 1 кг за ' + fmtPrice(v1.price) + ' · обрати віск →';
    var one = '<span class="sale-item">' + msg + '</span>';
    bar.querySelector('.sale-track').innerHTML = one + one + one + one + one + one;
    bar.setAttribute('aria-label', msg.replace(/<[^>]+>/g, ''));
    bar.hidden = false;
    if(ice){ ice.hidden = true; }
  }

  // Кнопки «У кошик» у «Що в комплекті»: беруть відкриту суміш і об'єм картки
  function plainPrice(v){ return useEur(v) ? fmtPrice(v.eur, 'EUR') : fmtPrice(v.price); }
  function renderKitBuy(){
    var p = PANELS.filter(function(x){ return toneOf(x) === state.tone; })[0] || PANELS[0];
    if(!p){ return; }
    var en = currentLang() === 'en';
    document.querySelectorAll('[data-kit-buy]').forEach(function(el){
      var vi = Number(el.getAttribute('data-kit-buy'));
      var v = p.variants[vi];
      if(!v){ el.hidden = true; return; }
      el.hidden = false;
      el.innerHTML = '<button type="button" class="btn btn-accent kit-buy-btn" data-uid="' + p.id + '" data-vi="' + vi + '">' + (en ? 'Add to cart' : 'У кошик') + ' · ' + plainPrice(v) + '</button>' +
        '<p class="kit-blend">' + (en ? 'Blend: ' : 'Суміш: ') + '<b>' + p.name + '</b> · <a href="#mosaic">' + (en ? 'change' : 'змінити') + '</a></p>';
    });
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest('.kit-buy-btn');
    if(b){ addToCart(b.getAttribute('data-uid'), Number(b.getAttribute('data-vi'))); }
  });

  function renderKitPrices(){
    var iceEl = document.querySelector('[data-ice-price]');
    var iceP = findProductByUid('diamond-royal-eggs-ice-diamond');
    if(iceEl && iceP){ iceEl.innerHTML = priceMarkup(iceP.variants[0]); }
    var ref = PANELS[0];
    if(!ref){ return; }
    document.querySelectorAll('[data-kit-price]').forEach(function(el){
      var v = ref.variants[Number(el.getAttribute('data-kit-price'))];
      if(v){ el.innerHTML = priceMarkup(v); }
    });
    renderKitBuy();
  }

  // ---------------------------------------------------------------
  // Кошик (localStorage: зручність для одного відвідувача,
  // не спільні дані між користувачами)
  // ---------------------------------------------------------------
  var CART_KEY = 'mwp-cart-v2';
  function loadCart(){
    var saved;
    try { saved = JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch(e){ saved = []; }
    if(!Array.isArray(saved)){ return []; }
    // лишаємо тільки товари, які є в поточному каталозі
    return saved.filter(function(i){ return i && cartVariant(i); }).map(function(i){ return { id:i.id, v:i.v }; });
  }
  function cartVariant(item){
    var product = findProductByUid(item.id);
    return product && product.variants[item.v] ? { product: product, variant: product.variants[item.v] } : null;
  }
  function itemName(item, lang){
    var pv = cartVariant(item);
    var label = (lang === 'en' && pv.variant.labelEn) ? pv.variant.labelEn : pv.variant.label;
    return pv.product.name + ', ' + label;
  }
  // Кошик у євро лише тоді, коли в усіх товарів є ціна в євро
  function cartCurrency(){
    if(CURRENCY !== 'EUR'){ return 'UAH'; }
    return cart.every(function(i){ return hasEur(cartVariant(i).variant); }) ? 'EUR' : 'UAH';
  }
  function itemPrice(item, cur){ var v = cartVariant(item).variant; return (cur || cartCurrency()) === 'EUR' ? v.eur : v.price; }
  function cartTotal(cur){
    cur = cur || cartCurrency();
    var sum = cart.reduce(function(s,i){ return s + itemPrice(i, cur); }, 0);
    var pr = promoState(cur);
    return pr && pr.ok ? sum - pr.discount : sum;
  }

  // Промокод (правила в /promo.js; суму все одно перераховує сервер)
  var PROMO = window.MWP_PROMO;
  var PROMO_KEY = 'mwp-promo';
  var promoCode = '';
  try { promoCode = localStorage.getItem(PROMO_KEY) || ''; } catch(e){}
  (function(){
    var m = location.search.match(/[?&]promo=([A-Za-z0-9]{2,40})/);
    if(m && PROMO){ promoCode = PROMO.normalize(m[1]); try { localStorage.setItem(PROMO_KEY, promoCode); } catch(e){} }
  })();
  // Тест акції до її початку: лише на localhost і preview-адресах Vercel, ?promoNow=2026-12-25T12:00:00%2B02:00
  var promoTestNow = '';
  (function(){
    if(!/^(localhost|127\.0\.0\.1|[a-z0-9-]+\.vercel\.app)$/.test(location.hostname)){ return; }
    var m = location.search.match(/[?&]promoNow=([^&]+)/);
    try {
      if(m){ promoTestNow = decodeURIComponent(m[1]); sessionStorage.setItem('mwp-promo-now', promoTestNow); }
      else { promoTestNow = sessionStorage.getItem('mwp-promo-now') || ''; }
    } catch(e){}
  })();
  function promoState(cur){
    if(!PROMO || !promoCode || !cart.length){ return null; }
    var items = cart.map(function(i){ return { id: i.id, price: itemPrice(i, cur) }; });
    var t = promoTestNow ? Date.parse(promoTestNow) : NaN;
    return PROMO.applyPromo(promoCode, items, cur, isNaN(t) ? undefined : t);
  }
  function setPromo(code){
    promoCode = PROMO ? PROMO.normalize(code) : '';
    try { if(promoCode){ localStorage.setItem(PROMO_KEY, promoCode); } else { localStorage.removeItem(PROMO_KEY); } } catch(e){}
  }
  function promoDays(code, en){
    var p = PROMO.PROMOS[code];
    var o = { day:'numeric', month:'long', timeZone:'Europe/Kyiv' }, loc = en ? 'en-GB' : 'uk-UA';
    var a = new Date(Date.parse(p.from)), b = new Date(Date.parse(p.until) - 1000);
    return { from: a.toLocaleDateString(loc, { day:'numeric', timeZone:'Europe/Kyiv' }), to: b.toLocaleDateString(loc, o) };
  }
  function promoText(pr, cur, en){
    if(pr.ok){ return (en ? 'Code ' : 'Промокод ') + pr.code + ': −' + fmtPrice(pr.discount, cur); }
    switch(pr.error){
      case 'not_started': var d = promoDays(pr.code, en);
        return en ? 'Code ' + pr.code + ' works from ' + d.from + ' to ' + d.to + '.' : 'Промокод ' + pr.code + ' діє з ' + d.from + ' по ' + d.to + '.';
      case 'expired': return en ? 'Code ' + pr.code + ' has expired.' : 'Промокод ' + pr.code + ' вже не діє.';
      case 'currency': return en ? 'This code works for orders in hryvnia only. Switch the currency to ₴.' : 'Промокод діє лише для замовлень у гривнях. Перемкніть валюту на ₴.';
      case 'no_items': return en ? 'This code applies to Diamond: Black, Ice and Pearl.' : 'Промокод діє на Diamond: Black, Ice і Pearl.';
      case 'min_qty': return pr.need === 1
        ? (en ? 'Add one more pack of Diamond and the discount applies.' : 'Додайте ще одну упаковку Diamond, і знижка спрацює.')
        : (en ? 'Add ' + pr.need + ' more packs of Diamond and the discount applies.' : 'Додайте ще ' + pr.need + ' упаковки Diamond, і знижка спрацює.');
      default: return en ? 'We have no such code. Check the spelling.' : 'Такого промокоду немає. Перевірте, як він написаний.';
    }
  }
  function saveCart(cart){
    try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch(e){}
  }
  var cart = loadCart();

  function addToCart(id, v){
    if(!cartVariant({ id:id, v:v })){ return; }
    cart.push({ id:id, v:v });
    saveCart(cart);
    renderCart();
    if(window.mwpTrack){
      var gaCur = cartCurrency();
      window.mwpTrack('add_to_cart', { currency: gaCur === 'EUR' ? 'EUR' : 'UAH', value: itemPrice({ id:id, v:v }, gaCur) || 0, items: [{ item_id: id, item_name: itemName({ id:id, v:v }, 'uk') }] });
    }
    var cb = document.getElementById('cartBtn');
    cb.classList.remove('bump'); void cb.offsetWidth; cb.classList.add('bump');
    openCart();
  }

  function removeFromCart(i){
    cart.splice(i,1);
    saveCart(cart);
    renderCart();
  }

  var cartItemsEl = document.getElementById('cartItems');
  var cartTotalEl = document.getElementById('cartTotal');
  var cartCountEl = document.getElementById('cartCount');

  function renderCart(){
    var lang = currentLang();
    if(cart.length === 0){
      cartItemsEl.innerHTML = '<p class="cart-empty">' +
        (lang === 'en' ? 'Your cart is empty. Add products from the catalogue.' : 'Кошик порожній. Додайте товари з каталогу.') +
        '</p>';
    } else {
      var cur = cartCurrency();
      var prc = promoState(cur);
      cartItemsEl.innerHTML = cart.map(function(item, i){
        var name = itemName(item, lang);
        var pi = prc && prc.ok && prc.items[i].fullPrice ? prc.items[i] : null;
        var priceHtml = pi ? '<s class="cart-old">' + fmtPrice(pi.fullPrice, cur) + '</s> ' + fmtPrice(pi.price, cur) : fmtPrice(itemPrice(item, cur), cur);
        return '<div class="cart-item"><span>' + escapeHtml(name) + '</span>' +
          '<span>' + priceHtml + ' <button class="rm" type="button" data-i="' + i + '" aria-label="' + (lang === 'en' ? 'Remove ' : 'Видалити ') + escapeHtml(name) + '">✕</button></span></div>';
      }).join('');
      cartItemsEl.querySelectorAll('.rm').forEach(function(btn){
        btn.addEventListener('click', function(){ removeFromCart(Number(btn.getAttribute('data-i'))); });
      });
    }
    cartTotalEl.textContent = fmtPrice(cartTotal(), cartCurrency());
    renderPromo();
    var abroad = cartCurrency() === 'EUR';
    document.getElementById('cartShipNote').hidden = !abroad;
    // Sting Wax: передзамовлення, відправка з 28.12.2026; після цієї дати підказка зникає сама
    document.getElementById('cartPreNote').hidden = !(Date.now() < Date.parse('2026-12-28T00:00:00+02:00') && cart.some(function(i){ return /^sting-/.test(i.id); }));
    document.querySelectorAll('.cur-btn').forEach(function(b){
      var on = b.getAttribute('data-cur') === CURRENCY;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    updateCheckoutFields();
    cartCountEl.textContent = cart.length;
    document.getElementById('checkoutBtn').disabled = cart.length === 0;
  }
  var promoForm = document.getElementById('promoForm');
  var promoInput = document.getElementById('promoInput');
  var promoMsg = document.getElementById('promoMsg');
  function renderPromo(){
    if(!promoForm){ return; }
    var en = currentLang() === 'en';
    promoInput.placeholder = en ? 'Promo code' : 'Промокод';
    var pr = promoState(cartCurrency());
    promoForm.hidden = !!(pr && pr.ok);
    if(!pr){ promoMsg.hidden = true; promoMsg.innerHTML = ''; return; }
    promoMsg.className = 'promo-msg' + (pr.ok ? ' is-ok' : ' is-warn');
    promoMsg.innerHTML = '<span>' + escapeHtml(promoText(pr, cartCurrency(), en)) + '</span>' +
      '<button class="promo-rm" type="button" aria-label="' + (en ? 'Remove promo code' : 'Прибрати промокод') + '">✕</button>';
    promoMsg.hidden = false;
    if(!pr.ok && document.activeElement !== promoInput){ promoInput.value = pr.code; }
  }
  if(promoForm){
    promoForm.addEventListener('submit', function(e){
      e.preventDefault();
      var code = PROMO ? PROMO.normalize(promoInput.value) : '';
      if(!code){ promoInput.focus(); return; }
      setPromo(code);
      var pr = promoState(cartCurrency());
      // незнайомий код не запам'ятовуємо, лише показуємо підказку
      if(pr && !pr.ok && pr.error === 'unknown'){ setPromo(''); renderCart(); promoMsg.className = 'promo-msg is-warn'; promoMsg.innerHTML = '<span>' + escapeHtml(promoText(pr, cartCurrency(), currentLang() === 'en')) + '</span>'; promoMsg.hidden = false; return; }
      if(!cart.length){ promoMsg.className = 'promo-msg is-warn'; promoMsg.innerHTML = '<span>' + (currentLang() === 'en' ? 'Add products to the cart first.' : 'Спершу додайте товари в кошик.') + '</span>'; promoMsg.hidden = false; return; }
      renderCart();
      if(window.mwpTrack && pr && pr.ok){ window.mwpTrack('select_promotion', { promotion_id: pr.code, promotion_name: pr.code }); }
    });
    promoMsg.addEventListener('click', function(e){
      if(!e.target.closest('.promo-rm')){ return; }
      setPromo(''); promoInput.value = ''; renderCart(); promoInput.focus();
    });
  }
  function escapeHtml(str){
    return String(str).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; });
  }

  var cartDrawer = document.getElementById('cartDrawer');
  var cartOverlay = document.getElementById('cartOverlay');

  // Блокуємо прокрутку фонової сторінки, поки відкрите будь-яке з двох вікон
  var lockCount = 0;
  function lockBodyScroll(){
    lockCount++;
    document.body.style.overflow = 'hidden';
  }
  function unlockBodyScroll(){
    lockCount = Math.max(0, lockCount - 1);
    if(lockCount === 0){ document.body.style.overflow = ''; }
  }

  var lastFocus = null;
  function openCart(){
    if(!cartDrawer.classList.contains('open')){ lastFocus = document.activeElement; lockBodyScroll(); }
    cartDrawer.classList.add('open'); cartOverlay.classList.add('open');
    document.getElementById('cartClose').focus();
  }
  function closeCart(restore){
    var wasOpen = cartDrawer.classList.contains('open');
    if(wasOpen){ unlockBodyScroll(); }
    cartDrawer.classList.remove('open'); cartOverlay.classList.remove('open');
    if(wasOpen && restore !== false && lastFocus && lastFocus.focus){ lastFocus.focus(); }
  }
  document.getElementById('cartBtn').addEventListener('click', function(){ openCart(); });
  // з інших сторінок (/diamond) кошик відкривається за посиланням /#cart
  if(location.hash === '#cart'){ setTimeout(openCart, 0); }
  document.getElementById('cartClose').addEventListener('click', function(){ closeCart(); });
  cartOverlay.addEventListener('click', function(){ closeCart(); });

  // ---------------------------------------------------------------
  // Форма замовлення
  // ---------------------------------------------------------------
  var checkoutOverlay = document.getElementById('checkoutOverlay');
  var checkoutFormEl = document.getElementById('checkoutForm');
  var checkoutSuccessEl = document.getElementById('checkoutSuccess');

  function resetCheckoutModal(){
    checkoutFormEl.style.display = 'block';
    checkoutSuccessEl.style.display = 'none';
  }
  function closeCheckout(){
    var wasOpen = checkoutOverlay.classList.contains('open');
    if(wasOpen){ unlockBodyScroll(); }
    checkoutOverlay.classList.remove('open');
    if(wasOpen){ document.getElementById('cartBtn').focus(); }
  }
  checkoutOverlay.addEventListener('click', function(e){ if(e.target === checkoutOverlay){ closeCheckout(); } });
  document.addEventListener('keydown', function(e){
    if(e.key !== 'Escape'){ return; }
    if(checkoutOverlay.classList.contains('open')){ closeCheckout(); }
    else if(cartDrawer.classList.contains('open')){ closeCart(); }
  });

  document.getElementById('checkoutBtn').addEventListener('click', function(){
    if(cart.length === 0){
      alert(currentLang() === 'en' ? 'Your cart is empty. Add products before checking out.' : 'Кошик порожній. Додайте товари перед оформленням.');
      return;
    }
    if(window.mwpTrack){ var gc = cartCurrency(); window.mwpTrack('begin_checkout', { currency: gc === 'EUR' ? 'EUR' : 'UAH', value: cartTotal(gc) || 0 }); }
    closeCart(false); // закриваємо кошик, щоб він не перекривав форму замовлення
    resetCheckoutModal();
    checkoutOverlay.classList.add('open');
    lockBodyScroll();
    if(!coCountryTouched){ coCountryEl.value = CURRENCY === 'EUR' ? (guessCountry() || (coCountryEl.value !== 'UA' ? coCountryEl.value : 'PL')) : 'UA'; }
    updateCheckoutFields();
    document.getElementById('co-email').focus();
  });
  document.getElementById('checkoutClose').addEventListener('click', closeCheckout);
  document.getElementById('checkoutSuccessClose').addEventListener('click', closeCheckout);

  // Замовлення йдуть на нашу серверну функцію (api/order.js): вона перевіряє
  // дані, рахує суму за прайсом і пересилає в Make. Адреса вебхука Make
  // зберігається у змінних середовища Vercel, а не тут.
  var ORDER_API_URL = '/api/order';
  function withCaptcha(action, payload){
    return (window.mwpCaptcha ? window.mwpCaptcha(action) : Promise.resolve('')).then(function(t){
      payload.captcha = t;
      return JSON.stringify(payload);
    });
  }
  function postForm(payload){
    return withCaptcha(payload.type === 'dealer' ? 'dealer' : 'order', payload).then(function(body){
      return fetch(ORDER_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: body
      });
    }).then(function(res){
      if(!res.ok){ throw new Error('HTTP ' + res.status); }
      return res;
    });
  }

  // Країни для доставки (назви бере браузер мовою сайту). Без рф і рб.
  var CO_COUNTRIES = ['UA','PL','DE','CZ','SK','HU','RO','MD','LT','LV','EE','AT','IT','FR','ES','PT','NL','BE','LU','DK','SE','FI','NO','IE','GB','CH','BG','HR','SI','GR','CY','MT','IS','US','CA','IL','GE','AU','NZ','JP','KR'];
  var coCountryEl = document.getElementById('co-country');
  var coCountryTouched = false;
  function countryName(code, lang){
    if(code === 'OTHER'){ return lang === 'en' ? 'Other country (write it in the comment)' : 'Інша країна (вкажіть у коментарі)'; }
    try { return new Intl.DisplayNames([lang === 'en' ? 'en' : 'uk'], { type: 'region' }).of(code); } catch(e){ return code; }
  }
  function fillCountries(){
    var lang = currentLang(), cur = coCountryEl.value;
    var rest = CO_COUNTRIES.slice(1).sort(function(a, b){ return countryName(a, lang).localeCompare(countryName(b, lang), lang); });
    coCountryEl.innerHTML = ['UA'].concat(rest, ['OTHER']).map(function(c){
      return '<option value="' + c + '">' + escapeHtml(countryName(c, lang)) + '</option>';
    }).join('');
    coCountryEl.value = cur || 'UA';
  }
  function guessCountry(){
    var g = null;
    try { g = sessionStorage.getItem(GEO_KEY); } catch(e){}
    return g && g !== 'UA' && CO_COUNTRIES.indexOf(g) !== -1 ? g : null;
  }
  function coAbroad(){ return !!coCountryEl && coCountryEl.value !== 'UA'; }
  function coDelivery(){
    var r = document.querySelector('#checkoutForm input[name="delivery"]:checked');
    return r ? r.value : 'branch';
  }
  // Підказки в полях залежать від країни і способу доставки
  function updateCheckoutFields(){
    if(!coCountryEl){ return; }
    if(!coCountryEl.options.length){ fillCountries(); }
    var en = currentLang() === 'en', abroad = coAbroad(), courier = coDelivery() === 'courier';
    // Спосіб доставки обирають і в Україні: відділення або курʼєр на адресу
    var bl = document.getElementById('coBranchLabel');
    bl.setAttribute('data-uk', abroad ? 'Відділення або поштомат Nova Post' : 'Відділення або поштомат Нової пошти');
    bl.setAttribute('data-en', abroad ? 'Nova Post branch or parcel locker' : 'Nova Poshta branch or parcel locker');
    bl.textContent = bl.getAttribute(en ? 'data-en' : 'data-uk');
    document.getElementById('coLatinHint').hidden = !abroad;
    var addr = document.getElementById('co-address'), pc = document.getElementById('co-postcode');
    document.getElementById('co-phone').placeholder = abroad ? (en ? 'WhatsApp number with country code' : 'Номер WhatsApp з кодом країни') : (en ? '+380 67 123 45 67' : '+380 67 123 45 67');
    if(!abroad && !courier){
      addr.placeholder = en ? 'Nova Poshta branch or parcel locker number' : 'Номер відділення або поштомата Нової пошти';
    } else if(courier){
      addr.placeholder = en ? 'Street, house, apartment' : 'Вулиця, будинок, квартира';
    } else {
      addr.placeholder = en ? 'Nova Post branch or parcel locker (number or address)' : 'Відділення або поштомат Nova Post (номер або адреса)';
    }
    addr.setAttribute('autocomplete', courier ? 'street-address' : 'off');
    pc.parentNode.hidden = !abroad;
    // Приклади імені: за кордоном латиницею, як у паспорті
    document.getElementById('co-first').placeholder = (abroad || en) ? 'Olena' : 'Олена';
    document.getElementById('co-last').placeholder = (abroad || en) ? 'Koval' : 'Коваль';
    document.getElementById('co-city').placeholder = abroad ? 'Warsaw' : (en ? 'Kyiv' : 'Київ');
  }
  coCountryEl.addEventListener('change', function(){
    coCountryTouched = true;
    updateCheckoutFields();
    // валюта кошика йде за країною доставки
    var want = coAbroad() ? 'EUR' : 'UAH';
    if(want !== CURRENCY && window.setCurrencyFromCheckout){ window.setCurrencyFromCheckout(want); }
  });
  document.querySelectorAll('#checkoutForm input[name="delivery"]').forEach(function(r){ r.addEventListener('change', updateCheckoutFields); });

  /* Підказки Нової пошти (лише Україна): спершу місто зі списку, потім відділення
     або поштомат цього міста. Якщо довідник не відповідає, поля працюють як звичайні. */
  (function(){
    var cityEl = document.getElementById('co-city'), addrEl = document.getElementById('co-address');
    var cityList = document.getElementById('coCityList'), addrList = document.getElementById('coAddrList');
    var cityRef = '', cache = {};
    function on(){ return !coAbroad(); }
    function onBranch(){ return on() && coDelivery() !== 'courier'; }
    function t(uk, en){ return currentLang() === 'en' ? en : uk; }

    function combo(input, list, load, pick){
      var items = [], active = -1, timer = null, ctrl = null, seq = 0;
      input.setAttribute('role', 'combobox');
      input.setAttribute('aria-autocomplete', 'list');
      input.setAttribute('aria-controls', list.id);
      input.setAttribute('aria-expanded', 'false');
      function close(){
        list.hidden = true; list.innerHTML = ''; items = []; active = -1;
        input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant');
      }
      function note(text){
        list.innerHTML = ''; items = []; active = -1;
        var li = document.createElement('li'); li.className = 'np-note'; li.textContent = text;
        list.appendChild(li); list.hidden = false; input.setAttribute('aria-expanded', 'true');
      }
      function render(arr){
        list.innerHTML = ''; items = arr; active = -1;
        if(!arr.length){ return note(t('Нічого не знайдено. Можна вписати вручну.', 'Nothing found. You can type it in.')); }
        arr.forEach(function(it, i){
          var li = document.createElement('li');
          li.id = list.id + '-' + i; li.setAttribute('role', 'option'); li.setAttribute('aria-selected', 'false');
          li.textContent = it.label || it.name;
          li.addEventListener('mousedown', function(e){ e.preventDefault(); choose(i); });
          list.appendChild(li);
        });
        list.hidden = false; input.setAttribute('aria-expanded', 'true');
      }
      function mark(i){
        var lis = list.querySelectorAll('[role="option"]');
        if(!lis.length){ return; }
        active = (i + lis.length) % lis.length;
        lis.forEach(function(li, k){ li.setAttribute('aria-selected', k === active ? 'true' : 'false'); });
        lis[active].scrollIntoView({ block: 'nearest' });
        input.setAttribute('aria-activedescendant', lis[active].id);
      }
      function choose(i){ var it = items[i]; close(); if(it){ pick(it); } }
      function run(){
        var req = load(input.value.trim());
        if(!req){ return close(); }
        if(req.note){ return note(req.note); }
        if(cache[req.url]){ return render(cache[req.url]); }
        if(ctrl){ ctrl.abort(); }
        ctrl = window.AbortController ? new AbortController() : null;
        var my = ++seq;
        fetch(req.url, { signal: ctrl ? ctrl.signal : undefined })
          .then(function(r){ return r.ok ? r.json() : null; })
          .then(function(d){
            if(my !== seq || document.activeElement !== input){ return; }
            if(!d || !d.ok){ return close(); }
            cache[req.url] = d.items; render(d.items);
          })
          .catch(function(){ if(my === seq){ close(); } });
      }
      input.addEventListener('input', function(){ clearTimeout(timer); timer = setTimeout(run, 220); });
      input.addEventListener('focus', function(){ clearTimeout(timer); timer = setTimeout(run, 0); });
      input.addEventListener('blur', function(){ clearTimeout(timer); setTimeout(close, 120); });
      input.addEventListener('keydown', function(e){
        if(list.hidden){ return; }
        if(e.key === 'ArrowDown'){ e.preventDefault(); mark(active + 1); }
        else if(e.key === 'ArrowUp'){ e.preventDefault(); mark(active - 1); }
        else if(e.key === 'Enter' && active >= 0){ e.preventDefault(); choose(active); }
        else if(e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); close(); }
      });
      return { close: close };
    }

    var cityBox = combo(cityEl, cityList, function(q){
      if(!on() || q.length < 2){ return null; }
      return { url: '/api/np?type=city&q=' + encodeURIComponent(q) };
    }, function(it){
      cityEl.value = (it.label || it.name).slice(0, 80);
      if(cityRef !== it.ref && addrEl.dataset.np){ addrEl.value = ''; delete addrEl.dataset.np; }
      cityRef = it.ref;
      if(onBranch()){ addrEl.focus(); }
    });
    var addrBox = combo(addrEl, addrList, function(q){
      if(!onBranch()){ return null; }
      if(!cityRef){ return { note: t('Спершу оберіть місто зі списку, тоді тут зʼявляться його відділення.', 'Choose the city from the list first, then its branches appear here.') }; }
      return { url: '/api/np?type=wh&city=' + cityRef + '&q=' + encodeURIComponent(q.replace(/^(?:відділення|поштомат|№|#)\s*№?\s*(?=\d)/i, '')) };
    }, function(it){
      addrEl.value = it.name.slice(0, 160);
      addrEl.dataset.np = '1';
    });
    // Місто вписали вручну: прив'язка до довідника більше не діє
    cityEl.addEventListener('input', function(){ cityRef = ''; });
    addrEl.addEventListener('input', function(){ delete addrEl.dataset.np; });
    coCountryEl.addEventListener('change', function(){ cityBox.close(); addrBox.close(); });
  })();

  // Помилка текстом під полем (і aria-invalid для екранних читалок)
  function fieldError(el, msg){
    if(!el){ return; }
    var id = 'err-' + el.id, p = document.getElementById(id);
    if(!p){
      p = document.createElement('p');
      p.className = 'field-err'; p.id = id;
      el.insertAdjacentElement('afterend', p);
    }
    p.textContent = msg;
    el.setAttribute('aria-invalid', 'true');
    el.setAttribute('aria-describedby', id);
  }
  function clearFieldError(el){
    var p = document.getElementById('err-' + el.id);
    if(p){ p.remove(); }
    el.removeAttribute('aria-invalid');
    el.removeAttribute('aria-describedby');
  }
  ['checkoutForm', 'dealerForm'].forEach(function(fid){
    var form = document.getElementById(fid);
    if(form){ form.addEventListener('input', function(e){ if(e.target.id){ clearFieldError(e.target); } }); }
  });
  function coFail(msg, el){
    var box = document.getElementById('coError');
    box.textContent = msg;
    box.hidden = false;
    if(el){ fieldError(el, msg); el.focus(); }
    return false;
  }
  function coValidate(f){
    var en = currentLang() === 'en', abroad = coAbroad();
    document.getElementById('coError').hidden = true;
    f.querySelectorAll('[aria-invalid]').forEach(clearFieldError);
    var req = [f.email, f.phone, f.firstName, f.lastName, f.address, f.city];
    if(abroad){ req.push(f.postcode); }
    for(var i = 0; i < req.length; i++){
      if(!req[i].value.trim()){ return coFail(en ? 'Please fill in this field.' : 'Заповніть це поле.', req[i]); }
    }
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.value.trim())){ return coFail(en ? 'Please check your email.' : 'Перевірте email.', f.email); }
    var digits = f.phone.value.replace(/\D/g, '');
    if(!/^[+\d\s()\-.]+$/.test(f.phone.value.trim()) || digits.length < 9 || digits.length > 15){
      return coFail(en ? 'Please check your phone number.' : 'Перевірте номер телефону.', f.phone);
    }
    if(abroad){
      var lat = [f.firstName, f.lastName, f.address, f.city];
      for(var k = 0; k < lat.length; k++){
        if(/[Ѐ-ӿ]/.test(lat[k].value)){ return coFail(en ? 'Please use Latin letters for international shipping.' : 'Для міжнародної накладної заповніть латиницею.', lat[k]); }
      }
    }
    if(!f.consent.checked){
      f.consent.setAttribute('aria-invalid', 'true');
      coFail(en ? 'Please tick your consent to the processing of personal data.' : 'Позначте, будь ласка, згоду на обробку персональних даних.');
      f.consent.focus();
      return false;
    }
    f.consent.removeAttribute('aria-invalid');
    return true;
  }

  // Дані форми для /api/order і /api/pay (сума рахується на сервері)
  function coPayload(f){
    var abroad = coAbroad();
    var countryCode = coCountryEl.value;
    var name = (f.firstName.value.trim() + ' ' + f.lastName.value.trim()).trim();
    var phone = f.phone.value, email = f.email.value.trim(), comment = f.comment.value;
    var delivery = abroad ? coDelivery() : (coDelivery() === 'courier' ? 'courier' : 'np');
    var deliveryUk = delivery === 'courier' ? 'курʼєр' : (abroad ? 'відділення Nova Post' : 'Нова пошта');
    var city = [countryName(countryCode, 'uk'), (abroad ? f.postcode.value.trim() + ' ' : '') + f.city.value.trim(), f.address.value.trim() + ' (' + deliveryUk + ')'].join(', ');
    var cur = cartCurrency();
    return {
      type: 'order',
      name: name,
      firstName: f.firstName.value,
      lastName: f.lastName.value,
      countryCode: countryCode,
      country: countryName(countryCode, 'uk'),
      delivery: delivery,
      address: f.address.value,
      town: f.city.value,
      postcode: abroad ? f.postcode.value : '',
      phone: phone,
      email: email,
      city: city,
      comment: comment || '',
      items: cart.map(function(i){ return { id: i.id, v: i.v }; }),
      currency: cur,
      promo: promoCode,
      promoTestNow: promoTestNow || undefined,
      optEmail: false,
      optPhone: false,
      website: f.website ? f.website.value : ''
    };
  }

  document.getElementById('checkoutForm').addEventListener('submit', function(e){
    e.preventDefault();
    var f = e.target;
    if(!coValidate(f)){ return; }
    var abroad = coAbroad();
    var countryCode = coCountryEl.value;
    var name = (f.firstName.value.trim() + ' ' + f.lastName.value.trim()).trim();
    var phone = f.phone.value, email = f.email.value.trim(), comment = f.comment.value;
    var delivery = abroad ? coDelivery() : (coDelivery() === 'courier' ? 'courier' : 'np');
    var deliveryUk = delivery === 'courier' ? 'курʼєр' : (abroad ? 'відділення Nova Post' : 'Нова пошта');
    var city = [countryName(countryCode, 'uk'), (abroad ? f.postcode.value.trim() + ' ' : '') + f.city.value.trim(), f.address.value.trim() + ' (' + deliveryUk + ')'].join(', ');

    var cur = cartCurrency();
    var unit = cur === 'EUR' ? ' €' : ' грн';
    var total = cartTotal(cur);
    var prOrder = promoState(cur);
    var orderLines = cart.map(function(i, k){ return '- ' + itemName(i, 'uk') + ': ' + (prOrder && prOrder.ok ? prOrder.items[k].price : itemPrice(i, cur)) + unit; });
    if(prOrder && prOrder.ok){ orderLines.push('Промокод ' + prOrder.code + ': −' + prOrder.discount + unit); }

    var submitBtn = f.querySelector('button[type="submit"]');
    var submitLabel = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = currentLang() === 'en' ? 'Sending…' : 'Надсилаємо…';

    var payload = coPayload(f);

    function finishOrder(){
      cart = [];
      setPromo('');
      saveCart(cart);
      renderCart();
      closeCart();
      f.reset();
      coCountryEl.value = countryCode;
      updateCheckoutFields();
      f.style.display = 'none';
      document.getElementById('checkoutSuccess').style.display = 'block';
      submitBtn.disabled = false;
      submitBtn.textContent = submitLabel;
      document.getElementById('checkoutSuccessClose').focus();
    }

    var gaOrder = { currency: cur === 'EUR' ? 'EUR' : 'UAH', value: total || 0, payment_type: 'manager', transaction_id: 'site-' + Date.now() };
    postForm(payload)
      .then(function(){ if(window.mwpTrack){ window.mwpTrack('purchase', gaOrder); } finishOrder(); })
      .catch(function(){
        // Якщо вебхук недоступний: не втрачаємо замовлення, підстраховуємось через mailto.
        var itemsText = orderLines.join('\n');
        var subject = 'Нове замовлення MAX WAX PRO: ' + name;
        var body =
          'Замовлення з сайту MAX WAX PRO\n\n' +
          'Клієнт: ' + name + '\n' +
          'Телефон: ' + phone + '\n' +
          'Email: ' + (email || '-') + '\n' +
          'Доставка: ' + city + '\n\n' +
          'Товари:\n' + itemsText + '\n\n' +
          'Разом: ' + total + unit + (cur === 'EUR' ? ' (без доставки)' : '') + '\n\n' +
          'Коментар: ' + (comment || '-');
        window.location.href = 'mailto:maxwaxpro2@gmail.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
        finishOrder();
      });
  });

  // Доставка й сума до оплати (api/quote.js). Немає тарифу для адреси або ваги
  // товару: блок онлайн-оплати ховаємо, лишається звичайне замовлення.
  var coQuoteTimer = null, coQuoteSeq = 0, coLastQuote = null;
  function coMoney(n, cur){
    var en = currentLang() === 'en';
    if(cur === 'EUR'){ return en ? '€' + n : n + ' €'; }
    return n.toLocaleString('uk-UA') + ' ' + (en ? 'UAH' : 'грн');
  }
  function coRenderQuote(){
    var box = document.getElementById('coPayBox');
    var q = coLastQuote;
    // Є онлайн-оплата: головна кнопка «Оплатити», замовлення без оплати другорядне
    var sb = document.getElementById('coSubmitBtn');
    sb.classList.toggle('btn-accent', !q);
    sb.classList.toggle('btn-outline-dark', !!q);
    sb.setAttribute('data-uk', q ? 'Замовити без онлайн-оплати' : 'Підтвердити замовлення →');
    sb.setAttribute('data-en', q ? 'Order without paying online' : 'Confirm order →');
    if(!sb.disabled){ sb.textContent = sb.getAttribute(currentLang() === 'en' ? 'data-en' : 'data-uk'); }
    if(!q){ box.hidden = true; return; }
    var en = currentLang() === 'en';
    document.getElementById('coQuote').textContent = q.recipientPays
      ? (en ? 'To pay: ' + coMoney(q.total, q.currency) + '. Nova Poshta delivery is paid by the recipient on collection, at the carrier\'s rates.'
            : 'До оплати: ' + coMoney(q.total, q.currency) + '. Доставку Новою поштою сплачує отримувач при отриманні за тарифами перевізника.')
      : en
      ? 'Nova Post delivery: ' + coMoney(q.shipping, q.currency) + '. Total to pay: ' + coMoney(q.total, q.currency) + '.'
      : 'Доставка Новою поштою: ' + coMoney(q.shipping, q.currency) + '. Разом до оплати: ' + coMoney(q.total, q.currency) + '.';
    document.getElementById('coPayBtn').textContent = en ? 'Pay ' + coMoney(q.total, q.currency) + ' by card' : 'Оплатити ' + coMoney(q.total, q.currency) + ' карткою';
    // Коробка до 2 кг коштує однаково: підказуємо, що ще влазить без доплати
    var room = document.getElementById('coRoom'), g = q.roomG || 0;
    if(g >= 500){
      var add = g >= 1000 ? (en ? 'another 1 kg bag' : 'ще пакет 1 кг') : (en ? 'another 500 g bag' : 'ще пакет 500 г');
      room.textContent = en
        ? 'Delivery costs the same up to 2 kg, so ' + add + ' ships at no extra delivery cost.'
        : 'Доставка до 2 кг коштує однаково, тож ' + add + ' поїде без доплати за доставку.';
      room.hidden = false;
    } else { room.hidden = true; }
    var duty = document.getElementById('coDuty'), code = coCountryEl.value;
    if(code === 'UA'){ duty.hidden = true; }
    else {
      duty.hidden = false;
      if(q.eu){
        duty.textContent = en
          ? 'Import taxes are not included and are paid by the recipient on delivery: your country\'s VAT, the EU customs duty of €3 and the EU handling fee of €2 per type of product, plus the carrier\'s customs clearance fee.'
          : 'Податки країни отримувача в суму не входять, їх сплачує отримувач при отриманні: ПДВ вашої країни, мито ЄС 3 € і збір ЄС 2 € за кожен вид товару, а також митне оформлення перевізника.';
      } else if(code === 'MD'){
        duty.textContent = en
          ? 'Import taxes are not included and are paid by the recipient on delivery: 20% VAT in Moldova, plus the carrier\'s customs clearance fee.'
          : 'Податки країни отримувача в суму не входять, їх сплачує отримувач при отриманні: ПДВ 20% у Молдові, а також митне оформлення перевізника.';
      } else {
        duty.textContent = en
          ? 'Import duties and taxes of your country are not included and are paid by the recipient on delivery.'
          : 'Мита й податки країни отримувача в суму не входять, їх сплачує отримувач при отриманні.';
      }
    }
    box.hidden = false;
  }
  function coFetchQuote(){
    var seq = ++coQuoteSeq;
    var f = document.getElementById('checkoutForm');
    if(!cart.length){ coLastQuote = null; return coRenderQuote(); }
    fetch('/api/quote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(coPayload(f))
    }).then(function(r){ return r.ok ? r.json() : null; })
      .then(function(d){
        if(seq !== coQuoteSeq){ return; }
        coLastQuote = d && d.ok ? d : null;
        coRenderQuote();
      })
      .catch(function(){ if(seq === coQuoteSeq){ coLastQuote = null; coRenderQuote(); } });
  }
  function coScheduleQuote(){
    clearTimeout(coQuoteTimer);
    coQuoteTimer = setTimeout(coFetchQuote, 200);
  }
  document.querySelectorAll('#checkoutForm input[name="delivery"]').forEach(function(r){ r.addEventListener('change', coScheduleQuote); });
  coCountryEl.addEventListener('change', coScheduleQuote);
  document.getElementById('checkoutBtn').addEventListener('click', coScheduleQuote);
  if(window.MutationObserver){
    new MutationObserver(function(){ if(coLastQuote){ coRenderQuote(); } }).observe(document.documentElement, { attributes:true, attributeFilter:['data-lang'] });
  }

  // Онлайн-оплата monobank (api/pay.js): сервер сам рахує товари й доставку,
  // створює рахунок і повертає адресу захищеної сторінки оплати банку.
  var coPayBtn = document.getElementById('coPayBtn');
  coPayBtn.addEventListener('click', function(){
    var f = document.getElementById('checkoutForm');
    if(!coValidate(f)){ return; }
    var en = currentLang() === 'en';
    var label = coPayBtn.textContent;
    coPayBtn.disabled = true;
    coPayBtn.textContent = en ? 'Opening payment…' : 'Відкриваємо оплату…';
    function again(msg){
      coPayBtn.disabled = false;
      coPayBtn.textContent = label;
      coFail(msg);
    }
    withCaptcha('pay', coPayload(f)).then(function(body){
      return fetch('/api/pay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: body
      });
    }).then(function(res){
      return res.json().catch(function(){ return {}; }).then(function(d){ return { status: res.status, d: d }; });
    }).then(function(r){
      if(r.d && r.d.ok && /^https:\/\/(pay\.mbnk\.biz|([a-z0-9-]+\.)*monobank\.ua)\//.test(r.d.pageUrl)){
        var pc = cartCurrency();
        try{ sessionStorage.setItem('mwp-pay', JSON.stringify({ invoiceId: r.d.invoiceId, reference: r.d.reference, value: cartTotal(pc) || 0, currency: pc === 'EUR' ? 'EUR' : 'UAH' })); }catch(e){}
        window.location.href = r.d.pageUrl;
        return;
      }
      if(r.status === 409 || r.status === 503){
        coLastQuote = null; coRenderQuote();
        return again(en
          ? 'Online payment is not available for this address yet. Press "Confirm order" and a manager will calculate delivery and send an invoice.'
          : 'Для цієї адреси онлайн-оплата поки недоступна. Натисніть «Підтвердити замовлення», і менеджер розрахує доставку та надішле рахунок.');
      }
      if(r.status === 400){ return again(en ? 'Please check the order details.' : 'Перевірте, будь ласка, дані замовлення.'); }
      var code = r.d && typeof r.d.code === 'string' ? ' (' + r.d.code.replace(/[^A-Za-z0-9_.-]/g, '').slice(0, 80) + ')' : '';
      again((en ? 'Payment did not open. Please try again or press "Confirm order".' : 'Оплата не відкрилася. Спробуйте ще раз або натисніть «Підтвердити замовлення».') + code);
    }).catch(function(){
      again(en ? 'No connection. Please try again.' : 'Немає звʼязку. Спробуйте ще раз.');
    });
  });

  // ---------------------------------------------------------------
  // Заявка дилера
  // ---------------------------------------------------------------
  function dealerValidate(f){
    var en = currentLang() === 'en', first = null;
    f.querySelectorAll('[aria-invalid]').forEach(clearFieldError);
    [f.companyName, f.country, f.contactName, f.email, f.phone].forEach(function(el){
      var v = el.value.trim(), msg = '';
      if(!v){ msg = en ? 'Please fill in this field.' : 'Заповніть це поле.'; }
      else if(el.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)){ msg = en ? 'Please check your email.' : 'Перевірте email.'; }
      else if(el.type === 'tel' && (v.replace(/\D/g, '').length < 9 || !/^[+\d\s()\-.]+$/.test(v))){ msg = en ? 'Please check your phone number.' : 'Перевірте номер телефону.'; }
      if(msg){ fieldError(el, msg); if(!first){ first = el; } }
    });
    if(first){ first.focus(); return false; }
    return true;
  }
  document.getElementById('dealerForm').addEventListener('submit', function(e){
    e.preventDefault();
    var f = e.target;
    if(!dealerValidate(f)){ return; }
    var companyName = f.companyName.value, country = f.country.value, contactName = f.contactName.value, email = f.email.value, phone = f.phone.value;

    var submitBtn = f.querySelector('button[type="submit"]');
    var originalBtnText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = currentLang() === 'en' ? 'Sending…' : 'Надсилаємо…';

    var payload = {
      type: 'dealer',
      companyName: companyName,
      country: country,
      contactName: contactName,
      email: email,
      phone: phone,
      website: f.website ? f.website.value : ''
    };

    function finishDealerForm(){
      if(window.mwpTrack){ window.mwpTrack('generate_lead', { lead_source: 'dealer_form' }); }
      f.reset();
      f.style.display = 'none';
      var successMsg = document.createElement('p');
      successMsg.className = 'dealer-form-success';
      successMsg.setAttribute('data-uk', 'Дякуємо! Заявку надіслано, ми зв\'яжемось найближчим часом.');
      successMsg.setAttribute('data-en', 'Thank you! Application sent. We will contact you soon.');
      successMsg.textContent = (document.documentElement.getAttribute('data-lang') === 'en')
        ? 'Thank you! Application sent. We will contact you soon.'
        : 'Дякуємо! Заявку надіслано, ми зв\'яжемось найближчим часом.';
      f.parentNode.appendChild(successMsg);
    }

    postForm(payload)
      .then(finishDealerForm)
      .catch(function(){
        var subject = 'Заявка дилера MAX WAX PRO: ' + companyName;
        var body =
          'Компанія: ' + companyName + '\n' +
          'Країна: ' + country + '\n' +
          'Контактна особа: ' + contactName + '\n' +
          'Email: ' + email + '\n' +
          'Телефон: ' + phone;
        window.location.href = 'mailto:maxwaxpro2@gmail.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
        submitBtn.disabled = false;
        submitBtn.textContent = originalBtnText;
      });
  });

  // ---------------------------------------------------------------
  // Відгуки: карусель (стрілки гортають на ширину картки)
  // ---------------------------------------------------------------
  (function(){
    var track = document.getElementById('rvTrack');
    var prev = document.getElementById('rvPrev'), next = document.getElementById('rvNext');
    if(!track || !prev || !next){ return; }
    function step(){
      var card = track.querySelector('.rv');
      var gap = parseFloat(getComputedStyle(track).columnGap) || 16;
      return card ? card.getBoundingClientRect().width + gap : track.clientWidth;
    }
    function sync(){
      var max = track.scrollWidth - track.clientWidth - 2;
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft >= max;
      document.querySelector('.rv-nav').hidden = max <= 0;
    }
    prev.addEventListener('click', function(){ track.scrollBy({ left: -step() }); });
    next.addEventListener('click', function(){ track.scrollBy({ left: step() }); });
    track.addEventListener('scroll', sync, { passive:true });
    window.addEventListener('resize', sync);
    track.addEventListener('keydown', function(e){
      if(e.key === 'ArrowRight'){ e.preventDefault(); track.scrollBy({ left: step() }); }
      if(e.key === 'ArrowLeft'){ e.preventDefault(); track.scrollBy({ left: -step() }); }
    });
    sync();
  })();

  // ---------------------------------------------------------------
  // Відгуки: форма «Залишити відгук» → /api/review → Make
  // ---------------------------------------------------------------
  (function(){
    var openBtn = document.getElementById('rvOpen');
    var form = document.getElementById('reviewForm');
    var errEl = document.getElementById('rvError');
    var thanks = document.getElementById('rvThanks');
    if(!openBtn || !form){ return; }
    openBtn.addEventListener('click', function(){
      var show = form.hidden;
      form.hidden = !show;
      openBtn.setAttribute('aria-expanded', String(show));
      if(show){ var first = form.querySelector('input[name="rating"]'); if(first){ first.focus({ preventScroll:true }); } form.scrollIntoView({ block:'nearest', behavior:'smooth' }); }
    });
    var MSG = {
      bad_rating: ['Поставте оцінку від 1 до 5 зірок.', 'Please choose a rating from 1 to 5 stars.'],
      text_too_short: ['Напишіть, будь ласка, хоча б кілька речень (від 20 символів).', 'Please write at least a couple of sentences (20+ characters).'],
      missing_fields: ['Заповніть ім\'я і оберіть суміш.', 'Please fill in your name and choose a wax.'],
      no_consent: ['Потрібна згода на публікацію.', 'Consent to publish is required.'],
      captcha: ['Не вдалося перевірити, що ви не робот. Оновіть сторінку й спробуйте ще раз або напишіть нам у Telegram.', 'We could not confirm you are not a robot. Reload the page and try again, or message us on Telegram.'],
      too_many_requests: ['Забагато спроб. Спробуйте за кілька хвилин.', 'Too many attempts. Please try again in a few minutes.'],
      other: ['Не вдалося надіслати. Спробуйте ще раз або напишіть нам у Telegram.', 'Could not send. Please try again or message us on Telegram.']
    };
    function showError(code){
      var m = MSG[code] || MSG.other;
      errEl.textContent = currentLang() === 'en' ? m[1] : m[0];
      errEl.hidden = false;
    }
    form.addEventListener('submit', function(e){
      e.preventDefault();
      errEl.hidden = true;
      var rating = form.querySelector('input[name="rating"]:checked');
      if(!rating){ showError('bad_rating'); return; }
      var btn = form.querySelector('button[type="submit"]');
      var label = btn.textContent;
      btn.disabled = true;
      btn.textContent = currentLang() === 'en' ? 'Sending…' : 'Надсилаємо…';
      withCaptcha('review', {
          rating: Number(rating.value),
          name: form.name.value,
          city: form.city.value,
          product: form.product.value,
          text: form.text.value,
          contact: form.contact.value,
          consent: form.consent.checked,
          website: form.website ? form.website.value : ''
      }).then(function(body){
        return fetch('/api/review', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: body
        });
      }).then(function(res){
        return res.json().catch(function(){ return {}; }).then(function(data){
          if(!res.ok || !data.ok){ throw new Error(data.error || 'other'); }
        });
      }).then(function(){
        if(window.mwpTrack){ window.mwpTrack('review_submit'); }
        form.reset();
        form.hidden = true;
        openBtn.hidden = true;
        thanks.hidden = false;
        thanks.textContent = thanks.getAttribute(currentLang() === 'en' ? 'data-en' : 'data-uk');
      }).catch(function(err){
        showError(err && err.message);
      }).then(function(){
        btn.disabled = false;
        btn.textContent = label;
      });
    });
  })();

  // ---------------------------------------------------------------
  // «У кошик» на блоці Ice Diamond (товар з каталогу за id)
  // ---------------------------------------------------------------
  document.querySelectorAll('.add-to-cart-btn[data-id]').forEach(function(btn){
    btn.addEventListener('click', function(){
      addToCart(btn.getAttribute('data-id'), Number(btn.getAttribute('data-v')));
    });
  });

  // ---------------------------------------------------------------
  // Мобільне меню
  // ---------------------------------------------------------------
  var menuToggle = document.getElementById('menuToggle');
  var mobilePanel = document.getElementById('mobilePanel');
  if(menuToggle && mobilePanel){
    menuToggle.addEventListener('click', function(){
      var isOpen = mobilePanel.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });
    mobilePanel.querySelectorAll('a').forEach(function(a){
      a.addEventListener('click', function(){
        mobilePanel.classList.remove('open');
        menuToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // ---------------------------------------------------------------
  // Мовний перемикач (UA/EN): data-uk/data-en, data-uk-html/data-en-html,
  // data-uk-ph/data-en-ph, data-uk-alt/data-en-alt + перерендер динамічних частин.
  // ---------------------------------------------------------------
  var LANG_KEY = 'mwp-lang-v1';

  function applyLang(lang){
    var root = document.documentElement;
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
    document.querySelectorAll('[data-en-aria]').forEach(function(el){
      el.setAttribute('aria-label', el.getAttribute(lang === 'en' ? 'data-en-aria' : 'data-uk-aria'));
    });
    var phAttr = lang === 'en' ? 'data-en-ph' : 'data-uk-ph';
    document.querySelectorAll('[data-en-ph]').forEach(function(el){
      var val = el.getAttribute(phAttr);
      if(val !== null){ el.setAttribute('placeholder', val); }
    });

    document.querySelectorAll('.lang-btn').forEach(function(b){
      b.classList.toggle('active', b.getAttribute('data-lang') === lang);
    });

    var noteEl = document.getElementById('checkoutNote');
    if(noteEl && cartCurrency() === 'EUR'){
      noteEl.innerHTML = lang === 'en'
        ? 'EU, Moldova, Norway, Switzerland, Iceland: delivery is calculated here and you pay by card online. Other countries: a manager will message you on WhatsApp, check your shipping details and send an invoice. We ship after 100% prepayment. <a href="/shipping">International shipping terms</a>.'
        : 'ЄС, Молдова, Норвегія, Швейцарія, Ісландія: доставку порахуємо тут, оплата карткою онлайн. Інші країни: менеджер напише вам у WhatsApp, перевірить дані для накладної й виставить рахунок. Відправляємо після 100% передоплати. <a href="/shipping">Умови міжнародної доставки</a>.';
    } else if(noteEl){
      noteEl.innerHTML = lang === 'en'
        ? 'Your order goes straight to us from the site. Nothing else to send.'
        : 'Замовлення надійде нам напряму із сайту, нічого додатково відправляти не потрібно.';
    }

    try{ localStorage.setItem(LANG_KEY, lang); }catch(e){}

    renderMosaic();
    renderWeather(false);
    renderCatalog();
    renderKitPrices();
    renderSaleBar();
    if(coCountryEl){ fillCountries(); }
    renderCart();
  }

  document.querySelectorAll('.lang-btn').forEach(function(b){
    b.addEventListener('click', function(){ applyLang(b.getAttribute('data-lang')); });
  });

  var savedLang;
  try{ savedLang = localStorage.getItem(LANG_KEY); }catch(e){}
  applyLang(savedLang === 'en' ? 'en' : 'uk');

  function setCurrency(cur){
    cur = cur === 'EUR' ? 'EUR' : 'UAH';
    if(cur === CURRENCY){ return; }
    CURRENCY = cur;
    applyLang(currentLang());
  }
  // ---------------------------------------------------------------
  // Умови та політики: вміст береться з наших сторінок, щоб не дублювати текст
  // ---------------------------------------------------------------
  var policiesOverlay = document.getElementById('policiesOverlay');
  var policiesBody = document.getElementById('policiesBody');
  var policiesSelect = document.getElementById('policiesSelect');
  var policiesCache = {};
  function loadPolicy(key){
    var en = currentLang() === 'en';
    policiesBody.innerHTML = '<p>' + (en ? 'Loading…' : 'Завантажуємо…') + '</p>';
    var req = policiesCache[key] || (policiesCache[key] = fetch('/' + key).then(function(r){ if(!r.ok){ throw new Error(r.status); } return r.text(); }));
    req.then(function(html){
      var doc = new DOMParser().parseFromString(html, 'text/html');
      var part;
      if(key === 'shipping' || key === 'delivery'){ part = doc.querySelector(en ? '.legal.only-en' : '.legal.only-uk'); }
      else { part = doc.querySelector('.legal'); }
      if(!part){ throw new Error('empty'); }
      // мова для блоків із data-uk / data-en
      part.querySelectorAll('[data-en-html]').forEach(function(el){ el.innerHTML = el.getAttribute(en ? 'data-en-html' : 'data-uk-html'); });
      part.querySelectorAll('[data-en]').forEach(function(el){ el.textContent = el.getAttribute(en ? 'data-en' : 'data-uk'); });
      var note = ((key === 'privacy' || key === 'offer') && en) ? '<p><em>This document is available in Ukrainian.</em></p>' : '';
      policiesBody.innerHTML = note + part.innerHTML + '<p><a href="/' + key + '" target="_blank" rel="noopener">' + (en ? 'Open as a page' : 'Відкрити окремою сторінкою') + '</a></p>';
      policiesBody.scrollTop = 0;
    }).catch(function(){
      delete policiesCache[key];
      policiesBody.innerHTML = '<p><a href="/' + key + '" target="_blank" rel="noopener">' + (en ? 'Open the page' : 'Відкрити сторінку') + '</a></p>';
    });
  }
  function openPolicies(key){
    policiesSelect.value = key || 'shipping';
    policiesOverlay.classList.add('open');
    loadPolicy(policiesSelect.value);
    policiesSelect.focus();
  }
  function closePolicies(){
    policiesOverlay.classList.remove('open');
    document.getElementById('policiesBtn').focus();
  }
  document.getElementById('policiesBtn').addEventListener('click', function(){
    var c = document.getElementById('co-country');
    openPolicies(c && c.value && c.value !== 'UA' ? 'shipping' : 'delivery');
  });
  document.getElementById('policiesClose').addEventListener('click', closePolicies);
  policiesSelect.addEventListener('change', function(){ loadPolicy(policiesSelect.value); });
  policiesOverlay.addEventListener('click', function(e){ if(e.target === policiesOverlay){ closePolicies(); } });
  document.addEventListener('keydown', function(e){
    if(e.key === 'Escape' && policiesOverlay.classList.contains('open')){ e.stopImmediatePropagation(); closePolicies(); }
  }, true);

  window.setCurrencyFromCheckout = function(cur){ setCurrency(cur); };
  document.querySelectorAll('.cur-btn').forEach(function(b){
    b.addEventListener('click', function(){
      var cur = b.getAttribute('data-cur');
      try{ localStorage.setItem(CURRENCY_KEY, cur); }catch(e){}
      setCurrency(cur);
    });
  });
  var savedCur, geo;
  try{ savedCur = localStorage.getItem(CURRENCY_KEY); geo = sessionStorage.getItem(GEO_KEY); }catch(e){}
  if(savedCur === 'EUR' || savedCur === 'UAH'){ setCurrency(savedCur); }
  else if(geo){ setCurrency(geo !== 'UA' ? 'EUR' : 'UAH'); }
  else {
    // на preview можна перевірити іншу країну: ?country=PL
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
})();
