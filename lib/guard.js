/* ---------------------------------------------------------------
   Спільний захист для API оплати: лише наш домен, ліміт запитів.
   --------------------------------------------------------------- */
var ALLOWED_HOSTS = ['maxwaxpro.com', 'www.maxwaxpro.com', 'localhost'];
var PREVIEW_RE = /^maxwaxpro-[a-z0-9-]+-miks-projects-1f722f97\.vercel\.app$/;

function hostAllowed(host) {
  return ALLOWED_HOSTS.indexOf(host) !== -1 || PREVIEW_RE.test(host);
}

function originAllowed(req) {
  var origin = req.headers.origin || req.headers.referer || '';
  try { return hostAllowed(new URL(origin).hostname); } catch (e) { return false; }
}

/* Адреса сайту для повернення з оплати й вебхука. Чужий Host не пройде. */
function siteUrl(req) {
  var host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(':')[0].toLowerCase();
  if (host && host !== 'localhost' && hostAllowed(host)) { return 'https://' + host; }
  return 'https://www.maxwaxpro.com';
}

function clientIp(req) {
  return String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
}

/* Найпростіший ліміт у пам'яті одного інстансу */
function limiter(max, windowMs) {
  var hits = new Map();
  return function limited(key) {
    var now = Date.now();
    var list = (hits.get(key) || []).filter(function (t) { return now - t < windowMs; });
    list.push(now);
    hits.set(key, list);
    if (hits.size > 5000) { hits.clear(); }
    return list.length > max;
  };
}

module.exports = { hostAllowed: hostAllowed, originAllowed: originAllowed, siteUrl: siteUrl, clientIp: clientIp, limiter: limiter };
