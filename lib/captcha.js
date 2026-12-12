/* ---------------------------------------------------------------
   Невидима перевірка Google reCAPTCHA v3 для форм сайту.
   Змінні Vercel:
     RECAPTCHA_SECRET     — секретний ключ. На продакшні обов'язковий: без нього
                            заявки відхиляються. На preview/локально без нього
                            перевірка вимкнена.
     RECAPTCHA_MIN_SCORE  — поріг 0..1, за замовчуванням 0.3
   Якщо сам Google не відповідає, заявку пропускаємо: краще отримати
   рідкісний спам, ніж загубити замовлення.
   --------------------------------------------------------------- */
var hostAllowed = require('./guard.js').hostAllowed;

async function checkCaptcha(token, action, ip) {
  var secret = String(process.env.RECAPTCHA_SECRET || '').trim();
  if (!secret) {
    if (process.env.VERCEL_ENV === 'production') {
      console.error('RECAPTCHA_SECRET is not set: rejecting form on production');
      return { ok: false, reason: 'not_configured' };
    }
    return { ok: true, skipped: true };
  }
  if (typeof token !== 'string' || token.length < 20 || token.length > 4000) {
    return { ok: false, reason: 'missing' };
  }
  var min = Number(process.env.RECAPTCHA_MIN_SCORE);
  if (!(min >= 0 && min <= 1)) { min = 0.3; }

  var data;
  try {
    var params = new URLSearchParams({ secret: secret, response: token });
    if (ip && ip !== 'unknown') { params.set('remoteip', ip); }
    var res = await fetch('https://www.google.com/recaptcha/api/siteverify', {
      method: 'POST', body: params, signal: AbortSignal.timeout(5000)
    });
    data = await res.json();
  } catch (e) {
    console.error('captcha: verify unavailable', e && e.message);
    return { ok: true, skipped: true };
  }

  if (!data || !data.success) {
    console.warn('captcha: rejected', (data && data['error-codes'] || []).join(','));
    return { ok: false, reason: 'invalid' };
  }
  if (data.action !== action) { return { ok: false, reason: 'action' }; }
  if (data.hostname && !hostAllowed(String(data.hostname).toLowerCase())) { return { ok: false, reason: 'host' }; }
  if (typeof data.score === 'number' && data.score < min) {
    console.warn('captcha: low score', data.score, action);
    return { ok: false, reason: 'score', score: data.score };
  }
  return { ok: true, score: data.score };
}

module.exports = { checkCaptcha: checkCaptcha };
