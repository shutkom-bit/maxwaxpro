// /sting: перемикач фасування (200 г / 333 г) з ціною, як у картках PRO на головній.
(function(){
  var root = document.documentElement;
  function lang(){ return root.getAttribute('data-lang') === 'en' ? 'en' : 'uk'; }
  document.addEventListener('click', function(e){
    var b = e.target.closest('.sn-size');
    if(!b){ return; }
    var buy = b.closest('.sn-buy'), price = buy && buy.querySelector('.sn-price');
    buy.querySelectorAll('.sn-size').forEach(function(x){ x.setAttribute('aria-pressed', String(x === b)); });
    if(price){
      price.setAttribute('data-uk', b.getAttribute('data-price-uk'));
      price.setAttribute('data-en', b.getAttribute('data-price-en'));
      price.textContent = b.getAttribute(lang() === 'en' ? 'data-price-en' : 'data-price-uk');
    }
  });
})();
