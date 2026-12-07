// 1:1 문의 메일 발송 (Vercel 서버리스 함수) — POST /api/inquiry
//
// Vercel 프로젝트 설정 → Environment Variables 에 아래 값을 넣어야 동작합니다.
//   RESEND_API_KEY   Resend API 키 (re_로 시작)
//   COMPLAINT_TO     (선택) 문의를 받을 관리자 이메일. 여러 개면 쉼표로 구분. 기본값 jh11004q@gmail.com
//                    (오타 이름 COMPLIAINT_TO, 예전 이름 INQUIRY_TO 도 읽습니다)
//   COMPLAINT_FROM   보내는(응답하는) 주소. Resend에서 인증한 도메인이어야 합니다.
//                    예) STEPLAB <no-reply@mydomain.com>  (예전 이름 INQUIRY_FROM 도 읽습니다)
//   SHOP_NAME        (선택) 메일에 표시할 상점 이름. 기본값 STEPLAB

const DEFAULT_INQUIRY_TO = 'jh11004q@gmail.com';
const TYPES = ['상품 문의', '주문/배송', '교환/반품', '기타'];
const LIMITS = { name: 40, email: 120, phone: 20, orderNo: 40, title: 80, message: 1000 };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^01[0-9]-?[0-9]{3,4}-?[0-9]{4}$/;

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max);
const oneLine = s => s.replace(/[\r\n]+/g, ' ');

function ticketNumber() {
  const kst = new Date(Date.now() + 9 * 3600 * 1000);
  return 'Q' + kst.toISOString().slice(2, 10).replace(/-/g, '') + '-' + Math.floor(Math.random() * 9000 + 1000);
}

function validate(body) {
  const d = {};
  for (const k of Object.keys(LIMITS)) d[k] = clean(body[k], LIMITS[k]);
  d.type = TYPES.includes(body.type) ? body.type : '기타';
  if (!d.name) return [null, '이름을 입력해주세요.'];
  if (!EMAIL_RE.test(d.email)) return [null, '이메일 형식을 확인해주세요.'];
  if (d.phone && !PHONE_RE.test(d.phone)) return [null, '연락처 형식을 확인해주세요.'];
  if (!d.title) return [null, '제목을 입력해주세요.'];
  if (!d.message) return [null, '문의 내용을 입력해주세요.'];
  if (body.agree !== 'on' && body.agree !== true) return [null, '개인정보 수집·이용에 동의해주세요.'];
  d.name = oneLine(d.name); d.title = oneLine(d.title);
  return [d, null];
}

const wrap = inner => `<div style="font-family:-apple-system,'Apple SD Gothic Neo','Noto Sans KR',sans-serif;max-width:560px;margin:0 auto;color:#15171c;line-height:1.6">${inner}</div>`;
const row = (k, v) => `<tr><th style="text-align:left;padding:8px 12px;background:#f6f7f9;width:110px;font-weight:600;border-bottom:1px solid #e6e8ee">${k}</th><td style="padding:8px 12px;border-bottom:1px solid #e6e8ee">${v}</td></tr>`;
const messageBox = m => `<div style="white-space:pre-wrap;background:#f6f7f9;border-radius:10px;padding:14px 16px;margin-top:16px">${esc(m)}</div>`;

function adminEmail(d, ticket, shop) {
  return {
    subject: `[${shop} 문의] [${d.type}] ${d.title} (${ticket})`,
    html: wrap(`
      <h2 style="margin:0 0 16px">새 1:1 문의가 접수되었습니다</h2>
      <table style="border-collapse:collapse;width:100%;font-size:14px">
        ${row('접수번호', ticket)}
        ${row('문의 유형', esc(d.type))}
        ${row('이름', esc(d.name))}
        ${row('이메일', `<a href="mailto:${esc(d.email)}">${esc(d.email)}</a>`)}
        ${row('연락처', esc(d.phone || '-'))}
        ${row('주문번호', esc(d.orderNo || '-'))}
        ${row('제목', esc(d.title))}
      </table>
      ${messageBox(d.message)}
      <p style="color:#6b7180;font-size:13px;margin-top:16px">이 메일에 바로 답장하면 고객(${esc(d.email)})에게 전달됩니다.</p>`),
    text: `새 1:1 문의 (${ticket})\n유형: ${d.type}\n이름: ${d.name}\n이메일: ${d.email}\n연락처: ${d.phone || '-'}\n주문번호: ${d.orderNo || '-'}\n제목: ${d.title}\n\n${d.message}`,
  };
}

function customerEmail(d, ticket, shop) {
  return {
    subject: `[${shop}] 문의가 접수되었습니다 (${ticket})`,
    html: wrap(`
      <h2 style="margin:0 0 12px">${esc(d.name)}님, 문의가 접수되었습니다</h2>
      <p>${shop}에 문의해 주셔서 감사합니다. 담당자가 확인 후 영업일 기준 1–2일 내에 이 이메일로 답변드리겠습니다.</p>
      <table style="border-collapse:collapse;width:100%;font-size:14px;margin-top:16px">
        ${row('접수번호', ticket)}
        ${row('문의 유형', esc(d.type))}
        ${row('제목', esc(d.title))}
      </table>
      ${messageBox(d.message)}
      <p style="color:#6b7180;font-size:13px;margin-top:20px">고객센터 운영시간: 평일 10:00–18:00<br>추가로 전하실 내용이 있으면 이 메일에 회신해주세요.</p>`),
    text: `${d.name}님, 문의가 접수되었습니다.\n접수번호: ${ticket}\n문의 유형: ${d.type}\n제목: ${d.title}\n\n${d.message}\n\n영업일 기준 1–2일 내에 이 이메일로 답변드리겠습니다.\n추가로 전하실 내용이 있으면 이 메일에 회신해주세요.`,
  };
}

async function sendEmail(apiKey, payload, idempotencyKey) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
  return res.json();
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: '허용되지 않는 요청입니다.' });
  }

  const env = process.env;
  const RESEND_API_KEY = (env.RESEND_API_KEY || '').trim();
  const INQUIRY_FROM = (env.COMPLAINT_FROM || env.INQUIRY_FROM || '').trim();
  const INQUIRY_TO = (env.COMPLAINT_TO || env.COMPLIAINT_TO || env.INQUIRY_TO || '').trim() || DEFAULT_INQUIRY_TO;
  const shop = process.env.SHOP_NAME || 'STEPLAB';
  if (!RESEND_API_KEY || !INQUIRY_FROM) {
    console.error('Missing env: RESEND_API_KEY or COMPLAINT_FROM');
    return res.status(500).json({ ok: false, error: '메일 설정이 아직 완료되지 않았어요. 잠시 후 다시 시도해주세요.' });
  }

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
  if (!body || typeof body !== 'object') return res.status(400).json({ ok: false, error: '잘못된 요청입니다.' });

  // 스팸 봇용 숨김 칸: 사람은 비워 두므로 값이 있으면 보낸 척만 합니다.
  if (body.website) return res.status(200).json({ ok: true, ticketNo: ticketNumber(), confirmationSent: true });

  const [d, error] = validate(body);
  if (error) return res.status(400).json({ ok: false, error });

  const ticket = ticketNumber();
  const to = INQUIRY_TO.split(',').map(s => s.trim()).filter(Boolean);

  try {
    await sendEmail(RESEND_API_KEY, { from: INQUIRY_FROM, to, reply_to: d.email, ...adminEmail(d, ticket, shop) }, `${ticket}-admin`);
  } catch (e) {
    console.error('Admin email failed', e);
    return res.status(502).json({ ok: false, error: '문의 접수 중 문제가 생겼어요. 잠시 후 다시 시도해주세요.' });
  }

  let confirmationSent = true;
  try {
    await sendEmail(RESEND_API_KEY, { from: INQUIRY_FROM, to: [d.email], reply_to: to[0], ...customerEmail(d, ticket, shop) }, `${ticket}-customer`);
  } catch (e) {
    console.error('Customer confirmation failed', e);
    confirmationSent = false;
  }

  return res.status(200).json({ ok: true, ticketNo: ticket, confirmationSent });
};
