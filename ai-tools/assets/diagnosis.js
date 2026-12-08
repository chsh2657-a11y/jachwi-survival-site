/* ==========================================================================
   1분 사업 자동화 낭비 시간 진단기 (5문항)
   - 모든 계산은 브라우저에서만 실행, 답은 서버로 보내지 않습니다.
   - 결과 화면에서 wellbuddy.store 얼리버드 번들로 연결합니다.
   ========================================================================== */
(function () {
  'use strict';

  var RATE_DEFAULT = 15000;   // 원/시간 (사용자가 바꿀 수 있음)
  var WEEKS = 48;             // 1년 근무 주 수(추정)

  /* 문항: tag 별로 낭비 분(주당)을 누적합니다. */
  var QUESTIONS = [
    {
      tag: 'docs',
      q: '하루 업무 중, 같은 내용을 다시 쓰거나 복사·붙여넣는 데 쓰는 시간은?',
      opts: [
        { v: 30,  t: '10분 미만' },
        { v: 100, t: '10~30분' },
        { v: 200, t: '30분~1시간' },
        { v: 350, t: '1시간 이상' }
      ]
    },
    {
      tag: 'docs',
      q: '견적서·보고서·상세페이지·리뷰 답글 같은 문서를 새로 쓰는 일은 얼마나 자주 있나요?',
      opts: [
        { v: 20,  t: '거의 없다' },
        { v: 60,  t: '월 1~2회' },
        { v: 150, t: '주 1~2회' },
        { v: 250, t: '거의 매일' }
      ]
    },
    {
      tag: 'money',
      q: '미수금·정산·증빙을 찾아보거나 장부와 맞춰 보는 데 드는 시간은?',
      opts: [
        { v: 10,  t: '거의 없다' },
        { v: 60,  t: '월 1회 30분' },
        { v: 120, t: '월 2~3회' },
        { v: 200, t: '매주 1시간 이상' }
      ]
    },
    {
      tag: 'ai',
      q: 'AI 도구를 켜 놓고 "뭘 시켜야 하지" 하다가 그냥 닫은 적은?',
      opts: [
        { v: 10,  t: '없다' },
        { v: 50,  t: '가끔' },
        { v: 110, t: '자주' },
        { v: 180, t: '거의 매번' }
      ]
    },
    {
      tag: 'system',
      q: '지난달에 했던 업무를 이번 달에 처음부터 다시 만드는 편인가요?',
      opts: [
        { v: 10,  t: '아니다, 템플릿이 있다' },
        { v: 50,  t: '일부만 그렇다' },
        { v: 110, t: '대부분 그렇다' },
        { v: 170, t: '거의 전부 새로 만든다' }
      ]
    }
  ];

  /* tag → 처방 */
  var RX = {
    docs: {
      title: '문서를 매번 처음부터 쓰는 시간',
      why: '견적·보고·상세페이지는 매번 새로 쓰는 글이 아니라, 형식이 정해진 문서입니다. 형식을 파일로 한 번 고정해 두면 첫 문장부터 다시 고민하지 않습니다.',
      skills: [
        { n: 'quote-maker', d: '견적서·작업 범위서 — 작업을 3개 이상으로 쪼개고 완료 기준·제외 항목을 붙입니다.' },
        { n: 'product-page', d: '상품 상세페이지 — 고객 상황 → 구성 → FAQ → 조건 순서로 씁니다.' },
        { n: 'weekly-report', d: '주간 업무보고 — 메모만 던지면 결론·숫자·막힌 것·다음 주로 나눠 씁니다.' }
      ]
    },
    money: {
      title: '돈이 걸린 일을 손으로 맞춰 보는 시간',
      why: '미수금과 정산은 매달 같은 순서로 반복됩니다. 문구와 계산 순서를 정해 두면, 기억이 아니라 순서대로 처리하게 됩니다.',
      skills: [
        { n: 'dunning', d: '미수금 독촉 — 결제일 +1·+7·+15일 3단계. 감정 없이 날짜로 압박합니다.' },
        { n: 'price-margin', d: '마진·본전가 — 부가세와 수수료를 넣은 실제 순이익과 ±10% 민감도.' },
        { n: 'tax-ready', d: '증빙 정리표 — 매출·매입·빠진 증빙과 세무사에게 넘길 질문 목록.' }
      ]
    },
    ai: {
      title: 'AI를 켜 놓고도 시작하지 못하는 시간',
      why: '빈 화면에서 시작하는 게 문제입니다. 부르는 말("주간보고 써줘")만 정해 두면, 클로드가 규칙과 예시를 꺼내 씁니다.',
      skills: [
        { n: 'weekly-report', d: '주간 업무보고 — 첫 문장이 결론이 되게 만드는 규칙이 들어 있습니다.' },
        { n: 'inquiry-reply', d: '문의 답변 — 유형·긴급도 분류와 답변 초안, 내부 처리 메모까지.' },
        { n: 'meeting-tasks', d: '회의록 → 할 일 — 결정/미결정/할 일을 담당·기한과 함께 분리합니다.' }
      ]
    },
    system: {
      title: '같은 일을 매달 처음부터 다시 만드는 습관',
      why: '업무를 파일로 남기지 않아서 생기는 낭비입니다. 스킬과 CLAUDE.md 템플릿은 "내 사업 정보 + 내 규칙"을 클로드가 기억하게 만듭니다.',
      skills: [
        { n: 'content-calendar', d: '콘텐츠 캘린더 — 재료 10개를 뽑아 주별 표와 채널 재활용까지.' },
        { n: 'meeting-tasks', d: '회의록 → 할 일 — 다음 회의 안건까지 남겨 두 달 뒤에도 이어집니다.' },
        { n: 'humanize-kr', d: 'AI 티 걷어내기 — 사실은 그대로 두고 문장 습관만 고칩니다.' }
      ]
    }
  };
  var TAG_LABEL = { docs: '문서·콘텐츠 쓰기', money: '돈·정산', ai: 'AI 활용', system: '업무 구조' };

  var answers = new Array(QUESTIONS.length).fill(null);
  var quizEl = document.getElementById('waste-quiz');
  var resultEl = document.getElementById('waste-result');
  var submitEl = document.getElementById('waste-submit');
  var resetEl = document.getElementById('waste-reset');
  var pText = document.getElementById('waste-progress-text');
  var pFill = document.getElementById('waste-progress-fill');
  if (!quizEl || !resultEl || !submitEl) return;

  /* -------------------------------- 카운터 -------------------------------- */
  var AC = 'https://abacus.jasoncameron.dev';
  var NS = 'bogad-ai-tools';
  function hit(key) {
    try { fetch(AC + '/hit/' + NS + '/' + key, { cache: 'no-store' }).catch(function () {}); } catch (e) {}
  }

  /* -------------------------------- 퀴즈 렌더 -------------------------------- */
  function nf(n) { return new Intl.NumberFormat('ko-KR').format(Math.round(n)); }

  function render() {
    var html = '';
    QUESTIONS.forEach(function (item, qi) {
      html += '<div class="wq" data-q="' + qi + '">' +
        '<div class="wq-head"><span class="wq-n">' + (qi + 1) + '</span><p>' + item.q + '</p></div>' +
        '<div class="wq-opts" role="radiogroup" aria-label="' + item.q + '">';
      item.opts.forEach(function (o, oi) {
        html += '<button type="button" class="wopt" role="radio" aria-checked="false" data-q="' + qi + '" data-o="' + oi + '">' + o.t + '</button>';
      });
      html += '</div></div>';
    });
    quizEl.innerHTML = html;
    quizEl.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('.wopt') : null;
      if (!btn) return;
      var qi = +btn.getAttribute('data-q'), oi = +btn.getAttribute('data-o');
      answers[qi] = oi;
      Array.prototype.forEach.call(quizEl.querySelectorAll('.wopt[data-q="' + qi + '"]'), function (b) {
        var on = b === btn;
        b.classList.toggle('on', on);
        b.setAttribute('aria-checked', on ? 'true' : 'false');
      });
      if (qi === 0) hit('diag_start');
      updateProgress();
    });
  }

  function answered() { return answers.filter(function (a) { return a !== null; }).length; }

  function updateProgress() {
    var n = answered();
    pText.textContent = n + ' / ' + QUESTIONS.length;
    pFill.style.width = (n / QUESTIONS.length * 100) + '%';
    var ready = n === QUESTIONS.length;
    submitEl.disabled = !ready;
    submitEl.setAttribute('aria-disabled', ready ? 'false' : 'true');
    submitEl.textContent = ready ? '진단 결과 보기' : '모두 답하면 결과가 나옵니다 (' + n + '/5)';
  }

  /* -------------------------------- 계산 -------------------------------- */
  function compute() {
    var weeklyMin = 0, byTag = { docs: 0, money: 0, ai: 0, system: 0 };
    QUESTIONS.forEach(function (item, qi) {
      var oi = answers[qi];
      if (oi === null) return;
      var v = item.opts[oi].v;
      weeklyMin += v;
      byTag[item.tag] += v;
    });
    var weeklyH = weeklyMin / 60;
    var monthlyH = weeklyH * (52 / 12);
    var yearlyH = weeklyH * WEEKS;
    var ranked = Object.keys(byTag).sort(function (a, b) { return byTag[b] - byTag[a]; });
    return {
      weeklyMin: weeklyMin, weeklyH: weeklyH, monthlyH: monthlyH, yearlyH: yearlyH,
      byTag: byTag, ranked: ranked, max: byTag[ranked[0]] || 1
    };
  }

  function level(h) {
    if (h < 3) return { t: '낭비가 적은 편입니다', c: 'mint' };
    if (h < 6) return { t: '주 3~6시간이 새고 있습니다', c: 'amber' };
    if (h < 10) return { t: '주 6~10시간이 새고 있습니다', c: 'amber' };
    return { t: '주 10시간 이상이 새고 있습니다', c: 'red' };
  }

  function fmtH(h) {
    return (Math.round(h * 10) / 10).toLocaleString('ko-KR');
  }

  /* -------------------------------- 결과 -------------------------------- */
  function showResult() {
    var r = compute();
    var lv = level(r.weeklyH);
    var top = r.ranked[0], second = r.ranked[1];
    var rate = RATE_DEFAULT;

    var rxTop = RX[top];
    var rxSecond = RX[second];

    var bars = r.ranked.map(function (t) {
      var w = Math.round((r.byTag[t] / r.max) * 100);
      return '<div class="wbar"><span class="wbar-l">' + TAG_LABEL[t] + '</span>' +
        '<span class="wbar-t"><i style="width:' + w + '%"></i></span>' +
        '<span class="wbar-v">' + fmtH(r.byTag[t] / 60) + 'h</span></div>';
    }).join('');

    var skillsHtml = rxTop.skills.map(function (s) {
      return '<li><b>' + s.n + '</b><span>' + s.d + '</span></li>';
    }).join('');

    var secondHtml = rxSecond.skills.slice(0, 2).map(function (s) {
      return '<li><b>' + s.n + '</b><span>' + s.d + '</span></li>';
    }).join('');

    resultEl.innerHTML =
      '<div class="wres-head">' +
        '<span class="wres-kicker">진단 결과</span>' +
        '<h3>반복 업무에 주 <em class="' + lv.c + '">' + fmtH(r.weeklyH) + '시간</em>을 쓰고 있습니다</h3>' +
        '<p class="wres-sub">' + lv.t + ' · 한 달 약 ' + fmtH(r.monthlyH) + '시간 · 1년 약 ' + nf(r.yearlyH) + '시간(근무 ' + WEEKS + '주 기준)</p>' +
      '</div>' +
      '<div class="wres-grid">' +
        '<div class="result"><div class="label">1년치로 환산하면</div>' +
          '<div class="value amber" id="wres-money">' + nf(r.yearlyH * rate) + '원</div>' +
          '<div class="desc">시급 <input id="wres-rate" type="number" min="0" step="1000" value="' + rate + '" inputmode="numeric" aria-label="내 시급"> 원 기준 · 직접 고쳐 보세요</div>' +
        '</div>' +
        '<div class="result"><div class="label">가장 크게 새는 곳</div>' +
          '<div class="value mint" style="font-size:18px">' + TAG_LABEL[top] + '</div>' +
          '<div class="desc">' + fmtH(r.byTag[top] / 60) + '시간/주 · 5문항 답 기준</div>' +
        '</div>' +
      '</div>' +
      '<div class="wbars">' + bars + '</div>' +
      '<h4 class="rx-title">당신에게 딱 맞는 해결책</h4>' +
      '<div class="rx">' +
        '<div class="rx-head"><span class="rx-badge">처방 1</span><h4>' + rxTop.title + '</h4></div>' +
        '<p class="rx-why">' + rxTop.why + '</p>' +
        '<ul class="rx-list">' + skillsHtml + '</ul>' +
        '<div class="rx-head" style="margin-top:16px"><span class="rx-badge ghost">처방 2</span><h4>' + rxSecond.title + '</h4></div>' +
        '<ul class="rx-list">' + secondHtml + '</ul>' +
      '</div>' +
      '<div class="wbundle">' +
        '<span class="wbundle-badge">12/20 마감 얼리버드 · 정가 38,000원</span>' +
        '<h4>위 처방을 그대로 담은 합본 팩</h4>' +
        '<p class="wbundle-name">클로드 스킬 12종 + AI 업무자동화 실전 키트</p>' +
        '<ul class="wbundle-list">' +
          '<li>스킬 12종(SKILL.md) + 설치 없이 쓰는 프롬프트 12종</li>' +
          '<li>CLAUDE.md 템플릿 + 설치 가이드 PDF 11쪽</li>' +
          '<li>AI 업무자동화 실전 키트 PDF 12쪽 — 마진 공식·독촉 문구 8종·7일 실행 플랜</li>' +
          '<li>구매 후 7일 내 <b>1회 비대면 세팅 AS</b> (카톡/메일 캡처 1회)</li>' +
        '</ul>' +
        '<div class="wbundle-foot">' +
          '<div class="wbundle-price"><b>19,900원</b><s>38,000원</s></div>' +
          '<a class="btn btn-primary js-shop" href="https://wellbuddy.store/" target="_blank" rel="noopener" data-src="diag_bundle">얼리버드 번들 받기 ↗</a>' +
        '</div>' +
        '<a class="wbundle-free" href="/jachwi-survival-site/claude-skills/#free">돈 내기 전에 무료 스킬 3종 결과부터 보기 →</a>' +
      '</div>' +
      '<p class="panel-note">※ 답을 기준으로 계산한 참고용 추정입니다. 실제 시간은 업무 방식에 따라 다릅니다. 진단 결과와 답은 서버로 전송되지 않고, 이 브라우저에서만 계산됩니다.</p>' +
      '<div class="btn-row" style="margin-top:12px">' +
        '<button class="btn-sm" type="button" id="wres-copy">결과 요약 복사</button>' +
        '<button class="btn-sm" type="button" id="wres-again">다시 진단하기</button>' +
      '</div>';

    resultEl.hidden = false;
    hit('diag_done');

    var rateEl = document.getElementById('wres-rate');
    var moneyEl = document.getElementById('wres-money');
    if (rateEl) {
      rateEl.addEventListener('input', function () {
        var v = parseFloat(String(rateEl.value).replace(/,/g, ''));
        if (!isFinite(v) || v < 0) v = 0;
        moneyEl.textContent = nf(r.yearlyH * v) + '원';
      });
    }
    var copyEl = document.getElementById('wres-copy');
    if (copyEl) {
      copyEl.addEventListener('click', function () {
        var txt = '[내 반복 업무 진단]\n' +
          '주 ' + fmtH(r.weeklyH) + '시간 · 한 달 ' + fmtH(r.monthlyH) + '시간 · 1년 ' + nf(r.yearlyH) + '시간\n' +
          '가장 크게 새는 곳: ' + TAG_LABEL[top] + ' (' + fmtH(r.byTag[top] / 60) + '시간/주)\n' +
          '처방: ' + rxTop.skills.map(function (s) { return s.n; }).join(', ') + '\n' +
          '해결책: 클로드 스킬 12종 + AI 업무자동화 실전 키트 얼리버드 번들 19,900원 (12/20까지) https://wellbuddy.store/';
        if (navigator.clipboard && window.isSecureContext) {
          navigator.clipboard.writeText(txt).catch(function () {});
        }
      });
    }
    var againEl = document.getElementById('wres-again');
    if (againEl) {
      againEl.addEventListener('click', function () {
        reset();
        quizEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    resultEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function reset() {
    answers = new Array(QUESTIONS.length).fill(null);
    Array.prototype.forEach.call(quizEl.querySelectorAll('.wopt'), function (b) {
      b.classList.remove('on');
      b.setAttribute('aria-checked', 'false');
    });
    resultEl.hidden = true;
    resultEl.innerHTML = '';
    updateProgress();
  }

  submitEl.addEventListener('click', function () {
    if (answered() < QUESTIONS.length) return;
    showResult();
  });
  if (resetEl) resetEl.addEventListener('click', reset);

  render();
  updateProgress();
})();
