/* «Чому віск»: карусель дропсів (автоперемикання, пауза при наведенні й поза екраном) */
(function(){
  var car = document.querySelector('.drops-car'); if(!car){ return; }
  var imgs = car.querySelectorAll('.drops-stage img'), tabs = car.querySelectorAll('.drops-tab'), tag = car.querySelector('.drop-tag');
  var DUR = 4000, cur = 0, timer = null, visible = false, hold = false;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  car.style.setProperty('--dur', DUR + 'ms');
  function show(i){
    cur = (i + imgs.length) % imgs.length;
    for(var k = 0; k < imgs.length; k++){
      var on = k === cur;
      imgs[k].classList.toggle('is-on', on);
      if(on){ imgs[k].removeAttribute('aria-hidden'); } else { imgs[k].setAttribute('aria-hidden', 'true'); }
      tabs[k].setAttribute('aria-selected', on ? 'true' : 'false');
      tabs[k].tabIndex = on ? 0 : -1;
    }
    var t = tabs[cur];
    tag.style.setProperty('--c', t.style.getPropertyValue('--c'));
    tag.classList.toggle('is-light', t.getAttribute('data-light') === '1');
    tag.innerHTML = t.querySelector('b').textContent + ' <span>' + t.querySelector('span').textContent + '</span>';
    // перезапуск смужки прогресу
    t.style.animation = 'none'; void t.offsetWidth; t.style.animation = '';
  }
  function stop(){ clearTimeout(timer); timer = null; }
  function tick(){ stop(); if(!playing()){ return; } timer = setTimeout(function(){ show(cur + 1); tick(); }, DUR); }
  function playing(){ return visible && !hold && !still.matches && !document.hidden; }
  function sync(){ car.classList.toggle('is-playing', !still.matches); car.classList.toggle('is-paused', !playing()); if(playing()){ if(!timer){ tick(); } } else { stop(); } }
  for(var k = 0; k < tabs.length; k++){
    tabs[k].addEventListener('click', function(){ show(Number(this.getAttribute('data-i'))); stop(); sync(); });
  }
  car.querySelector('.drops-tabs').addEventListener('keydown', function(e){
    var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if(!d){ return; }
    e.preventDefault(); show(cur + d); tabs[cur].focus();
  });
  car.addEventListener('mouseenter', function(){ hold = true; sync(); });
  car.addEventListener('mouseleave', function(){ hold = false; sync(); });
  car.addEventListener('focusin', function(){ hold = true; sync(); });
  car.addEventListener('focusout', function(e){ if(!car.contains(e.relatedTarget)){ hold = false; sync(); } });
  document.addEventListener('visibilitychange', sync);
  if(still.addEventListener){ still.addEventListener('change', sync); }
  if('IntersectionObserver' in window){
    new IntersectionObserver(function(es){ visible = es[0].isIntersecting; sync(); }, { threshold: .35 }).observe(car);
  } else { visible = true; }
  sync();
})();
