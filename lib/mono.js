/* ---------------------------------------------------------------
   monobank еквайринг (plata by mono): рахунки, статуси, підпис вебхука.
   Токен береться ТІЛЬКИ зі змінної середовища Vercel MONO_TOKEN
   і ніколи не потрапляє в браузер, логи чи відповіді API.
   Документація: https://monobank.ua/api-docs/acquiring
   --------------------------------------------------------------- */
var crypto = require('crypto');

var API = 'https://api.monobank.ua';
var CCY = { UAH: 980, EUR: 978 };
var STATUSES = ['created', 'processing', 'hold', 'success', 'failure', 'reversed', 'expired'];
// Сторінка оплати банку: pay.mbnk.biz (так її віддає API) або домен monobank.ua
var PAGE_RE = /^https:\/\/(pay\.mbnk\.biz|([a-z0-9-]+\.)*monobank\.ua)\//;

function token() { return process.env.MONO_TOKEN || ''; }
function configured() { return token() !== ''; }

async function call(path, opts, fetchImpl) {
  var f = fetchImpl || fetch;
  var res = await f(API + path, {
    method: opts.method || 'GET',
    headers: Object.assign({ 'X-Token': token() }, opts.body ? { 'Content-Type': 'application/json' } : {}),
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    signal: AbortSignal.timeout(10000)
  });
  var text = await res.text();
  var data = null;
  try { data = text ? JSON.parse(text) : {}; } catch (e) { data = null; }
  if (!res.ok || !data) {
    // у лог тільки код і код помилки банку, без токена й даних клієнта
    console.error('monobank', path, res.status, data && (data.errCode || data.errorCode) || '');
    var err = new Error('mono_error');
    err.status = res.status;
    throw err;
  }
  return data;
}

/* Створює рахунок. amount у гривнях/євро (число), повертає { invoiceId, pageUrl } */
async function createInvoice(o, fetchImpl) {
  var ccy = CCY[o.currency];
  if (!ccy) { throw new Error('bad_currency'); }
  var minor = Math.round(o.amount * 100);
  if (!Number.isInteger(minor) || minor <= 0) { throw new Error('bad_amount'); }
  var data = await call('/api/merchant/invoice/create', {
    method: 'POST',
    body: {
      amount: minor,
      ccy: ccy,
      merchantPaymInfo: { reference: o.reference, destination: o.destination },
      redirectUrl: o.redirectUrl,
      webHookUrl: o.webHookUrl,
      validity: 3600,
      paymentType: 'debit'
    }
  }, fetchImpl);
  if (typeof data.invoiceId !== 'string' || !PAGE_RE.test(String(data.pageUrl))) {
    var host = ''; try { host = new URL(String(data.pageUrl)).hostname; } catch (e) {}
    console.error('monobank bad pageUrl host', host);
    throw new Error('mono_bad_response');
  }
  return { invoiceId: data.invoiceId, pageUrl: data.pageUrl };
}

async function invoiceStatus(invoiceId, fetchImpl) {
  return call('/api/merchant/invoice/status?invoiceId=' + encodeURIComponent(invoiceId), {}, fetchImpl);
}

async function removeInvoice(invoiceId, fetchImpl) {
  try { await call('/api/merchant/invoice/remove', { method: 'POST', body: { invoiceId: invoiceId } }, fetchImpl); }
  catch (e) { /* рахунок однаково згорить за validity */ }
}

/* Перевірка підпису вебхука: ECDSA + SHA-256 над сирим тілом запиту.
   Публічний ключ кешуємо; якщо підпис не зійшовся, один раз беремо ключ заново
   (банк міг його змінити). */
var cachedKey = null;
async function pubKey(force, fetchImpl) {
  if (!cachedKey || force) {
    var data = await call('/api/merchant/pubkey', {}, fetchImpl);
    if (typeof data.key !== 'string') { throw new Error('mono_bad_key'); }
    cachedKey = Buffer.from(data.key, 'base64');
  }
  return cachedKey;
}
function verifyWith(key, rawBody, sign) {
  try {
    var v = crypto.createVerify('SHA256');
    v.update(rawBody);
    v.end();
    return v.verify(key, Buffer.from(sign, 'base64'));
  } catch (e) { return false; }
}
async function verifyWebhook(rawBody, sign, fetchImpl) {
  if (typeof sign !== 'string' || !sign || sign.length > 512) { return false; }
  if (verifyWith(await pubKey(false, fetchImpl), rawBody, sign)) { return true; }
  return verifyWith(await pubKey(true, fetchImpl), rawBody, sign);
}

function validInvoiceId(id) { return typeof id === 'string' && /^[A-Za-z0-9_-]{6,64}$/.test(id); }

module.exports = {
  configured: configured, createInvoice: createInvoice, invoiceStatus: invoiceStatus,
  removeInvoice: removeInvoice, verifyWebhook: verifyWebhook, validInvoiceId: validInvoiceId,
  STATUSES: STATUSES, PAGE_RE: PAGE_RE, _resetKey: function () { cachedKey = null; }
};
