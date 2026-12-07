// 결제 결과 확인 (Vercel 서버리스 함수) — GET /api/checkout-status?session_id=cs_...
//
// Stripe 결제창에서 돌아온 뒤, 화면에 띄울 주문 결과를 Stripe에서 직접 확인해 돌려줍니다.
// 주소에 붙은 값만 보고 "결제 완료"를 띄우지 않도록 하기 위한 함수입니다.

const { stripeKey, stripe } = require('./_stripe.js');

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ ok: false, error: '허용되지 않는 요청입니다.' });
  }

  const id = String(req.query?.session_id || '');
  if (!/^cs_(test|live)_[A-Za-z0-9]+$/.test(id)) return res.status(400).json({ ok: false, error: '잘못된 요청입니다.' });

  const [key, keyError] = stripeKey();
  if (keyError) {
    console.error(keyError);
    return res.status(500).json({ ok: false, error: '결제 설정이 아직 완료되지 않았어요.' });
  }

  try {
    const s = await stripe(key, 'GET', `checkout/sessions/${id}`);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({
      ok: true,
      paid: s.payment_status === 'paid',
      status: s.status,
      orderNo: s.metadata?.order_no || s.client_reference_id,
      recipient: s.metadata?.recipient || '',
      amount: s.amount_total,
      email: s.customer_details?.email || '',
      testMode: s.livemode === false,
    });
  } catch (e) {
    console.error('Stripe session lookup failed', e);
    return res.status(e.status === 404 ? 404 : 502).json({ ok: false, error: '결제 결과를 확인하지 못했어요.' });
  }
};
