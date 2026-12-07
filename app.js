const $ = (s, el = document) => el.querySelector(s);
const won = n => n.toLocaleString('ko-KR') + '원';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const priceOf = p => p.sale ?? p.price;
const isHigh = p => p.category === '농구' || p.category === '트레킹';
const isNew = p => (Date.now() - new Date(p.added)) / 86400000 <= 30;

const FREE_SHIPPING = 50000;
const SHIPPING_FEE = 3000;
const BRANDS = [...new Set(PRODUCTS.map(p => p.brand))];

const filters = { category: '전체', brands: new Set(), maxPrice: 300000, size: null, query: '', sort: 'popular' };
let cart = [];
try { cart = JSON.parse(localStorage.getItem('steplab-cart') || '[]'); } catch { cart = []; }

/* ---------- 필터 UI ---------- */
function renderFilterControls() {
  $('#categoryFilters').innerHTML = CATEGORIES.map(c =>
    `<button class="chip ${filters.category === c ? 'on' : ''}" data-cat="${c}">${c}</button>`).join('');
  $('#brandFilters').innerHTML = BRANDS.map(b =>
    `<label><input type="checkbox" value="${b}" ${filters.brands.has(b) ? 'checked' : ''}> ${b}</label>`).join('');
  $('#sizeFilters').innerHTML = SIZES.map(s =>
    `<button class="size ${filters.size === s ? 'on' : ''}" data-size="${s}">${s}</button>`).join('');
  $('#priceRange').value = filters.maxPrice;
  $('#priceLabel').textContent = `~ ${won(filters.maxPrice)}`;
}

$('#categoryFilters').addEventListener('click', e => {
  const b = e.target.closest('[data-cat]'); if (!b) return;
  filters.category = b.dataset.cat; renderFilterControls(); renderGrid();
});
$('#brandFilters').addEventListener('change', e => {
  e.target.checked ? filters.brands.add(e.target.value) : filters.brands.delete(e.target.value); renderGrid();
});
$('#sizeFilters').addEventListener('click', e => {
  const b = e.target.closest('[data-size]'); if (!b) return;
  const s = +b.dataset.size; filters.size = filters.size === s ? null : s; renderFilterControls(); renderGrid();
});
$('#priceRange').addEventListener('input', e => {
  filters.maxPrice = +e.target.value; $('#priceLabel').textContent = `~ ${won(filters.maxPrice)}`; renderGrid();
});
$('#search').addEventListener('input', e => { filters.query = e.target.value.trim().toLowerCase(); renderGrid(); });
$('#sort').addEventListener('change', e => { filters.sort = e.target.value; renderGrid(); });
$('#resetFilters').addEventListener('click', () => {
  Object.assign(filters, { category: '전체', brands: new Set(), maxPrice: 300000, size: null, query: '' });
  $('#search').value = ''; renderFilterControls(); renderGrid();
});

$('#filterToggle').addEventListener('click', e => {
  const open = $('#filters').classList.toggle('open');
  e.currentTarget.setAttribute('aria-expanded', open);
});

/* ---------- 상품 목록 ---------- */
function filtered() {
  const list = PRODUCTS.filter(p =>
    (filters.category === '전체' || p.category === filters.category) &&
    (!filters.brands.size || filters.brands.has(p.brand)) &&
    priceOf(p) <= filters.maxPrice &&
    (!filters.size || p.sizes.includes(filters.size)) &&
    (!filters.query || `${p.name} ${p.brand} ${p.category}`.toLowerCase().includes(filters.query)));
  const sorters = {
    popular: (a, b) => b.popular - a.popular,
    new: (a, b) => b.added.localeCompare(a.added),
    priceAsc: (a, b) => priceOf(a) - priceOf(b),
    priceDesc: (a, b) => priceOf(b) - priceOf(a),
    rating: (a, b) => b.rating - a.rating
  };
  return list.sort(sorters[filters.sort]);
}

function priceHTML(p) {
  if (!p.sale) return `<b class="price">${won(p.price)}</b>`;
  const off = Math.round((1 - p.sale / p.price) * 100);
  return `<span class="off">${off}%</span><b class="price">${won(p.sale)}</b><s>${won(p.price)}</s>`;
}

function renderGrid() {
  const list = filtered();
  $('#resultCount').textContent = list.length;
  $('#empty').hidden = list.length > 0;
  $('#grid').innerHTML = list.map(p => `
    <article class="card" data-id="${p.id}" tabindex="0" aria-label="${esc(p.name)} 상세 보기">
      <div class="thumb">
        ${shoeSVG(p.colors[0], isHigh(p))}
        <div class="badges">${isNew(p) ? '<span class="badge new">NEW</span>' : ''}${p.sale ? '<span class="badge sale">SALE</span>' : ''}</div>
      </div>
      <div class="info">
        <p class="brand">${p.brand}</p>
        <h3>${esc(p.name)}</h3>
        <p class="prices">${priceHTML(p)}</p>
        <p class="meta">★ ${p.rating} <span>(${p.reviews})</span></p>
        <div class="dots">${p.colors.map(c => `<i style="background:${c[1]}" title="${c[0]}"></i>`).join('')}</div>
      </div>
    </article>`).join('');
}

$('#grid').addEventListener('click', e => { const c = e.target.closest('.card'); if (c) openProduct(+c.dataset.id); });
$('#grid').addEventListener('keydown', e => {
  const c = e.target.closest('.card'); if (c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openProduct(+c.dataset.id); }
});

/* ---------- 상품 상세 ---------- */
function openProduct(id) {
  const p = PRODUCTS.find(x => x.id === id);
  const sel = { color: 0, size: null, qty: 1 };
  const d = $('#detail');

  function draw() {
    d.innerHTML = `
      <div class="detail-img">${shoeSVG(p.colors[sel.color], isHigh(p))}</div>
      <div class="detail-info">
        <p class="brand">${p.brand} · ${p.category}</p>
        <h2>${esc(p.name)}</h2>
        <p class="meta">★ ${p.rating} <span>리뷰 ${p.reviews}개</span></p>
        <p class="prices big">${priceHTML(p)}</p>
        <p class="desc">${esc(p.desc)}</p>

        <h4>색상 <span>${p.colors[sel.color][0]}</span></h4>
        <div class="swatches">${p.colors.map((c, i) =>
          `<button class="swatch ${i === sel.color ? 'on' : ''}" data-color="${i}" style="background:${c[1]}" aria-label="${c[0]}"></button>`).join('')}</div>

        <h4>사이즈 (mm)</h4>
        <div class="size-grid">${SIZES.map(s => {
          const ok = p.sizes.includes(s);
          return `<button class="size ${sel.size === s ? 'on' : ''}" data-pick="${s}" ${ok ? '' : 'disabled title="품절"'}>${s}</button>`;
        }).join('')}</div>

        <h4>수량</h4>
        <div class="qty">
          <button data-q="-1" aria-label="수량 줄이기">−</button><span>${sel.qty}</span><button data-q="1" aria-label="수량 늘리기">+</button>
        </div>

        <p class="total">총 상품금액 <b>${won(priceOf(p) * sel.qty)}</b></p>
        <p class="hint" id="sizeHint" hidden>사이즈를 선택해주세요.</p>
        <div class="actions">
          <button class="btn ghost" data-act="cart">장바구니 담기</button>
          <button class="btn primary" data-act="buy">바로 구매</button>
        </div>
        <p class="ship">${priceOf(p) >= FREE_SHIPPING ? '무료배송' : `배송비 ${won(SHIPPING_FEE)} (5만원 이상 무료)`} · 1–2일 내 출고</p>
      </div>`;
  }

  d.onclick = e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.color) { sel.color = +t.dataset.color; draw(); }
    else if (t.dataset.pick) { sel.size = +t.dataset.pick; draw(); }
    else if (t.dataset.q) { sel.qty = Math.min(10, Math.max(1, sel.qty + +t.dataset.q)); draw(); }
    else if (t.dataset.act) {
      if (!sel.size) { $('#sizeHint').hidden = false; return; }
      const item = { id: p.id, color: sel.color, size: sel.size, qty: sel.qty };
      $('#productDialog').close();
      if (t.dataset.act === 'cart') { addToCart(item); toast('장바구니에 담았어요.'); }
      else openCheckout([item]);
    }
  };

  draw();
  $('#productDialog').showModal();
}

/* ---------- 장바구니 ---------- */
const saveCart = () => {
  try { localStorage.setItem('steplab-cart', JSON.stringify(cart)); } catch {}
  renderCart();
handleCheckoutReturn();
};
const keyOf = i => `${i.id}-${i.color}-${i.size}`;

function addToCart(item) {
  const found = cart.find(i => keyOf(i) === keyOf(item));
  found ? found.qty = Math.min(10, found.qty + item.qty) : cart.push(item);
  saveCart();
}

function summary(items) {
  const subtotal = items.reduce((s, i) => s + priceOf(PRODUCTS.find(p => p.id === i.id)) * i.qty, 0);
  const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING ? 0 : SHIPPING_FEE;
  return { subtotal, shipping, total: subtotal + shipping };
}

function lineHTML(i, editable) {
  const p = PRODUCTS.find(x => x.id === i.id);
  return `<div class="line" data-key="${keyOf(i)}">
    <div class="line-img">${shoeSVG(p.colors[i.color], isHigh(p))}</div>
    <div class="line-info">
      <b>${esc(p.name)}</b>
      <small>${p.colors[i.color][0]} / ${i.size}mm${editable ? '' : ` / ${i.qty}개`}</small>
      ${editable ? `<div class="qty small"><button data-cq="-1">−</button><span>${i.qty}</span><button data-cq="1">+</button></div>` : ''}
    </div>
    <div class="line-right">
      <b>${won(priceOf(p) * i.qty)}</b>
      ${editable ? '<button class="link-btn" data-remove>삭제</button>' : ''}
    </div>
  </div>`;
}

function renderCart() {
  const count = cart.reduce((s, i) => s + i.qty, 0);
  $('#cartCount').textContent = count;
  $('#cartItems').innerHTML = cart.length
    ? cart.map(i => lineHTML(i, true)).join('')
    : '<p class="empty">장바구니가 비어 있어요.</p>';
  const { subtotal, shipping, total } = summary(cart);
  $('#cartSummary').innerHTML = cart.length ? `
    <p><span>상품금액</span><span>${won(subtotal)}</span></p>
    <p><span>배송비</span><span>${shipping ? won(shipping) : '무료'}</span></p>
    ${shipping ? `<p class="hint-line">${won(FREE_SHIPPING - subtotal)} 더 담으면 무료배송!</p>` : ''}
    <p class="sum"><span>결제예정금액</span><b>${won(total)}</b></p>
    <button class="btn primary full" id="goCheckout">주문하기</button>` : '';
}

$('#cartItems').addEventListener('click', e => {
  const line = e.target.closest('.line'); if (!line) return;
  const item = cart.find(i => keyOf(i) === line.dataset.key);
  if (e.target.matches('[data-remove]')) cart = cart.filter(i => i !== item);
  else if (e.target.dataset.cq) item.qty = Math.min(10, Math.max(1, item.qty + +e.target.dataset.cq));
  else return;
  saveCart();
});
$('#cartSummary').addEventListener('click', e => {
  if (e.target.id === 'goCheckout') { closeCart(); openCheckout(cart, true); }
});

function openCart() { $('#drawer').classList.add('open'); $('#drawer').setAttribute('aria-hidden', 'false'); $('#scrim').hidden = false; }
function closeCart() { $('#drawer').classList.remove('open'); $('#drawer').setAttribute('aria-hidden', 'true'); $('#scrim').hidden = true; }
$('#openCart').addEventListener('click', openCart);
$('#closeCart').addEventListener('click', closeCart);
$('#scrim').addEventListener('click', closeCart);
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeCart(); });

/* ---------- 주문/결제 ---------- */
// 결제는 Vercel 서버 함수(api/checkout.js)가 Stripe Checkout 결제창을 만들어 주고,
// 결제를 마치면 Stripe가 이 사이트로 돌려보냅니다(?checkout=success&session_id=...).
const CHECKOUT_ENDPOINT = '/api/checkout';
const CHECKOUT_STATUS_ENDPOINT = '/api/checkout-status';
const PENDING_KEY = 'steplab-pending-checkout';

async function startCheckout(payload) {
  let res;
  try {
    res = await fetch(CHECKOUT_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
  } catch {
    throw new Error('네트워크 연결을 확인하고 다시 시도해주세요.');
  }
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.ok || !json.url) throw new Error(json?.error || '결제창을 여는 중 문제가 생겼어요. 잠시 후 다시 시도해주세요.');
  return json;
}

async function handleCheckoutReturn() {
  const q = new URLSearchParams(location.search);
  const state = q.get('checkout');
  if (!state) return;
  history.replaceState(null, '', location.pathname + location.hash);
  let pending = null;
  try { pending = JSON.parse(sessionStorage.getItem(PENDING_KEY) || 'null'); sessionStorage.removeItem(PENDING_KEY); } catch {}

  if (state === 'cancel') { toast('결제를 취소했어요. 장바구니는 그대로 있어요.'); return; }
  if (state !== 'success') return;

  const body = $('#checkoutBody');
  body.innerHTML = '<div class="done"><h2>결제 결과를 확인하고 있어요…</h2></div>';
  $('#checkoutDialog').showModal();

  let r = null;
  try {
    const res = await fetch(`${CHECKOUT_STATUS_ENDPOINT}?session_id=${encodeURIComponent(q.get('session_id') || '')}`);
    r = await res.json();
  } catch {}

  if (!r?.ok || !r.paid) {
    body.innerHTML = `
      <div class="done">
        <h2>결제가 확인되지 않았어요</h2>
        <p>${esc(r?.error || '결제가 완료되지 않았거나 확인 중 문제가 생겼어요.')}<br>장바구니는 그대로 있으니 다시 시도해주세요.</p>
        <button class="btn primary" data-close>확인</button>
      </div>`;
    return;
  }

  if (pending?.fromCart) { cart = []; saveCart(); }
  body.innerHTML = `
    <div class="done">
      <div class="check">✓</div>
      <h2>주문이 완료되었어요!</h2>
      <p>주문번호 <b>${esc(r.orderNo || '')}</b></p>
      <p>${r.recipient ? `${esc(r.recipient)}님, ` : ''}<b>${won(r.amount)}</b> 결제되었습니다.${r.testMode ? ' <small>(테스트 결제)</small>' : ''}<br>
        ${r.email ? `영수증은 <b>${esc(r.email)}</b>(으)로 보내드려요.<br>` : ''}1–2일 내에 출고될 예정이에요.</p>
      <button class="btn primary" data-close>쇼핑 계속하기</button>
    </div>`;
}

function openCheckout(items, fromCart = false) {
  const { subtotal, shipping, total } = summary(items);
  const body = $('#checkoutBody');
  body.innerHTML = `
    <h2>주문/결제</h2>
    <form id="orderForm" novalidate>
      <div class="checkout-grid">
        <div>
          <h4>배송 정보</h4>
          <label>받는 분<input name="name" required autocomplete="name"></label>
          <label>연락처<input name="phone" required inputmode="tel" placeholder="010-0000-0000" pattern="01[0-9]-?[0-9]{3,4}-?[0-9]{4}" autocomplete="tel"></label>
          <label>주소<input name="address" required autocomplete="street-address" placeholder="도로명 주소"></label>
          <label>상세 주소<input name="address2" autocomplete="address-line2"></label>
          <label>배송 요청사항
            <select name="memo"><option>문 앞에 놓아주세요</option><option>경비실에 맡겨주세요</option><option>배송 전 연락 바랍니다</option></select>
          </label>
          <h4>결제 수단</h4>
          <div class="pay-note">
            <b>Stripe 안전결제 · 테스트 모드</b>
            <p>결제하기를 누르면 Stripe 결제창으로 이동해요. 실제 돈은 빠져나가지 않아요.</p>
            <p>테스트 카드 <code>4242 4242 4242 4242</code> · 유효기간은 미래 아무 날짜 · CVC 아무 3자리</p>
          </div>
        </div>
        <div class="order-box">
          <h4>주문 상품 ${items.length}건</h4>
          <div class="order-lines">${items.map(i => lineHTML(i, false)).join('')}</div>
          <p><span>상품금액</span><span>${won(subtotal)}</span></p>
          <p><span>배송비</span><span>${shipping ? won(shipping) : '무료'}</span></p>
          <p class="sum"><span>최종 결제금액</span><b>${won(total)}</b></p>
      <label class="agree"><input type="checkbox" name="agree" required> 주문 내용을 확인했으며 결제에 동의합니다.</label>
          <p class="hint" id="formError" hidden></p>
          <button class="btn primary full" type="submit">${won(total)} 결제하기</button>
        </div>
      </div>
    </form>`;

  $('#orderForm').addEventListener('input', () => { $('#formError').hidden = true; });
  $('#orderForm').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target;
    const bad = [...f.elements].find(el => el.willValidate && !el.checkValidity());
    if (bad) {
      const label = bad.name === 'agree' ? '결제 동의에 체크해주세요.' :
        bad.name === 'phone' && bad.value ? '연락처 형식을 확인해주세요.' :
        `${bad.closest('label').firstChild.textContent.trim()}을(를) 입력해주세요.`;
      $('#formError').textContent = label; $('#formError').hidden = false; bad.focus(); return;
    }
    const btn = f.querySelector('[type=submit]');
    const label = btn.textContent;
    btn.disabled = true; btn.textContent = '결제창 여는 중…';
    const data = Object.fromEntries(new FormData(f));
    try {
      const { url } = await startCheckout({
        items: items.map(({ id, color, size, qty }) => ({ id, color, size, qty })),
        shipping: { name: data.name, phone: data.phone, address: data.address, address2: data.address2, memo: data.memo },
        agree: data.agree === 'on',
      });
      try { sessionStorage.setItem(PENDING_KEY, JSON.stringify({ fromCart })); } catch {}
      location.href = url;
    } catch (err) {
      $('#formError').textContent = err.message; $('#formError').hidden = false;
      btn.disabled = false; btn.textContent = label;
    }
  });

  $('#checkoutDialog').showModal();
}

/* ---------- 1:1 문의 ---------- */
const INQUIRY_TYPES = ['상품 문의', '주문/배송', '교환/반품', '기타'];
const INQUIRY_MAX = 1000;

// 문의 접수: Vercel 서버 함수(api/inquiry.js)가 Resend로 관리자 메일과 고객 접수 안내 메일을 보냅니다.
// 사이트와 함수를 다른 곳에 배포했다면 전체 주소로 바꾸세요. 예) 'https://k-jhong.vercel.app/api/inquiry'
const INQUIRY_ENDPOINT = '/api/inquiry';

async function submitInquiry(data) {
  let res;
  try {
    res = await fetch(INQUIRY_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  } catch {
    throw new Error('네트워크 연결을 확인하고 다시 시도해주세요.');
  }
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.ok) throw new Error(json?.error || '문의 접수 중 문제가 생겼어요. 잠시 후 다시 시도해주세요.');
  return json;
}

function openInquiry() {
  const body = $('#inquiryBody');
  body.innerHTML = `
    <h2 id="inquiryTitle">1:1 문의하기</h2>
    <p class="sub">궁금한 점을 남겨주시면 입력하신 이메일로 답변드려요.<br>평일 10:00–18:00, 영업일 기준 1–2일 내 답변</p>
    <form id="inquiryForm" novalidate>
      <fieldset>
        <legend>문의 유형</legend>
        <div class="types">${INQUIRY_TYPES.map((t, i) => `<label><input type="radio" name="type" value="${t}" ${i === 0 ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div>
      </fieldset>
      <div class="row">
        <label class="field"><span>이름 <em>*</em></span><input name="name" required autocomplete="name"></label>
        <label class="field"><span>이메일 <em>*</em></span><input name="email" type="email" required autocomplete="email" placeholder="답변 받을 이메일"></label>
      </div>
      <div class="row">
        <label class="field"><span>연락처</span><input name="phone" inputmode="tel" placeholder="010-0000-0000" pattern="01[0-9]-?[0-9]{3,4}-?[0-9]{4}" autocomplete="tel"></label>
        <label class="field"><span>주문번호</span><input name="orderNo" placeholder="주문 관련 문의 시 입력"></label>
      </div>
      <label class="field"><span>제목 <em>*</em></span><input name="title" required maxlength="80"></label>
      <label class="field"><span>문의 내용 <em>*</em></span>
        <textarea name="message" required maxlength="${INQUIRY_MAX}" placeholder="문의하실 내용을 자세히 적어주세요."></textarea>
        <span class="count" id="inquiryCount">0 / ${INQUIRY_MAX}</span>
      </label>
      <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
      <label class="agree"><input type="checkbox" name="agree" required> 문의 답변을 위해 이름, 이메일, 연락처를 수집·이용하는 데 동의합니다. (답변 완료 후 1년 보관)</label>
      <p class="hint" id="inquiryError" hidden></p>
      <button class="btn primary full" type="submit">문의 접수하기</button>
    </form>`;

  const form = $('#inquiryForm');
  const message = form.elements.message;
  form.addEventListener('input', () => {
    $('#inquiryError').hidden = true;
    $('#inquiryCount').textContent = `${message.value.length} / ${INQUIRY_MAX}`;
  });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const bad = [...form.elements].find(el => el.willValidate && !el.checkValidity());
    if (bad) {
      const label = bad.name === 'agree' ? '개인정보 수집·이용에 동의해주세요.' :
        bad.name === 'email' && bad.value ? '이메일 형식을 확인해주세요.' :
        bad.name === 'phone' ? '연락처 형식을 확인해주세요.' :
        `${bad.closest('label').querySelector('span').textContent.replace('*', '').trim()}을(를) 입력해주세요.`;
      $('#inquiryError').textContent = label; $('#inquiryError').hidden = false; bad.focus(); return;
    }
    const btn = form.querySelector('[type=submit]');
    btn.disabled = true; btn.textContent = '접수 중…';
    const data = Object.fromEntries(new FormData(form));
    let result;
    try {
      result = await submitInquiry(data);
    } catch (err) {
      $('#inquiryError').textContent = err.message; $('#inquiryError').hidden = false;
      btn.disabled = false; btn.textContent = '문의 접수하기'; return;
    }
    const { ticketNo, confirmationSent } = result;
    body.innerHTML = `
      <div class="done">
        <div class="check">✓</div>
        <h2>문의가 접수되었어요</h2>
        <p>접수번호 <b>${ticketNo}</b></p>
        <p>${esc(data.name)}님, [${esc(data.type)}] 문의가 정상적으로 접수되었습니다.<br>
          ${confirmationSent
            ? `접수 안내 메일을 <b>${esc(data.email)}</b>(으)로 보내드렸어요.<br><small>메일이 오지 않으면 스팸함을 확인해주세요.</small>`
            : `접수 안내 메일은 보내지 못했지만 문의는 정상 접수되었어요.<br>답변은 <b>${esc(data.email)}</b>(으)로 보내드릴게요.`}</p>
        <button class="btn primary" data-close>확인</button>
      </div>`;
  });

  $('#inquiryDialog').showModal();
  form.elements.name.focus();
}
document.querySelectorAll('[data-inquiry]').forEach(b => b.addEventListener('click', openInquiry));

/* ---------- 공통 ---------- */
document.querySelectorAll('dialog').forEach(dlg => {
  dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('[data-close]')) dlg.close(); });
});

let toastTimer;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 1800);
}

renderFilterControls();
renderGrid();
renderCart();
handleCheckoutReturn();
