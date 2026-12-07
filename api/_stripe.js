// Stripe API 공통 도우미. 파일 이름이 _로 시작해서 Vercel은 이 파일을 주소로 공개하지 않습니다.
//
// 환경변수
//   STRIPE_SECRET_KEY   Stripe 테스트 비밀 키 (sk_test_로 시작). 실수로 실제 결제가 되지 않도록
//                       sk_live_ 키는 거부합니다. 실제 판매를 시작할 때 아래 ALLOW_LIVE를 바꾸세요.

const ALLOW_LIVE = false;

function stripeKey() {
  const key = (process.env.STRIPE_SECRET_KEY || '').trim();
  if (!key) return [null, 'STRIPE_SECRET_KEY가 설정되지 않았습니다.'];
  if (key.startsWith('sk_live_') && !ALLOW_LIVE) return [null, '테스트 모드에서는 sk_live_ 키를 쓸 수 없습니다. sk_test_ 키를 넣어주세요.'];
  if (!/^(sk|rk)_(test|live)_/.test(key)) return [null, 'STRIPE_SECRET_KEY 형식이 올바르지 않습니다 (sk_test_로 시작해야 합니다).'];
  return [key, null];
}

// { a: { b: [ { c: 1 } ] } } → a[b][0][c]=1  (Stripe API가 받는 폼 형식)
function encode(obj, prefix = '', out = new URLSearchParams()) {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (typeof v === 'object') encode(v, key, out);
    else out.append(key, String(v));
  }
  return out;
}

async function stripe(key, method, path, params, idempotencyKey) {
  const headers = { Authorization: `Bearer ${key}` };
  let url = `https://api.stripe.com/v1/${path}`;
  let body;
  if (method === 'GET') {
    if (params) url += '?' + encode(params).toString();
  } else {
    headers['Content-Type'] = 'application/x-www-form-urlencoded';
    if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;
    body = encode(params || {}).toString();
  }
  const res = await fetch(url, { method, headers, body });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(`Stripe ${res.status}: ${json?.error?.message || 'unknown error'}`);
    err.status = res.status;
    throw err;
  }
  return json;
}

module.exports = { stripeKey, stripe };
