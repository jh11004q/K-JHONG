// 상품 데이터. 실제 판매 상품으로 교체해서 사용하세요.
// colors: [이름, 갑피색, 포인트색, 밑창색]
const CATEGORIES = ['전체', '러닝', '농구', '라이프스타일', '트레킹', '테니스'];
const SIZES = [220, 230, 240, 250, 260, 270, 280, 290];

const PRODUCTS = [
  { id: 1, name: '에어로 런 3', brand: 'AEROSTRIDE', category: '러닝', price: 139000, sale: 119000, rating: 4.8, reviews: 412, popular: 98, added: '2026-11-20',
    sizes: [230, 240, 250, 260, 270, 280], colors: [['화이트/블루', '#f4f5f7', '#2f6bff', '#ffffff'], ['블랙', '#1d1f24', '#ff5a36', '#2b2d33']],
    desc: '가벼운 메쉬 갑피와 반발력 높은 폼 미드솔로 장거리 러닝에도 편안합니다.' },
  { id: 2, name: '템포 플렉스', brand: 'AEROSTRIDE', category: '러닝', price: 99000, rating: 4.5, reviews: 210, popular: 81, added: '2026-09-02',
    sizes: [220, 230, 240, 250, 260, 270], colors: [['민트', '#bdebd9', '#0f8a64', '#ffffff'], ['라벤더', '#d9d2f7', '#6a4fd8', '#ffffff']],
    desc: '유연한 아웃솔로 가볍게 달리는 데일리 러닝화.' },
  { id: 3, name: '코트 킹 하이', brand: 'KOBALT', category: '농구', price: 189000, rating: 4.7, reviews: 158, popular: 90, added: '2026-10-15',
    sizes: [250, 260, 270, 280, 290], colors: [['레드/블랙', '#d7263d', '#111111', '#f1f1f1'], ['로얄 블루', '#1f3fae', '#ffffff', '#f1f1f1']],
    desc: '발목을 단단히 잡아주는 하이탑 구조와 쿠셔닝으로 코트 위 순발력을 높여줍니다.' },
  { id: 4, name: '덩크 스트리트 로우', brand: 'KOBALT', category: '라이프스타일', price: 129000, sale: 99000, rating: 4.6, reviews: 530, popular: 95, added: '2026-07-11',
    sizes: [230, 240, 250, 260, 270, 280], colors: [['판다', '#ffffff', '#1b1b1b', '#ffffff'], ['세이지', '#e8eedf', '#7d9a6a', '#ffffff']],
    desc: '어떤 옷에도 잘 어울리는 클래식 로우탑 스니커즈.' },
  { id: 5, name: '노르딕 트레일 GTX', brand: 'NORDWALK', category: '트레킹', price: 219000, rating: 4.9, reviews: 96, popular: 77, added: '2026-11-28',
    sizes: [240, 250, 260, 270, 280, 290], colors: [['올리브', '#5d6b3a', '#e0a526', '#3a3a3a'], ['차콜', '#3c4048', '#ff7b2b', '#262626']],
    desc: '방수 멤브레인과 접지력 높은 러그 아웃솔로 비 오는 산길도 안심.' },
  { id: 6, name: '써밋 하이커', brand: 'NORDWALK', category: '트레킹', price: 169000, sale: 149000, rating: 4.4, reviews: 67, popular: 60, added: '2026-08-19',
    sizes: [230, 240, 250, 260, 270, 280], colors: [['샌드', '#d8c3a0', '#7a5230', '#4a3b2c']],
    desc: '가벼운 무게와 안정적인 착화감의 데이 하이킹용 트레킹화.' },
  { id: 7, name: '에이스 코트 프로', brand: 'PIVOT', category: '테니스', price: 159000, rating: 4.6, reviews: 120, popular: 72, added: '2026-10-30',
    sizes: [230, 240, 250, 260, 270, 280], colors: [['화이트/그린', '#ffffff', '#1f9e55', '#e6e6e6'], ['화이트/네이비', '#ffffff', '#1c2b5a', '#e6e6e6']],
    desc: '측면 지지력을 강화해 빠른 방향 전환에도 흔들림이 없습니다.' },
  { id: 8, name: '베이스라인 라이트', brand: 'PIVOT', category: '테니스', price: 89000, rating: 4.2, reviews: 44, popular: 50, added: '2026-06-03',
    sizes: [220, 230, 240, 250, 260], colors: [['핑크', '#ffd6de', '#e0457b', '#ffffff']],
    desc: '입문자를 위한 가볍고 편안한 테니스화.' },
  { id: 9, name: '시티 캔버스 클래식', brand: 'URBANFEET', category: '라이프스타일', price: 69000, rating: 4.5, reviews: 880, popular: 93, added: '2026-03-14',
    sizes: [220, 230, 240, 250, 260, 270, 280, 290], colors: [['아이보리', '#f3ecdc', '#2a2a2a', '#f8f4ea'], ['블랙', '#222222', '#ffffff', '#f8f4ea'], ['버건디', '#7a1f2b', '#ffffff', '#f8f4ea']],
    desc: '매일 신기 좋은 캔버스 스니커즈. 데일리룩의 기본.' },
  { id: 10, name: '클라우드 슬립온', brand: 'URBANFEET', category: '라이프스타일', price: 79000, sale: 59000, rating: 4.3, reviews: 301, popular: 70, added: '2026-11-05',
    sizes: [220, 230, 240, 250, 260, 270], colors: [['그레이', '#b9bec7', '#5a606b', '#ffffff'], ['베이지', '#e6d7bf', '#9b7b52', '#ffffff']],
    desc: '끈 없이 쉽게 신고 벗는 니트 슬립온.' },
  { id: 11, name: '에어로 레이서 카본', brand: 'AEROSTRIDE', category: '러닝', price: 289000, rating: 4.9, reviews: 75, popular: 88, added: '2026-12-01',
    sizes: [240, 250, 260, 270, 280], colors: [['볼트', '#e6ff3b', '#121212', '#ffffff']],
    desc: '카본 플레이트를 적용한 레이싱화. 기록 단축을 위한 선택.' },
  { id: 12, name: '스카이 점프 미드', brand: 'KOBALT', category: '농구', price: 149000, sale: 129000, rating: 4.5, reviews: 140, popular: 74, added: '2026-09-25',
    sizes: [250, 260, 270, 280, 290], colors: [['화이트/오렌지', '#ffffff', '#ff7a1a', '#3a3a3a'], ['블랙/퍼플', '#1b1b1f', '#8a4dff', '#3a3a3a']],
    desc: '미드컷 디자인으로 가동성과 지지력의 균형을 맞췄습니다.' }
];

// 색상 값으로 운동화 일러스트(SVG)를 만듭니다. 실제 상품 사진이 있으면 <img>로 바꿔 쓰세요.
function shoeSVG(color, high = false) {
  const [, upper, accent, sole] = color;
  const collar = high ? 'M58 40 C60 22 80 18 96 22 L102 58' : 'M60 58 C66 46 84 44 100 52';
  const body = high
    ? 'M30 100 C30 78 44 66 58 60 L58 40 C70 30 92 28 100 40 L108 74 C130 80 162 86 178 96 C186 100 188 108 186 114 L32 114 Z'
    : 'M30 100 C30 82 44 66 60 58 C74 52 92 50 100 52 L112 76 C134 82 162 86 178 96 C186 100 188 108 186 114 L32 114 Z';
  return `<svg viewBox="0 0 210 140" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <ellipse cx="108" cy="128" rx="84" ry="6" fill="rgba(0,0,0,.08)"/>
    <path d="${body}" fill="${upper}" stroke="rgba(0,0,0,.18)" stroke-width="1.5"/>
    <path d="M26 112 L190 112 C192 118 190 124 184 124 L34 124 C26 124 24 118 26 112 Z" fill="${sole}" stroke="rgba(0,0,0,.18)" stroke-width="1.5"/>
    <path d="M70 100 C100 96 130 84 160 92" fill="none" stroke="${accent}" stroke-width="7" stroke-linecap="round"/>
    <path d="${collar}" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="2"/>
    <g stroke="${accent}" stroke-width="3" stroke-linecap="round">
      <line x1="104" y1="62" x2="116" y2="58"/><line x1="110" y1="70" x2="122" y2="66"/><line x1="116" y1="78" x2="128" y2="74"/>
    </g>
    <circle cx="44" cy="96" r="4" fill="${accent}"/>
  </svg>`;
}

// 서버 함수(api/checkout.js)도 같은 상품 데이터로 가격을 계산합니다. 브라우저에서는 이 줄이 무시됩니다.
if (typeof module !== 'undefined' && module.exports) module.exports = { PRODUCTS, SIZES };
