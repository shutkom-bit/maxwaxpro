/* ---------------------------------------------------------------
   GET /api/geo: країна відвідувача (дволітерний код) для вибору валюти.
   Країну визначає сам Vercel за IP (заголовок x-vercel-ip-country);
   IP не зберігається і нікуди не передається.
   На preview-деплоях можна підставити тестову країну: /api/geo?country=PL
   --------------------------------------------------------------- */
module.exports = function handler(req, res) {
  res.setHeader('Cache-Control', 'private, max-age=3600');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ ok: false });
  }
  var country = String(req.headers['x-vercel-ip-country'] || '');
  var q = req.query || {};
  if (process.env.VERCEL_ENV !== 'production' && q.country) { country = String(q.country); }
  country = country.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2);
  return res.status(200).json({ ok: country.length === 2, country: country });
};
