/* Курс євро НБУ (грн за 1 €), кеш на годину в межах інстансу */
var cache = { rate: 0, at: 0 };
async function eurRate(fetchImpl) {
  if (cache.rate && Date.now() - cache.at < 3600 * 1000) { return cache.rate; }
  var f = fetchImpl || fetch;
  var res = await f('https://bank.gov.ua/NBUStatService/v1/statdirectory/exchange?valcode=EUR&json', { signal: AbortSignal.timeout(5000) });
  if (!res.ok) { throw new Error('nbu_error'); }
  var data = await res.json();
  var rate = Array.isArray(data) && data[0] && Number(data[0].rate);
  if (!(rate > 10 && rate < 1000)) { throw new Error('nbu_bad_rate'); }
  cache = { rate: rate, at: Date.now() };
  return rate;
}
module.exports = { eurRate: eurRate };
