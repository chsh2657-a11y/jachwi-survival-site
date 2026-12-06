/* ==========================================================================
   업무 자동화 도구함 — app.js
   모든 계산·생성은 브라우저에서만 실행됩니다. (외부 전송 없음)
   ========================================================================== */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var nf = new Intl.NumberFormat('ko-KR');

  function won(v) {
    if (!isFinite(v)) return '—';
    return nf.format(Math.round(v)) + '원';
  }
  function num(v) {
    var n = parseFloat(String(v).replace(/,/g, ''));
    return isFinite(n) ? n : 0;
  }
  function pct(v) {
    if (!isFinite(v)) return '—';
    return (Math.round(v * 10) / 10).toLocaleString('ko-KR') + '%';
  }

  /* ---------------------------------- toast ---------------------------------- */
  var toastTimer;
  function toast(msg) {
    var t = $('#toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 1900);
  }

  function copyText(text) {
    if (!text) { toast('복사할 내용이 없습니다'); return; }
    var done = function () { toast('복사했습니다 — 붙여넣기 하세요'); };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text, done); });
    } else {
      fallbackCopy(text, done);
    }
  }
  function fallbackCopy(text, done) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); done(); }
    catch (e) { toast('복사에 실패했습니다. 직접 선택해 주세요.'); }
    document.body.removeChild(ta);
  }

  /* ------------------------------ anonymous counter ------------------------------ */
  var AC = 'https://abacus.jasoncameron.dev';
  var NS = 'bogad-ai-tools';
  function counterHit(key) {
    try {
      fetch(AC + '/hit/' + NS + '/' + encodeURIComponent(key), { cache: 'no-store', keepalive: true })
        .catch(function () { /* 측정 실패는 페이지 동작에 영향 없음 */ });
    } catch (e) { /* noop */ }
  }
  function counterGet(key) {
    return fetch(AC + '/get/' + NS + '/' + encodeURIComponent(key), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (d) { return Number(d && d.value) || 0; })
      .catch(function () { return 0; });
  }

  /* --------------------------------- nav / spy --------------------------------- */
  function initNav() {
    var links = $$('.nav a');
    var sections = links.map(function (a) { return $(a.getAttribute('href')); }).filter(Boolean);
    if (!('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (a) {
          a.classList.toggle('active', a.getAttribute('href') === '#' + en.target.id);
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
    sections.forEach(function (s) { io.observe(s); });
  }

  /* ==========================================================================
     TOOL 01 — 업무 프롬프트 생성기 (4 업종 × 5 업무 = 20)
     ========================================================================== */
  var IND_LABEL = { biz: '1인 사업자', seller: '온라인 셀러', free: '프리랜서', worker: '직장인' };
  var TASK_LABEL = { quote: '견적서·제안서', dunning: '미수금·입금 안내', cs: '고객 응대', seo: '블로그 SEO', excel: '엑셀 자동화' };

  function head(role, situation, request) {
    return '[역할] ' + role + '\n[상황] ' + situation + '\n[요청] ' + request + '\n';
  }
  function memoBlock(memo) {
    return '\n[추가 맥락] ' + (memo ? memo : '없음 (위 입력 정보를 기준으로 작성)') + '\n';
  }

  var PROMPTS = {
    /* ---------------------------- 1인 사업자 ---------------------------- */
    'biz|quote': function (memo) {
      return head(
        '너는 1인 사업체를 10년 운영한 영업·견적 담당자다. 고객이 "비싸다"고 느끼지 않으면서 마진을 지키는 견적 구조를 짜는 데 능하다.',
        '나는 소규모 사업체를 혼자 운영한다. 아래 조건으로 고객에게 보낼 견적서를 만들어야 한다.',
        '아래 항목을 모두 만들어라.\n1) 고객이 3초에 이해하는 한 줄 제안 문장\n2) 항목별 견적 표(항목명 / 상세 내용 / 수량 / 단가 / 금액)\n3) 공급가액·부가세·총액\n4) 포함 범위와 제외 범위(추가 비용이 발생하는 조건 명시)\n5) 결제 조건(계약금·잔금 비율과 시점, 입금 기한)\n6) 견적 유효기간\n7) 고객이 물을 만한 질문 3개와 답변'
      ) +
      '\n[입력 정보]\n- 사업체·서비스명: [ ]\n- 고객사·담당자: [ ]\n- 납품·작업 내용: [ ]\n- 수량·규모: [ ]\n- 원가 또는 최소 수용 단가: [ ]\n- 희망 총액: [ ]\n- 작업 기간: [ ]\n' +
      '\n[작성 규칙]\n1) 원가와 희망 총액이 비어 있으면 금액을 임의로 확정하지 말고 [ ]로 남겨라.\n2) "최고", "업계 1위" 같은 근거 없는 표현은 쓰지 마라.\n3) 고객이 비교하기 쉽게 항목을 5~8개로 쪼개라.\n4) 존댓말, 간결한 실무 문체. 이모지와 과장 금지.\n' +
      '\n[출력 형식] 견적 표는 마크다운 표로. 마지막에 메일 본문으로 바로 보낼 수 있는 300자 이내 요약을 한 번 더 정리하라.' +
      memoBlock(memo);
    },
    'biz|dunning': function (memo) {
      return head(
        '너는 1인 사업체의 정산 담당자다. 관계를 해치지 않으면서도 기한을 분명히 하는 독촉 문구를 쓰는 데 능하다.',
        '거래처에서 납품 대금이 아직 입금되지 않아 독촉 메일과 문자를 보내려 한다.',
        '아래를 만들어라.\n1) 메일 제목 3안(정중 / 중립 / 단호)\n2) 메일 본문(인사 → 사실관계 → 요청 → 다음 단계 안내 → 마무리)\n3) 문자용 90자 이내 버전\n4) 상대가 "다음 주에 주겠다"고 답했을 때 보낼 확인 회신 1개'
      ) +
      '\n[입력 정보]\n- 거래처명: [ ]\n- 청구 건명: [ ]\n- 미입금 금액: [ ]원\n- 청구일·경과일: [ ]\n- 계약상 입금 기한: [ ]\n- 보내는 사람·연락처: [ ]\n' +
      '\n[작성 규칙]\n1) 감정적 표현·비난·협박은 금지. 사실과 요청만 쓴다.\n2) 금액과 날짜는 입력값만 사용하고 임의로 만들지 마라.\n3) 법적 효력이 있는 내용증명처럼 쓰지 말고, 필요하면 "정식 절차 검토" 수준으로만 언급하라.\n4) 존댓말. 상대가 이미 입금했을 가능성도 한 줄로 남겨라.\n' +
      memoBlock(memo);
    },
    'biz|cs': function (memo) {
      return head(
        '너는 소상공인의 고객 응대 담당자다. 화난 고객을 진정시키면서도 과도한 보상을 약속하지 않는 답변을 쓴다.',
        '아래 고객 문의에 답변해야 한다. 감정이 섞여 있거나 환불·보상을 요구하는 상황일 수 있다.',
        '아래를 만들어라.\n1) 답변 초안(첫 문장에서 사과 또는 공감, 마지막에 다음 행동 명시)\n2) 고객이 추가로 물을 만한 질문 3개와 예상 답변\n3) 보상 범위 제안 2단계(최소 / 최대, 비용 부담 표시)\n4) 전화로 바꿔야 하는 상황인지 판단과 그 이유'
      ) +
      '\n[입력 정보]\n- 고객이 한 말(원문): [ ]\n- 실제 상황·원인: [ ]\n- 우리가 할 수 있는 조치: [ ]\n- 환불·교환 규정: [ ]\n' +
      '\n[작성 규칙]\n1) 확인되지 않은 원인을 단정하지 마라. 모르면 "확인 중"이라고 쓴다.\n2) 규정에 없는 보상을 임의로 약속하지 마라.\n3) 300자 이내로 짧게. 존댓말, 이모지 금지.\n4) 고객을 탓하는 표현("고객님께서 잘못"), 책임 회피 표현("규정상 어쩔 수 없습니다")은 쓰지 마라.\n' +
      memoBlock(memo);
    },
    'biz|seo': function (memo) {
      return head(
        '너는 지역 소상공인 블로그를 운영해 검색 유입을 만드는 SEO 콘텐츠 작가다. 광고 문구가 아니라 실제로 검색하는 사람의 질문에 답하는 글을 쓴다.',
        '내 가게·서비스로 유입될 수 있는 블로그 글을 써야 한다. 네이버와 구글에서 모두 검색될 수 있게 구성하라.',
        '아래를 만들어라.\n1) 검색 의도가 다른 제목 5개(정보형 2, 비교형 2, 지역·구매형 1)\n2) 그중 가장 승산 있는 제목 1개 추천과 이유\n3) 글 개요(소제목 6~8개)\n4) 본문 초안 1,200자 이상(첫 100자 안에 핵심 답)\n5) 함께 넣을 이미지 설명 3장(촬영 지시문)\n6) FAQ 3개(검색 질문 형태)\n7) 메타 설명 80자'
      ) +
      '\n[입력 정보]\n- 업종·가게명: [ ]\n- 지역: [ ]\n- 주력 상품·서비스: [ ]\n- 가격대: [ ]\n- 다른 곳과 다른 점(사실만): [ ]\n- 타깃 고객: [ ]\n' +
      '\n[작성 규칙]\n1) 확인되지 않은 수치·후기·수상 경력은 만들지 마라. 필요하면 [ ]로 남겨라.\n2) 키워드를 억지로 반복하지 말고 소제목에 자연스럽게 넣어라.\n3) "최고", "1위" 같은 표현 금지.\n' +
      memoBlock(memo);
    },
    'biz|excel': function (memo) {
      return head(
        '너는 엑셀 자동화를 전문으로 하는 실무 컨설턴트다. 함수를 나열하는 대신, 실제 셀 구조에 맞춰 복사해 붙일 수 있는 수식을 준다.',
        '매출·지출·미수금을 엑셀로 정리하려 한다. 지금은 손으로 입력하고 있어 시간이 많이 걸린다.',
        '아래를 만들어라.\n1) 시트 구조 설계(시트 이름, 열 이름, 각 열의 데이터 형식)\n2) 입력 시트와 집계 시트를 분리하는 이유와 연결 방법\n3) 필요한 수식 5~8개(셀 주소 포함, 복사 가능한 형태)\n4) 미입금 건을 자동으로 표시하는 조건부 서식 규칙\n5) 월별 요약을 만드는 피벗테이블 또는 SUMIFS 예시\n6) 초보자가 자주 깨뜨리는 부분 3가지와 예방법'
      ) +
      '\n[입력 정보]\n- 관리하려는 항목: [ ]\n- 현재 시트 구조(있으면): [ ]\n- 사용하는 엑셀 버전: [ ]\n- 함께 쓰는 도구(구글시트 등): [ ]\n' +
      '\n[작성 규칙]\n1) 존재하지 않는 함수를 만들지 마라. 엑셀 2019 이상 기준 함수만 사용하라.\n2) 수식은 코드 블록으로, 한국어 엑셀 함수명과 영문 함수명을 함께 표기하라(예: SUMIFS / SUMIFS).\n3) 각 수식이 무슨 일을 하는지 한 줄로 설명하라.\n' +
      memoBlock(memo);
    },

    /* ---------------------------- 온라인 셀러 ---------------------------- */
    'seller|quote': function (memo) {
      return head(
        '너는 온라인 셀러의 B2B 도매 영업 담당자다. 소량 구매 고객과 도매 고객을 동시에 만족시키는 수량별 단가표를 만든다.',
        '기업·단체 구매나 도매 문의에 보낼 견적서가 필요하다.',
        '아래를 만들어라.\n1) 수량 구간별 단가표(1~9개 / 10~49개 / 50~99개 / 100개 이상)\n2) 구간별 마진율 계산(원가 입력 시)\n3) 배송비·포장비 조건\n4) 도매 최소 주문 수량과 결제 조건\n5) 재고·납기 안내 문구\n6) 견적 메일 본문(300자)'
      ) +
      '\n[입력 정보]\n- 상품명·규격: [ ]\n- 소비자가: [ ]\n- 원가: [ ]\n- 현재 도매가(있으면): [ ]\n- 재고 수량: [ ]\n- 배송 방식과 비용: [ ]\n' +
      '\n[작성 규칙]\n1) 단가는 원가와 목표 마진을 역산해 제안하되, 입력값이 없으면 [ ]로 남겨라.\n2) 수량이 늘수록 단가가 내려가는 구조를 유지하되 마진이 0 이하가 되는 구간은 표시하라.\n3) 부가세 포함/별도 여부를 명확히 표기하라.\n' +
      memoBlock(memo);
    },
    'seller|dunning': function (memo) {
      return head(
        '너는 온라인 셀러의 정산 담당자다. 플랫폼 정산 지연, 도매 거래처 후불 미수금, 재고 대금 미지급을 정리한다.',
        '도매·후불 거래처에서 입금이 늦어지고 있다. 관계를 유지하면서 입금 기한을 명확히 해야 한다.',
        '아래를 만들어라.\n1) 상황별 문구 3개(정중한 확인 / 기한 지정 독촉 / 최종 통지)\n2) 각 문구의 메일 제목\n3) 문자용 80자 버전\n4) 앞으로 같은 일이 반복되지 않게 할 거래 조건 개선안 3가지(선금 비율, 담보, 정산 주기)\n5) 미수금 발생 시 확인해야 할 증빙 목록'
      ) +
      '\n[입력 정보]\n- 거래처명: [ ]\n- 미수금액: [ ]원\n- 거래 시작일·경과일: [ ]\n- 약속한 입금일: [ ]\n- 과거 연체 이력: [ ]\n' +
      '\n[작성 규칙]\n1) 금액·날짜는 입력값만 사용하라.\n2) 협박·비방 금지, 사실과 요청만.\n3) 존댓말, 300자 이내.\n' +
      memoBlock(memo);
    },
    'seller|cs': function (memo) {
      return head(
        '너는 온라인 셀러의 CS 담당자다. 배송 지연, 파손, 교환·반품, 리뷰 대응을 규정 안에서 처리하면서 재구매를 남기는 답변을 쓴다.',
        '아래 고객 문의에 답해야 한다. 플랫폼 규정과 실제 처리 가능한 범위를 벗어나지 않아야 한다.',
        '아래를 만들어라.\n1) 답변 초안(사과 → 원인 → 조치 → 일정)\n2) 고객이 요구할 수 있는 추가 조치 3가지와 각각의 비용·규정상 가능 여부\n3) 교환·반품을 유도할지, 부분 환불로 끝낼지 판단과 이유\n4) 같은 문의가 반복될 때 상세페이지에 추가할 안내 문구\n5) 리뷰에 남긴 경우의 공개 답변(짧게)'
      ) +
      '\n[입력 정보]\n- 고객 문의 원문: [ ]\n- 주문 상품·금액: [ ]\n- 실제 배송 상태: [ ]\n- 교환·반품 규정: [ ]\n- 사용한 플랫폼: [ ]\n' +
      '\n[작성 규칙]\n1) 확인되지 않은 배송 사고를 인정하지 마라. 택배사 확인 절차를 먼저 안내하라.\n2) 플랫폼 규정에 없는 보상을 약속하지 마라.\n3) 300자 이내, 존댓말, 이모지 금지.\n' +
      memoBlock(memo);
    },
    'seller|seo': function (memo) {
      return head(
        '너는 상품 검색 유입을 만드는 이커머스 콘텐츠 작성자다. 상세페이지와 블로그 글이 같은 상품을 서로 다른 검색 의도로 잡도록 설계한다.',
        '내 상품을 검색으로 찾아오게 만들 콘텐츠가 필요하다. 상세페이지 문구와 블로그 글을 함께 만들어라.',
        '아래를 만들어라.\n1) 핵심 키워드 10개(구매형 5, 정보형 5)와 월간 검색 수요 추정 근거\n2) 상세페이지 상단 3줄 카피(문제 → 해결 → 근거)\n3) 상세페이지 섹션 구성 7개(제목 + 넣을 내용)\n4) 블로그 글 제목 5개와 개요 1개\n5) 구매 전환을 막는 의심 3가지와 반박 문구\n6) 이미지에 넣을 문구 5개'
      ) +
      '\n[입력 정보]\n- 상품명: [ ]\n- 가격: [ ]\n- 핵심 기능·소재·규격: [ ]\n- 타깃 고객: [ ]\n- 경쟁 상품과 다른 점(사실만): [ ]\n' +
      '\n[작성 규칙]\n1) 성분·인증·수치를 임의로 만들지 마라. 모르면 [ ]로 남겨라.\n2) "국내 1위", "완벽", "100%" 같은 절대 표현 금지.\n3) 실제로 검색할 법한 말투로 써라. 광고 문체보다 구매자가 궁금해하는 순서로.\n' +
      memoBlock(memo);
    },
    'seller|excel': function (memo) {
      return head(
        '너는 셀러 정산을 엑셀로 자동화하는 실무자다. 주문·정산·반품 데이터를 붙여 넣으면 순이익이 나오는 구조를 만든다.',
        '플랫폼에서 내려받은 주문·정산 엑셀이 여러 개다. 이를 합쳐 상품별 마진을 보고 싶다.',
        '아래를 만들어라.\n1) 시트 구조(주문 원본 / 정산 원본 / 반품 / 상품별 집계)\n2) 원본 데이터를 합치는 방법(파워쿼리 또는 수식 중 쉬운 쪽 추천)\n3) 상품별 순이익 계산 수식(판매가 − 수수료 − 배송비 − 광고비 − 원가)\n4) 반품·취소를 반영하는 방법\n5) 월별·상품별 요약 피벗 구성\n6) 자주 틀리는 부분 3가지'
      ) +
      '\n[입력 정보]\n- 사용 플랫폼: [ ]\n- 내려받는 파일 형식: [ ]\n- 상품 수: [ ]\n- 엑셀 버전: [ ]\n' +
      '\n[작성 규칙]\n1) 실제 함수만 사용하고, 수식은 그대로 붙일 수 있게 셀 주소와 함께 제시하라.\n2) 플랫폼마다 수수료 계산 기준이 다르므로 가정을 명시하라.\n3) 초보자도 따라 할 수 있게 순서대로 설명하라.\n' +
      memoBlock(memo);
    },

    /* ---------------------------- 프리랜서 ---------------------------- */
    'free|quote': function (memo) {
      return head(
        '너는 프리랜서 외주 계약을 다수 진행한 기획자다. 범위가 늘어나도 손해 보지 않는 견적·제안서를 쓴다.',
        '외주 프로젝트 제안서와 견적을 보내야 한다. 상대는 여러 곳을 비교하고 있다.',
        '아래를 만들어라.\n1) 첫 문장 제안(상대의 문제를 한 문장으로 정의)\n2) 작업 범위(포함 / 제외) 표\n3) 작업 단계와 일정(주 단위)\n4) 산출물 목록과 형식\n5) 견적(옵션 3단계: 기본 / 표준 / 확장)과 각 단계의 차이\n6) 수정 횟수와 추가 작업 단가\n7) 결제 조건(선금·중도금·잔금)과 지연 시 조항\n8) 내 경험을 근거로 한 신뢰 문장 2개(사실만)'
      ) +
      '\n[입력 정보]\n- 프로젝트명: [ ]\n- 클라이언트: [ ]\n- 요구사항: [ ]\n- 내 실제 수행 가능 범위: [ ]\n- 희망 금액·기간: [ ]\n- 포트폴리오 근거: [ ]\n' +
      '\n[작성 규칙]\n1) 범위가 모호한 요구는 "별도 견적"으로 분리하라.\n2) 경력·성과를 과장하지 말고 입력된 사실만 써라.\n3) 존댓말, 실무 문체, 1,000자 내외.\n' +
      memoBlock(memo);
    },
    'free|dunning': function (memo) {
      return head(
        '너는 프리랜서 외주비 수금을 정리하는 실무자다. 클라이언트와의 관계를 유지하면서도 미지급 대금을 받아내는 문구를 쓴다.',
        '납품을 마쳤는데 외주비 입금이 늦어지고 있다. 검수 완료 여부와 무관하게 청구 근거는 분명하다.',
        '아래를 만들어라.\n1) 1차 정중 안내 메일\n2) 2차 기한 지정 독촉 메일(3영업일)\n3) 3차 최종 통지(법적 절차 예고, 7일)\n4) 각 단계별 문자 버전\n5) "검수 이슈가 있다"고 회피할 때 대응 문구\n6) 지금 정리해 둬야 할 증빙 목록(계약서, 납품 확인, 대화 기록 등)'
      ) +
      '\n[입력 정보]\n- 클라이언트: [ ]\n- 프로젝트명: [ ]\n- 금액: [ ]원\n- 납품일·경과일: [ ]\n- 계약상 지급일: [ ]\n- 검수 완료 여부: [ ]\n' +
      '\n[작성 규칙]\n1) 사실관계를 먼저 쓰고 요청을 뒤에 써라.\n2) 감정·비난 금지. "바쁘신 건 이해합니다" 같은 과한 양보도 빼라.\n3) 법률 자문처럼 단정하지 말고 절차 검토 수준으로 표현하라.\n' +
      memoBlock(memo);
    },
    'free|cs': function (memo) {
      return head(
        '너는 프리랜서를 대신해 클라이언트 응대를 정리하는 매니저다. 범위 밖 요청과 무리한 수정을 정중하게 선을 그으며 처리한다.',
        '클라이언트가 계약 범위를 넘는 수정·추가 작업을 요청하고 있다. 거절하되 관계는 유지해야 한다.',
        '아래를 만들어라.\n1) 답변 초안(요청 이해 → 현재 범위 확인 → 선택지 2개 제시)\n2) 선택지 A: 이번엔 무상 1회, 대신 다음 수정 유료\n3) 선택지 B: 추가 견적(금액·기간 산정 근거)\n4) 상대가 화를 냈을 때 보낼 후속 문구\n5) 앞으로 반복되지 않게 계약서에 넣을 문장 2개'
      ) +
      '\n[입력 정보]\n- 클라이언트: [ ]\n- 원래 계약 범위: [ ]\n- 추가 요청 내용: [ ]\n- 이미 진행한 수정 횟수: [ ]\n- 추가 작업 예상 시간: [ ]\n' +
      '\n[작성 규칙]\n1) 감정적으로 읽히는 표현("그건 계약에 없습니다") 대신 사실과 선택지를 써라.\n2) 무상으로 해 주는 범위를 명확히 숫자로 표시하라.\n3) 300자 이내, 존댓말.\n' +
      memoBlock(memo);
    },
    'free|seo': function (memo) {
      return head(
        '너는 프리랜서 전문성을 검색 유입으로 바꾸는 글쓰기 코치다. 포트폴리오로 이어지는 전문 글을 쓴다.',
        '내 전문 분야로 잠재 고객이 검색해 들어오는 글을 써야 한다. 조회수가 아니라 문의로 이어지는 것이 목표다.',
        '아래를 만들어라.\n1) 검색 의도별 제목 5개(문제 해결형 3, 비교형 1, 사례형 1)\n2) 추천 제목 1개와 이유\n3) 글 개요(도입 → 문제 → 판단 기준 → 실제 적용 → 마무리)\n4) 본문 초안 1,500자(전문 용어는 한 번씩 풀어서)\n5) 글 끝에 넣을 자연스러운 상담 유도 문장 2개\n6) FAQ 3개와 구조화 데이터용 질문·답'
      ) +
      '\n[입력 정보]\n- 전문 분야: [ ]\n- 주요 고객: [ ]\n- 내가 자주 받는 질문: [ ]\n- 실제 작업 사례(익명화): [ ]\n- 블로그 플랫폼: [ ]\n' +
      '\n[작성 규칙]\n1) 실제 사례처럼 보이는 가짜 후기·수치를 만들지 마라.\n2) 전문 용어만 나열하지 말고, 고객이 겪는 증상으로 설명하라.\n3) "무조건", "100%" 같은 표현 금지.\n' +
      memoBlock(memo);
    },
    'free|excel': function (memo) {
      return head(
        '너는 프리랜서의 시간·수익 관리를 엑셀로 자동화하는 컨설턴트다. 프로젝트별 실질 시급을 계산해 가격을 조정하게 만든다.',
        '프로젝트별 작업 시간과 수익을 기록해, 어떤 일이 남는 일인지 판단하고 싶다.',
        '아래를 만들어라.\n1) 시트 구조(작업일지 / 프로젝트 / 월 요약)\n2) 작업일지 입력 항목과 드롭다운 목록\n3) 프로젝트별 총 작업시간·수익·실질 시급 계산 수식\n4) 수정·미팅 시간을 포함하는 방법\n5) 월별 수익 요약과 상위 프로젝트 표시\n6) 다음 견적에 반영할 판단 기준 3가지'
      ) +
      '\n[입력 정보]\n- 기록할 프로젝트 수: [ ]\n- 청구 방식(시간제·건당·월정액): [ ]\n- 사용 엑셀 버전: [ ]\n' +
      '\n[작성 규칙]\n1) 실제 엑셀 함수만 사용하고 셀 주소와 함께 제시하라.\n2) 시간 입력은 시:분 형식으로 다루고, 계산 오류가 나기 쉬운 지점을 짚어라.\n3) 표는 마크다운으로, 수식은 복사 가능한 코드 블록으로.\n' +
      memoBlock(memo);
    },

    /* ---------------------------- 직장인 ---------------------------- */
    'worker|quote': function (memo) {
      return head(
        '너는 구매·예산 담당 실무자다. 여러 업체 견적을 같은 기준으로 비교하고, 의사결정자가 바로 승인할 수 있는 비교표를 만든다.',
        '업체 3곳의 견적을 받아 비교표와 승인 요청 문서를 만들어야 한다.',
        '아래를 만들어라.\n1) 비교 기준 7개(가격, 포함 범위, 일정, 유지보수, 보증, 결제 조건, 리스크)\n2) 업체별 비교표(A/B/C 열)\n3) 가격만 보면 안 되는 이유 2가지\n4) 추천안과 근거(수치 포함)\n5) 결재용 1페이지 요약(배경 → 비교 → 추천 → 예산)\n6) 추가 확인이 필요한 질문 목록'
      ) +
      '\n[입력 정보]\n- 구매·용역 내용: [ ]\n- 예산: [ ]\n- 업체별 견적: [ ]\n- 납기: [ ]\n- 내부 승인 규정: [ ]\n' +
      '\n[작성 규칙]\n1) 견적에 없는 내용을 추정해 채우지 말고 [ ]로 남겨라.\n2) 특정 업체를 편들지 말고 기준별로 평가하라.\n3) 보고서 문체, 개조식과 서술형을 적절히 섞어라.\n' +
      memoBlock(memo);
    },
    'worker|dunning': function (memo) {
      return head(
        '너는 회사 정산·지급 업무를 맡은 실무자다. 협력사 지급 지연을 사내 승인 라인과 함께 정리하고, 협력사에는 책임 소재를 흐리지 않고 안내한다.',
        '협력사 대금 지급이 늦어지고 있다. 사내 보고와 협력사 안내를 동시에 준비해야 한다.',
        '아래를 만들어라.\n1) 협력사에 보낼 안내 메일(지연 사실 → 사유 범위 → 새 지급 예정일 → 사과)\n2) 사내 결재용 지급 요청 요약(3문장)\n3) 지급이 또 밀릴 경우 보낼 후속 문구\n4) 협력사가 항의할 때 응대 포인트 3가지\n5) 재발 방지를 위한 사내 프로세스 개선안 2가지'
      ) +
      '\n[입력 정보]\n- 협력사명: [ ]\n- 지급 건·금액: [ ]\n- 원래 지급일·경과일: [ ]\n- 지연 사유(공유 가능 범위): [ ]\n- 새 예정일: [ ]\n' +
      '\n[작성 규칙]\n1) 확인되지 않은 사내 사정을 협력사에 노출하지 마라.\n2) 책임을 개인에게 돌리는 표현 금지.\n3) 존댓말, 300자 이내. 사내 문서는 개조식.\n' +
      memoBlock(memo);
    },
    'worker|cs': function (memo) {
      return head(
        '너는 고객지원팀의 시니어 상담원이다. 반복 문의를 줄이면서도 고객이 이해하는 답변을 쓴다.',
        '아래 고객 문의에 답변해야 한다. 제품·서비스 사양과 정책을 벗어난 약속은 할 수 없다.',
        '아래를 만들어라.\n1) 답변 초안(핵심 답 먼저 → 설명 → 다음 단계)\n2) 고객이 이해 못 했을 때 다시 설명하는 쉬운 버전\n3) 관련 도움말 문서 제목 2개 제안\n4) 같은 문의가 반복된다면 개선할 FAQ 항목 1개(질문+답)\n5) 상담원이 말하면 안 되는 표현 3가지'
      ) +
      '\n[입력 정보]\n- 고객 문의: [ ]\n- 제품·서비스: [ ]\n- 관련 정책·약관: [ ]\n- 처리 가능한 조치: [ ]\n' +
      '\n[작성 규칙]\n1) 사양·정책에 없는 내용은 "확인 후 안내"로 처리하라.\n2) 250자 이내, 존댓말.\n3) 전문 용어는 풀어서, 한 문장에 한 가지만.\n' +
      memoBlock(memo);
    },
    'worker|seo': function (memo) {
      return head(
        '너는 B2B 콘텐츠 마케터다. 사내 블로그·뉴스레터 글로 검색 유입과 리드를 만든다.',
        '회사 블로그에 올릴 글을 써야 한다. 영업 자료보다 검색에서 먼저 발견되는 것이 목표다.',
        '아래를 만들어라.\n1) 검색 의도별 제목 5개(업계 문제, 방법론, 비교, 사례, 도입 가이드)\n2) 추천 제목과 이유\n3) 개요(리드 문단 → 3~5개 소제목 → 결론)\n4) 본문 초안 1,500자(전문성 있게, 광고성 최소화)\n5) 중간에 넣을 데이터·통계가 필요한 지점 3곳(어떤 통계가 필요한지만 표시)\n6) CTA 문장 2개(자료 다운로드·상담)\n7) 메타 제목·설명'
      ) +
      '\n[입력 정보]\n- 회사·제품: [ ]\n- 타깃 독자(직무): [ ]\n- 핵심 메시지: [ ]\n- 보유 자료·사례: [ ]\n- 피해야 할 경쟁사 언급: [ ]\n' +
      '\n[작성 규칙]\n1) 통계 수치를 지어내지 말고, 필요한 통계의 종류만 제안하라.\n2) 과장·최상급 표현 금지.\n3) 사내 검수자가 바로 승인할 수 있는 톤으로.\n' +
      memoBlock(memo);
    },
    'worker|excel': function (memo) {
      return head(
        '너는 보고용 엑셀을 자주 만드는 사무자동화 실무자다. 원본 데이터를 건드리지 않고 요약 보고서를 자동 갱신하는 구조를 만든다.',
        '매주·매월 같은 보고서를 손으로 만들고 있다. 원본을 붙여 넣으면 요약이 자동으로 바뀌게 하고 싶다.',
        '아래를 만들어라.\n1) 시트 구조(원본 / 계산 / 보고서)\n2) 원본 데이터를 표로 지정하는 방법과 이유\n3) 부서별·기간별 집계 수식(SUMIFS 등)\n4) 증감률·목표 대비 달성률 수식\n5) 보고서 시트에 자동으로 채우는 방법\n6) 데이터가 늘어도 수식이 깨지지 않게 하는 방법(표 확장, 동적 범위)\n7) 오류 값(#N/A, #DIV/0!) 처리법'
      ) +
      '\n[입력 정보]\n- 보고 항목: [ ]\n- 원본 데이터 형식: [ ]\n- 보고 주기: [ ]\n- 엑셀 버전: [ ]\n' +
      '\n[작성 규칙]\n1) 실제 함수만 사용하고 셀 주소와 함께 제시하라.\n2) "매크로를 쓰면 됩니다"로 끝내지 말고, 함수만으로 되는 방법을 먼저 제시하라.\n3) 단계별로 초보자가 따라 할 수 있게 써라.\n' +
      memoBlock(memo);
    }
  };

  var lastPrompt = '';

  function initPrompts() {
    var ind = $('#p-industry'), task = $('#p-task'), memo = $('#p-memo');
    var out = $('#p-result'), tag = $('#p-tag');
    if (!ind || !task) return;

    function render() {
      var key = ind.value + '|' + task.value;
      var fn = PROMPTS[key];
      if (!fn) return;
      var text = fn((memo.value || '').trim());
      lastPrompt = text;
      tag.textContent = IND_LABEL[ind.value] + ' · ' + TASK_LABEL[task.value];
      out.innerHTML = '';
      var pre = document.createElement('pre');
      pre.textContent = text;
      out.appendChild(pre);
    }

    $('#p-generate').addEventListener('click', render);
    $('#p-copy').addEventListener('click', function () {
      if (!lastPrompt) { toast('먼저 프롬프트를 만들어 주세요'); return; }
      copyText(lastPrompt);
    });
    $('#p-random').addEventListener('click', function () {
      var inds = Object.keys(IND_LABEL), tasks = Object.keys(TASK_LABEL);
      ind.value = inds[Math.floor(Math.random() * inds.length)];
      task.value = tasks[Math.floor(Math.random() * tasks.length)];
      render();
    });
    ind.addEventListener('change', render);
    task.addEventListener('change', render);
  }

  /* ==========================================================================
     TOOL 02 — 마진·손익분기 계산기
     ========================================================================== */
  function initMargin() {
    var root = $('#margin');
    if (!root) return;
    var el = {
      price: $('#m-price'), cost: $('#m-cost'), fee: $('#m-fee'), ship: $('#m-ship'),
      ad: $('#m-ad'), vat: $('#m-vat'), target: $('#m-target'), fixed: $('#m-fixed')
    };
    var out = {
      profit: $('#r-profit'), margin: $('#r-margin'), daily: $('#r-daily'), bep: $('#r-bep'),
      detail: $('#m-detail'), bar: $('#comp-bar'), legend: $('#comp-legend'),
      total: $('#comp-total'), warn: $('#m-warn'), dDaily: $('#d-daily'), dBep: $('#d-bep')
    };
    var state = null;

    function calc() {
      var price = num(el.price.value);
      var cost = num(el.cost.value);
      var feeRate = Math.min(Math.max(num(el.fee.value), 0), 100) / 100;
      var ship = num(el.ship.value);
      var ad = num(el.ad.value);
      var vatIncluded = el.vat.value === 'included';
      var target = num(el.target.value);
      var fixed = num(el.fixed.value);
      var vat = vatIncluded ? price / 11 : 0;
      var supply = price - vat;
      var fee = price * feeRate;
      var profit = supply - cost - fee - ship - ad;
      var margin = supply > 0 ? (profit / supply) * 100 : 0;
      var monthlyQty = profit > 0 ? Math.ceil(target / profit) : Infinity;
      var dailyQty = profit > 0 ? Math.ceil(target / (profit * 30)) : Infinity;
      var bepQty = profit > 0 ? Math.ceil(fixed / profit) : Infinity;
      var totalCost = cost + fee + ship + ad + Math.max(vat, 0);
      var minPrice = null;
      if (vatIncluded) {
        var denom = (1 / 1.1) - feeRate;
        if (denom > 0) minPrice = (cost + ship + ad) / denom;
      } else if (1 - feeRate > 0) {
        minPrice = (cost + ship + ad) / (1 - feeRate);
      }
      state = { price: price, cost: cost, feeRate: feeRate, ship: ship, ad: ad, vatIncluded: vatIncluded,
        vat: vat, supply: supply, fee: fee, profit: profit, margin: margin,
        monthlyQty: monthlyQty, dailyQty: dailyQty, bepQty: bepQty, totalCost: totalCost,
        minPrice: minPrice, target: target, fixed: fixed };
      paint();
    }

    function seg(cls, val, total) {
      var w = total > 0 ? Math.max((val / total) * 100, 0) : 0;
      if (w <= 0) return '';
      return '<span class="' + cls + '" style="width:' + w.toFixed(2) + '%"></span>';
    }

    function paint() {
      var s = state;
      if (!s) return;
      var negative = s.profit <= 0 && s.price > 0;

      out.profit.textContent = won(s.profit);
      out.profit.className = 'value ' + (s.profit < 0 ? 'red' : 'mint');
      out.margin.textContent = pct(s.margin);
      out.margin.className = 'value ' + (s.margin < 0 ? 'red' : '');
      out.daily.textContent = isFinite(s.dailyQty) ? nf.format(s.dailyQty) + '개' : '—';
      out.bep.textContent = s.fixed > 0 ? (isFinite(s.bepQty) ? nf.format(s.bepQty) + '개' : '—') : '해당 없음';
      out.dDaily.textContent = isFinite(s.monthlyQty)
        ? '월 ' + nf.format(s.monthlyQty) + '개 판매 필요'
        : '순이익이 0 이하라 계산할 수 없습니다';
      out.dBep.textContent = s.fixed > 0
        ? '월 고정비 ' + won(s.fixed) + ' 회수 기준'
        : '월 고정비를 입력하면 계산됩니다';

      /* 구성 막대 */
      var items = [
        ['c-cost', '원가', s.cost],
        ['c-fee', '수수료', s.fee],
        ['c-ship', '배송비', s.ship],
        ['c-ad', '광고비', s.ad],
        ['c-vat', '부가세', s.vat]
      ];
      if (s.profit >= 0) items.push(['c-profit', '순이익', s.profit]);
      else items.push(['c-loss', '손실', -s.profit]);
      var total = items.reduce(function (a, b) { return a + Math.max(b[2], 0); }, 0);
      out.bar.innerHTML = items.map(function (it) { return seg(it[0], Math.max(it[2], 0), total); }).join('');
      out.legend.innerHTML = items.filter(function (it) { return it[2] > 0; }).map(function (it) {
        return '<span><i class="' + it[0] + '"></i>' + it[1] + ' ' + won(it[2]) + '</span>';
      }).join('');
      out.total.textContent = won(s.price);

      /* 상세 */
      var rows = [];
      if (s.vatIncluded) {
        rows.push('공급가액 <b>' + won(s.supply) + '</b> (판매가에서 부가세 ' + won(s.vat) + ' 제외)');
      } else {
        rows.push('공급가액 <b>' + won(s.supply) + '</b> (부가세 별도)');
      }
      rows.push('플랫폼 수수료 <b>' + won(s.fee) + '</b> (결제액의 ' + pct(s.feeRate * 100) + ')');
      rows.push('원가 <b>' + won(s.cost) + '</b> · 배송비 <b>' + won(s.ship) + '</b> · 광고비 <b>' + won(s.ad) + '</b>');
      rows.push('총비용 <b>' + won(s.totalCost) + '</b>');
      if (s.minPrice) rows.push('본전 판매가(순이익 0) <b>' + won(s.minPrice) + '</b> — 이 가격 아래로는 팔수록 손해');
      if (s.target > 0 && isFinite(s.monthlyQty)) rows.push('목표 월 순수익 ' + won(s.target) + ' → 월 <b>' + nf.format(s.monthlyQty) + '개</b> 필요');
      out.detail.innerHTML = rows.join('<br>');

      if (negative && s.price > 0) {
        out.warn.classList.add('show');
        out.warn.innerHTML = '⚠️ 이 조건에서는 <b>한 개 팔 때마다 ' + won(Math.abs(s.profit)) + '씩 손해</b>입니다. ' +
          (s.minPrice ? '본전 판매가는 ' + won(s.minPrice) + '입니다. 판매가를 올리거나 수수료·배송비·광고비를 줄이세요.' : '수수료율이 100%에 가까워 계산이 불가능합니다. 수수료율을 확인하세요.');
      } else {
        out.warn.classList.remove('show');
        out.warn.innerHTML = '';
      }
    }

    $$('input, select', root).forEach(function (i) { i.addEventListener('input', calc); i.addEventListener('change', calc); });
    $$('.preset', root).forEach(function (p) {
      p.addEventListener('click', function () {
        el.fee.value = p.getAttribute('data-fee');
        calc();
        toast(p.textContent + ' 수수료율 적용');
      });
    });
    $('#m-reset').addEventListener('click', function () {
      el.price.value = 29900; el.cost.value = 12000; el.fee.value = 10.8;
      el.ship.value = 3000; el.ad.value = 1000; el.vat.value = 'included';
      el.target.value = 3000000; el.fixed.value = 0;
      calc();
      toast('초기값으로 되돌렸습니다');
    });
    $('#m-copy').addEventListener('click', function () {
      if (!state) return;
      var s = state;
      var txt = [
        '[마진 계산 결과]',
        '판매가 ' + won(s.price) + ' / 원가 ' + won(s.cost) + ' / 수수료 ' + pct(s.feeRate * 100) + ' / 배송 ' + won(s.ship) + ' / 광고 ' + won(s.ad),
        (s.vatIncluded ? '부가세 포함 → 공급가액 ' + won(s.supply) : '부가세 별도'),
        '건당 순이익 ' + won(s.profit) + ' (마진율 ' + pct(s.margin) + ')',
        '목표 월 순수익 ' + won(s.target) + ' → 하루 ' + (isFinite(s.dailyQty) ? nf.format(s.dailyQty) : '—') + '개',
        s.fixed > 0 ? '월 고정비 ' + won(s.fixed) + ' 손익분기 → 월 ' + (isFinite(s.bepQty) ? nf.format(s.bepQty) : '—') + '개' : '',
        s.minPrice ? '본전 판매가 ' + won(s.minPrice) : ''
      ].filter(Boolean).join('\n');
      copyText(txt);
    });

    calc();
  }

  /* ==========================================================================
     TOOL 03 — 정산 독촉 문구
     ========================================================================== */
  function initDunning() {
    var root = $('#dunning');
    if (!root) return;
    var el = {
      client: $('#d-client'), amount: $('#d-amount'), days: $('#d-days'),
      item: $('#d-item'), tone: $('#d-tone'), sender: $('#d-sender')
    };
    var mailBox = $('#d-mail'), smsBox = $('#d-sms');
    var mailMeta = $('#d-mail-meta'), smsMeta = $('#d-sms-meta');
    var last = { mail: '', sms: '' };

    function build() {
      var client = (el.client.value || '').trim() || '[거래처명]';
      var amount = won(num(el.amount.value));
      var days = Math.max(0, Math.round(num(el.days.value)));
      var item = (el.item.value || '').trim() || '납품·용역 대금';
      var sender = (el.sender.value || '').trim() || '[보내는 사람]';
      var tone = el.tone.value;
      var mail, sms, subject;

      if (tone === '1') {
        subject = '[' + client + '] ' + item + ' 결제 확인 요청드립니다 (D+' + days + ')';
        mail =
          '안녕하세요, ' + client + ' 담당자님.\n' + sender + '입니다.\n\n' +
          item + ' 관련하여 ' + amount + '의 입금이 아직 확인되지 않아 연락드립니다.\n\n' +
          '· 청구 금액: ' + amount + '\n' +
          '· 청구 건: ' + item + '\n' +
          '· 경과일: D+' + days + '일\n\n' +
          '이미 입금하셨다면 이 메일은 무시해 주시고, 확인되는 대로 회신 부탁드립니다.\n' +
          '입금 예정일만 알려주셔도 충분합니다. 업무에 협조해 주셔서 감사합니다.\n\n' +
          sender + ' 드림\n연락처: [ ]';
        sms = '[' + sender + '] ' + client + ' 담당자님, ' + item + ' ' + amount + ' 입금 확인 부탁드립니다. 이미 입금하셨다면 회신 부탁드려요. (D+' + days + ')';
      } else if (tone === '2') {
        subject = '[' + client + '] ' + item + ' 미결제 안내 및 입금 기한 요청 (D+' + days + ')';
        mail =
          client + ' 담당자님, 안녕하세요. ' + sender + '입니다.\n\n' +
          item + ' 대금 ' + amount + '이 청구일 기준 ' + days + '일 경과했으나 아직 입금이 확인되지 않아 다시 안내드립니다.\n\n' +
          '1. 청구 금액: ' + amount + '\n' +
          '2. 청구 건: ' + item + '\n' +
          '3. 경과일: D+' + days + '일\n' +
          '4. 요청 기한: 본 메일 수신 후 3영업일 이내\n\n' +
          '기한 내 입금이 어려운 사정이 있으시면 오늘까지 분납 일정이나 구체적인 입금 예정일을 회신해 주시기 바랍니다.\n' +
          '회신이 없을 경우 다음 단계로 정식 절차를 검토할 수 있다는 점 미리 양해 부탁드립니다.\n\n' +
          '확인 부탁드립니다. 감사합니다.\n\n' + sender + ' 드림\n연락처: [ ]';
        sms = '[' + sender + '] ' + client + ' 담당자님, ' + item + ' ' + amount + '이 D+' + days + '일 미입금 상태입니다. 3영업일 내 입금 또는 일정 회신 부탁드립니다. 회신이 없으면 정식 절차를 검토하겠습니다.';
      } else {
        subject = '[최종 통지] ' + client + ' ' + item + ' 미지급 대금 ' + amount + ' 지급 요청';
        mail =
          '수신: ' + client + ' 대표자 및 정산 담당자\n발신: ' + sender + '\n\n' +
          '1. 사실관계\n' +
          '· 거래 건: ' + item + '\n' +
          '· 청구 금액: ' + amount + '\n' +
          '· 상태: 미지급, 청구일 기준 D+' + days + '일 경과\n\n' +
          '2. 요청 사항\n' +
          '· 위 금액을 본 통지 수신일로부터 7일 이내에 지급해 주시기 바랍니다.\n\n' +
          '3. 미이행 시\n' +
          '· 위 기한 내 지급이 확인되지 않으면 지급명령 신청 등 법적 절차를 진행할 수 있으며, 이에 따른 비용과 지연이자를 함께 청구할 수 있습니다.\n\n' +
          '본 통지는 향후 절차를 위한 기록으로 남깁니다. 지급 또는 이행 계획을 문서로 회신해 주시기 바랍니다.\n\n' +
          sender + '\n연락처: [ ] / 이메일: [ ]';
        sms = '[최종통지] ' + client + ' ' + item + ' ' + amount + ' D+' + days + '. 7일 내 미지급 시 지급명령 등 법적 절차를 진행합니다. ' + sender;
      }

      last.mail = '제목: ' + subject + '\n\n' + mail;
      last.sms = sms;
      mailBox.innerHTML = '';
      var pre1 = document.createElement('pre');
      pre1.textContent = last.mail;
      mailBox.appendChild(pre1);
      smsBox.innerHTML = '';
      var pre2 = document.createElement('pre');
      pre2.textContent = sms;
      smsBox.appendChild(pre2);

      mailMeta.textContent = last.mail.length + '자';
      smsMeta.textContent = sms.length + '자' + (sms.length > 90 ? ' · 90자 초과 → LMS 발송' : '');
    }

    $('#d-generate').addEventListener('click', build);
    $('#d-copy-mail').addEventListener('click', function () {
      if (!last.mail) build();
      copyText(last.mail);
    });
    $('#d-copy-sms').addEventListener('click', function () {
      if (!last.sms) build();
      copyText(last.sms);
    });
    $$('input, select', root).forEach(function (i) {
      i.addEventListener('change', build);
    });
    build();
  }

  /* ==========================================================================
     TOOL 04 — 클로드 코드 진단
     ========================================================================== */
  var DIAG = [
    {
      tab: 'claude 명령 없음',
      title: '"claude: command not found" / "명령을 찾을 수 없습니다"',
      cause: '설치는 됐지만 npm 전역 설치 경로가 PATH에 없거나, 설치할 때와 다른 Node 버전(예: nvm)에서 실행 중일 때 생깁니다. 설치 직후 터미널을 안 껐다 켠 경우가 가장 흔합니다.',
      steps: [
        { t: '터미널을 완전히 종료했다가 새로 열고 다시 실행해 보세요. 창만 닫는 것으로는 PATH가 갱신되지 않을 수 있습니다.', cmds: ['claude --version'] },
        { t: '정말 설치되어 있는지 확인합니다.', cmds: ['npm ls -g --depth=0', 'npm root -g'] },
        { t: 'npm 전역 경로를 확인하고 PATH에 추가합니다. (macOS·Linux, zsh 기준)', cmds: ['npm config get prefix', 'echo \'export PATH="$(npm config get prefix)/bin:$PATH"\' >> ~/.zshrc', 'source ~/.zshrc', 'claude --version'] },
        { t: 'Windows PowerShell에서는 npm 전역 경로가 보통 %APPDATA%\\npm 입니다. 아래 실행 후 새 창을 엽니다.', cmds: ['setx PATH "%PATH%;%APPDATA%\\npm"'] },
        { t: '그래도 안 되면 재설치합니다(권한 오류가 나면 sudo를 쓰지 말고 아래 EACCES 항목을 먼저 보세요).', cmds: ['npm install -g @anthropic-ai/claude-code'] },
        { t: 'npm 대신 공식 네이티브 설치 스크립트를 쓸 수도 있습니다(공식 문서의 최신 명령 확인 권장).', cmds: ['curl -fsSL https://claude.ai/install.sh | bash'] }
      ]
    },
    {
      tab: 'node가 없음',
      title: '"node: command not found" / npm이 없습니다',
      cause: '클로드 코드는 Node.js 18 이상이 필요합니다. Node가 없거나 버전이 낮으면 설치가 실패합니다.',
      steps: [
        { t: '현재 버전을 확인합니다. v18 미만이면 업그레이드가 필요합니다.', cmds: ['node -v', 'npm -v'] },
        { t: 'macOS에서 Homebrew를 쓴다면:', cmds: ['brew install node'] },
        { t: '여러 버전을 오가야 한다면 nvm을 권장합니다. 설치 스크립트는 nvm GitHub README의 최신 명령을 사용하세요.', cmds: ['curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/master/install.sh | bash', 'nvm install --lts', 'nvm use --lts'] },
        { t: 'Ubuntu·Debian 계열:', cmds: ['curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -', 'sudo apt-get install -y nodejs'] },
        { t: 'Windows는 nodejs.org에서 LTS 설치 파일을 받아 "Add to PATH"가 체크되어 있는지 확인하세요. 설치 후 터미널을 새로 엽니다.', cmds: [] }
      ]
    },
    {
      tab: '권한 오류 EACCES',
      title: '"EACCES: permission denied" / sudo로만 설치됩니다',
      cause: 'npm 전역 폴더가 관리자 권한으로 만들어져 있어 일반 사용자로는 쓸 수 없는 상태입니다. sudo npm install -g는 임시로는 되지만 이후 권한 문제를 반복시킵니다.',
      steps: [
        { t: 'sudo를 붙이지 말고, 사용자 전용 전역 폴더를 만들어 PATH에 추가합니다. (macOS·Linux)', cmds: ['mkdir -p ~/.npm-global', 'npm config set prefix ~/.npm-global', 'echo \'export PATH="$HOME/.npm-global/bin:$PATH"\' >> ~/.zshrc', 'source ~/.zshrc'] },
        { t: '이제 sudo 없이 설치합니다.', cmds: ['npm install -g @anthropic-ai/claude-code', 'claude --version'] },
        { t: '이미 sudo로 설치해 꼬였다면, 이전 전역 폴더의 소유권을 사용자로 바꾸거나 nvm으로 Node를 새로 설치하는 편이 깔끔합니다.', cmds: ['ls -la "$(npm root -g)"'] }
      ]
    },
    {
      tab: 'API 키 오류 401',
      title: '"401 Unauthorized" / "invalid x-api-key"',
      cause: 'API 키가 없거나, 값이 잘못됐거나(공백·줄바꿈·따옴표), 크레딧이 없거나, 구독 로그인 대신 API 키를 쓰려다 생깁니다.',
      steps: [
        { t: 'Claude Pro/Max 구독을 쓰는 경우 API 키가 필요 없습니다. claude 실행 후 /login 으로 로그인하세요.', cmds: ['claude', '/login'] },
        { t: 'API 키를 쓰는 경우, 키를 환경변수로 지정합니다. 따옴표 없이, 앞뒤 공백 없이 넣으세요.', cmds: ['export ANTHROPIC_API_KEY=sk-ant-...', 'echo $ANTHROPIC_API_KEY | wc -c'] },
        { t: 'Windows PowerShell(현재 창에만 적용):', cmds: ['$env:ANTHROPIC_API_KEY="sk-ant-..."'] },
        { t: 'Windows에서 계속 쓰려면(새 창부터 적용):', cmds: ['setx ANTHROPIC_API_KEY "sk-ant-..."'] },
        { t: 'console.anthropic.com 에서 키가 활성 상태인지, 크레딧이 남아 있는지 확인하세요. 키를 새로 발급하면 이전 키는 그대로 살아 있으니, 쓰는 키가 맞는지 확인이 필요합니다.', cmds: [] },
        { t: '회사망·프록시 환경이라면 프록시 설정을 확인합니다.', cmds: ['echo $HTTPS_PROXY'] }
      ]
    },
    {
      tab: 'PowerShell 실행 오류',
      title: '"이 시스템에서 스크립트를 실행할 수 없으므로…"',
      cause: 'Windows 기본 실행 정책이 제한되어 있어 설치 스크립트(.ps1)가 차단된 상태입니다.',
      steps: [
        { t: '현재 사용자 범위에서만 실행 정책을 완화합니다(관리자 권한 불필요).', cmds: ['Set-ExecutionPolicy -Scope CurrentUser RemoteSigned'] },
        { t: '확인 창이 뜨면 Y를 입력하고 Enter. 그다음 설치를 다시 실행합니다.', cmds: ['irm https://claude.ai/install.ps1 | iex'] },
        { t: '정책을 바꾸고 싶지 않다면 Node를 설치한 뒤 npm으로 설치하는 방법이 있습니다.', cmds: ['npm install -g @anthropic-ai/claude-code'] },
        { t: 'WSL2(Ubuntu)를 쓰는 방법도 안정적입니다. WSL 안에서 Linux 설치 명령을 그대로 쓰면 됩니다.', cmds: ['wsl --install'] }
      ]
    },
    {
      tab: '예전 버전이 실행됨',
      title: '설치했는데 버전이 안 바뀌거나 예전 것이 실행됩니다',
      cause: '같은 이름의 실행 파일이 여러 경로에 있거나, 셸이 이전 경로를 캐시하고 있을 때 생깁니다.',
      steps: [
        { t: '셸의 명령 캐시를 지우고, 실제로 어떤 파일이 실행되는지 확인합니다.', cmds: ['hash -r', 'which -a claude'] },
        { t: '설치된 패키지와 버전을 확인합니다.', cmds: ['npm ls -g --depth=0 | grep claude', 'claude --version'] },
        { t: '중복 설치(예: Homebrew와 npm)가 있으면 하나를 제거한 뒤 최신으로 올립니다.', cmds: ['npm update -g @anthropic-ai/claude-code'] },
        { t: 'Claude Code 안에서 /doctor 를 실행하면 설치·인증·설정 상태를 점검해 줍니다.', cmds: ['claude doctor'] }
      ]
    },
    {
      tab: '응답 없음·타임아웃',
      title: '명령은 되는데 응답이 없거나 계속 끊깁니다',
      cause: '네트워크·프록시·방화벽 문제이거나, 대화가 너무 길어 컨텍스트가 가득 찬 경우가 많습니다.',
      steps: [
        { t: '상태 페이지에서 장애 여부를 먼저 확인하세요. (status.anthropic.com)', cmds: [] },
        { t: '프록시·VPN을 쓰는 환경이면 설정을 확인합니다.', cmds: ['echo $HTTPS_PROXY', 'curl -I https://api.anthropic.com'] },
        { t: '사내 방화벽이라면 api.anthropic.com(443) 허용이 필요합니다. 개인 핫스팟으로 바꿔 같은 증상인지 비교해 보세요.', cmds: [] },
        { t: '긴 대화에서 멈춘다면 컨텍스트를 줄입니다. Claude Code 안에서 /compact 를 쓰거나 새 세션을 시작하세요.', cmds: ['/compact', '/doctor'] }
      ]
    }
  ];

  function initDiag() {
    var tabs = $('#diag-tabs'), body = $('#diag-body');
    if (!tabs || !body) return;

    function show(i) {
      $$('.diag-tab', tabs).forEach(function (b, idx) {
        b.classList.toggle('active', idx === i);
        b.setAttribute('aria-selected', idx === i ? 'true' : 'false');
      });
      var d = DIAG[i];
      var html = '<h4>' + d.title + '</h4><p class="cause">' + d.cause + '</p>';
      d.steps.forEach(function (s, n) {
        html += '<div class="step"><span class="n">' + (n + 1) + '</span><div class="body"><p>' + s.t + '</p>';
        s.cmds.forEach(function (c, ci) {
          html += '<div class="code"><code>' + escapeHtml(c) + '</code><button type="button" data-copy="' + i + '-' + n + '-' + ci + '">복사</button></div>';
        });
        html += '</div></div>';
      });
      body.innerHTML = html;
      $$('button[data-copy]', body).forEach(function (b) {
        b.addEventListener('click', function () {
          var parts = b.getAttribute('data-copy').split('-').map(Number);
          copyText(DIAG[parts[0]].steps[parts[1]].cmds[parts[2]]);
        });
      });
    }

    DIAG.forEach(function (d, i) {
      var b = document.createElement('button');
      b.className = 'diag-tab';
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.textContent = d.tab;
      b.addEventListener('click', function () { show(i); });
      tabs.appendChild(b);
    });
    show(0);
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  /* ==========================================================================
     체크리스트
     ========================================================================== */
  var CHECKS = [
    { g: '기반 다지기', t: '업무용 계정과 데이터 설정 확인', d: '챗GPT 설정에서 모델 학습에 대화를 쓰는 옵션을 확인하고, 회사 규정과 맞는지 정하세요.' },
    { g: '기반 다지기', t: '반복 업무 10개를 적고 시간을 재기', d: '하루·주 단위로 실제 걸리는 시간을 분 단위로 적습니다. 기억이 아니라 기록이 기준입니다.' },
    { g: '기반 다지기', t: '자동화할 3개만 고르기', d: '주 2시간 이상 아끼는 것부터. 10개를 한꺼번에 하면 하나도 안 됩니다.' },
    { g: '설계하기', t: '프롬프트 템플릿 5개 만들기', d: '역할·맥락·출력 형식·예시를 포함해 한 번 만들고 계속 재사용합니다.' },
    { g: '설계하기', t: '입력 자료 규칙 정하기', d: '고객 이름·연락처는 마스킹, 파일 이름 규칙, 어떤 형식으로 넣을지 정합니다.' },
    { g: '설계하기', t: '출력 검수 규칙 정하기', d: '숫자는 다시 계산하고, 사실은 출처를 확인하고, 말투는 한 가지로 통일합니다.' },
    { g: '설계하기', t: 'GPTs·프로젝트로 템플릿 고정', d: '매번 설명하지 않도록 지침과 참고 파일을 저장해 둡니다.' },
    { g: '운영하기', t: '실행 트리거를 정하기', d: '매일 오전 9시, 월요일 오전처럼 시간을 캘린더에 고정합니다. 의지가 아니라 일정으로 돌립니다.' },
    { g: '운영하기', t: '연결 도구 검토하기', d: '손이 남으면 Zapier·Make·Google Apps Script·API 중 하나로 연결합니다.' },
    { g: '운영하기', t: '보안·개인정보 점검', d: '민감정보 입력 금지, 외부 공유 범위, 로그 보관 기간을 정하고 문서에 남깁니다.' },
    { g: '측정하기', t: '2주 시범 후 절감 시간 측정', d: '도입 전/후 소요 시간을 비교합니다. 줄지 않았으면 그 업무는 자동화 대상이 아닙니다.' },
    { g: '측정하기', t: '문서화해서 1장으로 정리', d: '다른 사람이(또는 3개월 뒤의 내가) 그대로 따라 할 수 있게 씁니다.' }
  ];

  function initChecklist() {
    var box = $('#checklist');
    if (!box) return;
    var KEY = 'bogad_ai_checklist_v1';
    var saved = {};
    try { saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { saved = {}; }

    var html = '', lastGroup = '';
    CHECKS.forEach(function (c, i) {
      if (c.g !== lastGroup) {
        html += '<div class="kicker" style="margin:' + (i === 0 ? '8px' : '18px') + ' 0 2px; font-size:11px; letter-spacing:.16em">' + c.g + '</div>';
        lastGroup = c.g;
      }
      html += '<label class="check-item"><input type="checkbox" data-i="' + i + '"' + (saved[i] ? ' checked' : '') + '>' +
        '<span class="txt"><b>' + c.t + '</b><span>' + c.d + '</span></span></label>';
    });
    box.innerHTML = '<div class="check-list">' + html + '</div>';

    function updateProgress() {
      var boxes = $$('input[type=checkbox]', box);
      var done = boxes.filter(function (b) { return b.checked; }).length;
      $('#progress-text').textContent = done + ' / ' + boxes.length;
      $('#progress-fill').style.width = (done / boxes.length * 100) + '%';
      try { localStorage.setItem(KEY, JSON.stringify(state(boxes))); } catch (e) {}
    }
    function state(boxes) {
      var o = {};
      boxes.forEach(function (b) { if (b.checked) o[b.getAttribute('data-i')] = 1; });
      return o;
    }
    box.addEventListener('change', updateProgress);
    $('#check-reset').addEventListener('click', function () {
      $$('input[type=checkbox]', box).forEach(function (b) { b.checked = false; });
      updateProgress();
      toast('체크를 초기화했습니다');
    });
    updateProgress();
  }

  /* ==========================================================================
     카운터 · 상점 클릭
     ========================================================================== */
  function initCounters() {
    counterHit('views');
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('.js-shop');
      if (!a) return;
      counterHit('shop_clicks');
    });
    counterGet('views').then(function (v) {
      if (v >= 30) {
        var el = $('#view-count');
        if (el) el.innerHTML = '누적 <b>' + nf.format(v) + '</b>회 열람';
      }
    });
  }

  /* ---------------------------------- boot ---------------------------------- */
  function boot() {
    initNav();
    initPrompts();
    initMargin();
    initDunning();
    initDiag();
    initChecklist();
    initCounters();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
