// /paid: після оплати monobank повертає сюди. Статус беремо з /api/pay-status,
// номер рахунку зберіг кошик перед переходом на оплату.
(function(){
  var MSG = {
    success: ['Оплату отримано', 'Дякуємо! Замовлення оплачене. Ми надішлемо номер накладної, щойно відправимо посилку.', 'Payment received', 'Thank you! Your order is paid. We will send the tracking number once the parcel ships.'],
    failure: ['Оплата не пройшла', 'Гроші не списано. Поверніться в кошик і спробуйте ще раз або напишіть нам.', 'Payment failed', 'No money was charged. Go back to the cart and try again, or contact us.'],
    expired: ['Час на оплату минув', 'Рахунок більше не дійсний. Оформіть оплату ще раз із кошика.', 'Payment time ran out', 'This invoice is no longer valid. Please start the payment again from the cart.'],
    reversed: ['Оплату повернуто', 'Кошти повернуто на картку. Якщо це помилка, напишіть нам.', 'Payment refunded', 'The money was returned to your card. If this is a mistake, please contact us.'],
    pending: ['Оплата обробляється', 'Банк ще підтверджує платіж. Ми напишемо вам, щойно він пройде.', 'Payment is processing', 'The bank is still confirming the payment. We will message you once it goes through.'],
    unknown: ['Не бачимо оплати', 'Якщо ви оплатили, не хвилюйтеся: банк надішле нам підтвердження, і ми напишемо вам.', 'We cannot see the payment', 'If you paid, do not worry: the bank will confirm it to us and we will message you.']
  };
  var root = document.documentElement, state = 'checking', pay = null, ref = document.getElementById('payRef');
  try{ pay = JSON.parse(sessionStorage.getItem('mwp-pay')); }catch(e){}
  function show(){
    if(state === 'checking'){ return; }
    var m = MSG[state] || MSG.unknown, en = root.getAttribute('data-lang') === 'en';
    var t = document.getElementById('payTitle'), p = document.getElementById('payText');
    t.textContent = en ? m[2] : m[0];
    p.textContent = en ? m[3] : m[1];
    document.title = t.textContent + ' | MAX WAX PRO';
    if(pay && pay.reference){ ref.hidden = false; ref.textContent = (en ? 'Order number: ' : 'Номер замовлення: ') + pay.reference; }
  }
  function done(s){
    state = s;
    if(s === 'success'){
      if(window.mwpTrack && pay){ window.mwpTrack('purchase', { transaction_id: pay.reference || pay.invoiceId, value: pay.value || 0, currency: pay.currency || 'UAH', payment_type: 'card' }); }
      try{ localStorage.removeItem('mwp-cart-v2'); sessionStorage.removeItem('mwp-pay'); }catch(e){}
    }
    show();
  }
  if(!pay || !pay.invoiceId){ done('unknown'); }
  else {
    var tries = 0;
    (function poll(){
      tries++;
      fetch('/api/pay-status?invoiceId=' + encodeURIComponent(pay.invoiceId), { headers:{ 'Accept':'application/json' } })
        .then(function(r){ return r.ok ? r.json() : null; })
        .then(function(d){
          var s = d && d.ok ? d.status : null;
          if(s === 'success' || s === 'failure' || s === 'expired' || s === 'reversed'){ return done(s); }
          if(tries < 10){ return setTimeout(poll, 3000); }
          done(s ? 'pending' : 'unknown');
        })
        .catch(function(){ if(tries < 10){ setTimeout(poll, 3000); } else { done('unknown'); } });
    })();
  }
  if(window.MutationObserver){ new MutationObserver(show).observe(root, { attributes:true, attributeFilter:['data-lang'] }); }
})();
