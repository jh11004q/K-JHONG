// 주문 결제 시작 (Vercel 서버리스 함수) — POST /api/checkout
//
// 브라우저가 보낸 장바구니(상품 id·색상·사이즈·수량)와 배송 정보를 받아 Stripe Checkout 결제창을 만들고,
// 결제창 주소(url)를 돌려줍니다. 가격은 브라우저 값을 믿지 않고 products.js로 서버에서 다시 계산합니다.
//
// 환경변수
//   STRIPE_SECRET_KEY   Stripe 테스트 비밀 키 (sk_test_로 시작)
//   SITE_URL            (선택) 결제 후 돌아올 사이트 주소. 비워 두면 요청이 들어온 주소를 씁니다.

const { PRODUCTS } = require('../products.js');
const { stripeKey, stripe } = require('./_stripe.js');

const FREE_SHIPPING = 50000;   // app.js와 같은 값
const SHIPPING_FEE = 3000;
const MAX_LINES = 20;
const PHONE_RE = /^01[0-9]-?[0-9]{3,4}-?[0-9]{4}$/;
const MEMOS = ['문 앞에 놓아주세요', '경비실에 맡겨주세요', '배송 전 연락 바랍니다'];

const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u001F]/g, ' ').trim().slice(0, max);
const priceOf = p => p.sale ?? p.price;

function orderNumber() {
  const kst = new Date(Date.now() + 9 * 3600 * 1000);
  return kst.toISOString().slice(0, 10).replace(/-/g, '') + '-' + Math.floor(Math.random() * 900000 + 100000);
}

function validate(body) {
  const items = Array.isArray(body.items) ? body.items : [];
  if (!items.length) return [null, '주문할 상품이 없어요.'];
  if (items.length > MAX_LINES) return [null, '한 번에 주문할 수 있는 상품 수를 넘었어요.'];

  const lines = [];
  for (const it of items) {
    const p = PRODUCTS.find(x => x.id === Number(it.id));
    const color = p?.colors[Number(it.color)];
    const size = Number(it.size);
    const qty = Number(it.qty);
    if (!p || !color || !p.sizes.includes(size) || !Number.isInteger(qty) || qty < 1 || qty > 10)
      return [null, '주문 상품 정보가 올바르지 않아요. 장바구니를 다시 확인해주세요.'];
    lines.push({ p, color: color[0], size, qty });
  }

  const s = body.shipping || {};
  const ship = {
    name: clean(s.name, 40), phone: clean(s.phone, 20),
    address: clean(s.address, 200), address2: clean(s.address2, 100),
    memo: MEMOS.includes(s.memo) ? s.memo : MEMOS[0],
  };
  if (!ship.name) return [null, '받는 분을 입력해주세요.'];
  if (!PHONE_RE.test(ship.phone)) return [null, '연락처 형식을 확인해주세요.'];
  if (!ship.address) return [null, '주소를 입력해주세요.'];
  if (body.agree !== true && body.agree !== 'on') return [null, '결제 동의에 체크해주세요.'];
  return [{ lines, ship }, null];
}

function siteUrl(req) {
  const fixed = (process.env.SITE_URL || '').trim().replace(/\/+$/, '');
  if (fixed) return fixed;
  const proto = (req.headers['x-forwarded-proto'] || 'https').split(',')[0].trim();
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
  return `${proto}://${host}`;
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: '허용되지 않는 요청입니다.' });
  }

  const [key, keyError] = stripeKey();
  if (keyError) {
    console.error(keyError);
    return res.status(500).json({ ok: false, error: '결제 설정이 아직 완료되지 않았어요. 잠시 후 다시 시도해주세요.' });
  }

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
  if (!body || typeof body !== 'object') return res.status(400).json({ ok: false, error: '잘못된 요청입니다.' });

  const [order, error] = validate(body);
  if (error) return res.status(400).json({ ok: false, error });

  const { lines, ship } = order;
  const subtotal = lines.reduce((s, l) => s + priceOf(l.p) * l.qty, 0);
  const shippingFee = subtotal >= FREE_SHIPPING ? 0 : SHIPPING_FEE;
  const orderNo = orderNumber();
  const base = siteUrl(req);
  const summary = lines.map(l => `${l.p.name}(${l.color}/${l.size})x${l.qty}`).join(', ');

  const params = {
    mode: 'payment',
    locale: 'ko',
    client_reference_id: orderNo,
    success_url: `${base}/?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${base}/?checkout=cancel`,
    line_items: lines.map(l => ({
      quantity: l.qty,
      price_data: {
        currency: 'krw',                 // 원화는 소수점이 없어서 금액을 그대로 넣습니다.
        unit_amount: priceOf(l.p),
        product_data: { name: l.p.name, description: `${l.p.brand} · ${l.color} / ${l.size}mm` },
      },
    })),
    shipping_options: [{
      shipping_rate_data: {
        type: 'fixed_amount',
        display_name: shippingFee ? '기본 배송 (5만원 이상 무료)' : '무료배송',
        fixed_amount: { amount: shippingFee, currency: 'krw' },
      },
    }],
    metadata: {
      order_no: orderNo,
      recipient: ship.name,
      phone: ship.phone,
      address: `${ship.address} ${ship.address2}`.trim().slice(0, 500),
      memo: ship.memo,
      items: summary.slice(0, 500),
    },
    payment_intent_data: { description: `STEPLAB 주문 ${orderNo}`, metadata: { order_no: orderNo } },
  };

  try {
    const session = await stripe(key, 'POST', 'checkout/sessions', params, `checkout-${orderNo}`);
    return res.status(200).json({ ok: true, url: session.url, orderNo });
  } catch (e) {
    console.error('Stripe checkout failed', e);
    return res.status(502).json({ ok: false, error: '결제창을 여는 중 문제가 생겼어요. 잠시 후 다시 시도해주세요.' });
  }
};
