/* 칠갑농산 2027 서울푸드(SEOUL FOOD) 준비 대시보드 — app.js */
(function () {
  'use strict';

  window.__errors = [];
  window.addEventListener('error', function (e) {
    window.__errors.push('error: ' + String((e && e.message) || e));
  });
  window.addEventListener('unhandledrejection', function (e) {
    window.__errors.push('unhandledrejection: ' + String(e && e.reason));
  });

  var D = window.SF_DATA;
  if (!D) {
    document.body.insertAdjacentHTML('afterbegin', '<p style="padding:20px;color:#b4362b">데이터를 불러오지 못했습니다.</p>');
    return;
  }

  /* ---------------- helpers ---------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad2(n) { return n < 10 ? '0' + n : String(n); }
  function fmtSize(b) {
    if (b >= 1024 * 1024) return (b / 1024 / 1024).toFixed(1) + 'MB';
    if (b >= 1024) return Math.round(b / 1024) + 'KB';
    return b + 'B';
  }
  function parseDate(s) {
    var p = String(s).split('-');
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  }
  function daysBetween(a, b) { return Math.round((b - a) / 86400000); }
  function fmtDot(d) { return d.getFullYear() + '.' + (d.getMonth() + 1) + '.' + d.getDate(); }
  var WEEK = ['일', '월', '화', '수', '목', '금', '토'];
  function fmtKoDate(s) {
    var d = parseDate(s);
    return d.getFullYear() + '.' + (d.getMonth() + 1) + '.' + d.getDate() + '(' + WEEK[d.getDay()] + ')';
  }

  var COLORS = {
    blue1: '#1d5bd7', blue2: '#3b78e7', blue3: '#7fa7e6', blue4: '#2b6cb0',
    green: '#157a5a', amber: '#c08a1d', orange: '#d97706', gray: '#94a3b8', navy: '#0d2748', red: '#b4362b'
  };

  /* ---------------- theme ---------------- */
  var darkQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function isDarkTheme() { return !!(darkQuery && darkQuery.matches); }
  function chartTheme() {
    return isDarkTheme() ? {
      tick: '#93a4bd', grid: 'rgba(147, 164, 189, .14)', label: '#dbe6f6',
      valueLabel: '#e6eefb', centerTitle: '#f2f7ff', centerSub: '#93a4bd',
      doughnutBorder: '#121b2c', tooltipBg: '#1c2b44'
    } : {
      tick: '#66758c', grid: '#edf1f7', label: '#142238',
      valueLabel: '#12305a', centerTitle: '#0d2748', centerSub: '#66758c',
      doughnutBorder: '#ffffff', tooltipBg: '#0d2748'
    };
  }
  var TH = chartTheme();

  /* ---------------- links ---------------- */
  [['linkKotra', D.links.kotra], ['linkKotra2', D.links.kotra], ['linkSfh', D.links.sfh], ['linkSfh2', D.links.sfh],
   ['linkCal', D.links.calendar], ['linkCal2', D.links.calendar], ['linkRoom', D.links.room], ['linkRoom2', D.links.room]].forEach(function (pair) {
    var el = document.getElementById(pair[0]);
    if (el) el.href = pair[1];
  });

  /* ---------------- derived counts ---------------- */
  var ARCH = D.archive;
  var ARCH_CATS = D.archiveCats.filter(function (c) { return c !== '전체'; });
  var archByCat = {};
  ARCH_CATS.forEach(function (c) { archByCat[c] = ARCH.filter(function (a) { return a.cat === c; }).length; });
  var archGot = ARCH.filter(function (a) { return a.got; }).length;
  var archMiss = ARCH.length - archGot;

  var CHECK = D.checklist;
  var PHASES = D.checklistPhases;
  var phaseCount = {};
  PHASES.forEach(function (p) { phaseCount[p] = CHECK.filter(function (c) { return c.phase === p; }).length; });
  var deptSet = {};
  CHECK.forEach(function (c) {
    c.dept.split(/[·/]/).forEach(function (t) {
      t = t.replace(' 전체', '').trim();
      if (t) deptSet[t] = true;
    });
  });
  var DEPTS = Object.keys(deptSet);
  var ownerLee = CHECK.filter(function (c) { return c.owner.indexOf('이주영') >= 0; }).length;

  var PROD = D.products;
  var STORAGES = ['냉장', '상온', '실온', '냉동'];
  var prodCatCount = {};
  PROD.forEach(function (p) { prodCatCount[p.cat] = (prodCatCount[p.cat] || 0) + 1; });
  var PROD_CATS = Object.keys(prodCatCount).sort(function (a, b) { return prodCatCount[b] - prodCatCount[a]; });

  /* ---------------- KPI ---------------- */
  var dday = daysBetween(parseDate(D.meta.baseDate), parseDate('2027-06-08'));
  var KPIS = [
    { label: '2027 개최까지', value: 'D-' + dday, unit: '', sub: '2027. 6. 8.(화) ~ 6. 11.(금) · KINTEX', tab: 'calendar', accent: '#1d5bd7', isText: true },
    { label: '확보 자료 (이주영 님)', value: String(ARCH.length), unit: '건', sub: '다운로드 확보 ' + archGot + ' · 목록만 ' + archMiss, tab: 'archive', accent: '#157a5a' },
    { label: '2026 운영 체크리스트', value: String(CHECK.length), unit: '항목', sub: '6단계 · 담당부서 ' + DEPTS.length + ' · 완료 0건', tab: 'checklist', accent: '#c08a1d' },
    { label: '농협 제안 품목 (2026)', value: String(PROD.length), unit: '개', sub: '냉장 73 · 상온 57 · 실온 26 · 냉동 17', tab: 'products', accent: '#2b6cb0' },
    { label: '2026 시식 품목', value: '4', unit: '품목', sub: '슬러시 2 · 홍보용 시식 2 · 460봉', tab: 'booth', accent: '#d97706' }
  ];
  var kpiGrid = $('#kpiGrid');
  kpiGrid.innerHTML = KPIS.map(function (k, i) {
    return '<button type="button" class="kpi-card" style="--kpi-accent:' + k.accent + '" data-kpi="' + i + '">' +
      '<span class="kpi-label">' + esc(k.label) + '</span>' +
      '<span class="kpi-value' + (k.isText ? ' kpi-value--text' : '') + '">' + esc(k.value) + (k.unit ? '<span class="kpi-unit">' + esc(k.unit) + '</span>' : '') + '</span>' +
      '<span class="kpi-sub">' + esc(k.sub) + '</span>' +
      '</button>';
  }).join('');
  kpiGrid.addEventListener('click', function (e) {
    var btn = e.target.closest('.kpi-card');
    if (!btn) return;
    var k = KPIS[Number(btn.getAttribute('data-kpi'))];
    switchTab(k.tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  /* ---------------- Tabs ---------------- */
  var TAB_NAMES = ['overview', 'archive', 'checklist', 'booth', 'products', 'calendar'];
  var tabs = $$('.tab');
  var panels = $$('.panel');

  function switchTab(name, updateHash) {
    if (TAB_NAMES.indexOf(name) === -1) name = 'overview';
    tabs.forEach(function (t) {
      var on = t.getAttribute('data-tab') === name;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
    });
    panels.forEach(function (p) {
      var on = p.getAttribute('data-panel') === name;
      p.classList.toggle('is-active', on);
      p.hidden = !on;
    });
    if (updateHash !== false && history.replaceState) {
      try { history.replaceState(null, '', '#' + name); } catch (err) { /* noop */ }
    }
    if (charts.length) charts.forEach(function (c) { try { c.resize(); } catch (err) { /* noop */ } });
  }

  tabs.forEach(function (t) {
    t.addEventListener('click', function () { switchTab(t.getAttribute('data-tab')); });
    t.addEventListener('keydown', function (e) {
      var idx = TAB_NAMES.indexOf(t.getAttribute('data-tab'));
      var next = -1;
      if (e.key === 'ArrowRight') next = (idx + 1) % TAB_NAMES.length;
      else if (e.key === 'ArrowLeft') next = (idx - 1 + TAB_NAMES.length) % TAB_NAMES.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = TAB_NAMES.length - 1;
      if (next >= 0) {
        e.preventDefault();
        switchTab(TAB_NAMES[next]);
        tabs[next].focus();
      }
    });
  });

  /* ---------------- Charts ---------------- */
  var charts = [];

  function valueLabelPlugin(unit) {
    return {
      id: 'sfValueLabels',
      afterDatasetsDraw: function (chart) {
        var ctx = chart.ctx;
        chart.data.datasets.forEach(function (ds, di) {
          var meta = chart.getDatasetMeta(di);
          if (meta.hidden) return;
          meta.data.forEach(function (bar, idx) {
            var v = ds.data[idx];
            if (!v) return;
            ctx.save();
            ctx.font = '700 11.5px "Pretendard Variable", Pretendard, "Noto Sans KR", sans-serif';
            ctx.fillStyle = TH.valueLabel;
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(v + (unit || ''), bar.x + 6, bar.y);
            ctx.restore();
          });
        });
      }
    };
  }

  function centerTextPlugin(title, sub) {
    return {
      id: 'sfCenter',
      afterDraw: function (chart) {
        if (!chart.config || chart.config.type !== 'doughnut') return;
        var meta = chart.getDatasetMeta(0);
        if (!meta || !meta.data || !meta.data[0]) return;
        var arc = meta.data[0];
        var ctx = chart.ctx;
        var total = 0;
        chart.data.datasets[0].data.forEach(function (v) { total += v; });
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = TH.centerTitle;
        ctx.font = '800 22px "Pretendard Variable", Pretendard, "Noto Sans KR", sans-serif';
        ctx.fillText(title(total), arc.x, arc.y - 6);
        ctx.fillStyle = TH.centerSub;
        ctx.font = '600 11px "Pretendard Variable", Pretendard, "Noto Sans KR", sans-serif';
        ctx.fillText(sub, arc.x, arc.y + 13);
        ctx.restore();
      }
    };
  }

  function makeLegend(el, items) {
    if (!el) return;
    el.innerHTML = items.map(function (it) {
      return '<span class="legend-item"><span class="legend-label"><span class="legend-dot" style="background:' + it.color + '"></span>' + esc(it.label) + '</span>' +
        '<span class="legend-val">' + esc(it.value) + '</span></span>';
    }).join('');
  }

  function chartFallback(canvasId, msg) {
    var cv = document.getElementById(canvasId);
    if (!cv) return;
    cv.style.display = 'none';
    var div = document.createElement('div');
    div.className = 'chart-fallback';
    div.textContent = msg;
    cv.parentNode.appendChild(div);
  }

  var ARCH_COLORS = [COLORS.blue1, COLORS.blue2, COLORS.blue3, COLORS.green, COLORS.amber, COLORS.orange, COLORS.gray];
  var STORAGE_COLORS = { '냉장': COLORS.blue1, '상온': COLORS.blue2, '실온': COLORS.amber, '냉동': COLORS.green };

  function initCharts() {
    if (!window.Chart) {
      ['chartArchive', 'chartChecklist', 'chartStorage', 'chartTasting'].forEach(function (id) {
        chartFallback(id, '차트 라이브러리를 불러오지 못했습니다. 수치는 각 탭의 목록에서 확인하세요.');
      });
      return;
    }
    Chart.defaults.font.family = '"Pretendard Variable", Pretendard, "Noto Sans KR", sans-serif';
    Chart.defaults.font.size = 11.5;
    Chart.defaults.color = TH.tick;
    Chart.defaults.animation = { duration: 500 };
    var narrow = window.innerWidth < 720;

    // ① 자료 유형 분포 (doughnut)
    var ac = document.getElementById('chartArchive');
    if (ac) {
      var archData = ARCH_CATS.map(function (c) { return archByCat[c]; });
      charts.push(new Chart(ac.getContext('2d'), {
        type: 'doughnut',
        data: {
          labels: ARCH_CATS,
          datasets: [{ data: archData, backgroundColor: ARCH_COLORS, borderColor: TH.doughnutBorder, borderWidth: 2, hoverOffset: 4 }]
        },
        options: {
          responsive: true, maintainAspectRatio: false, cutout: '66%', layout: { padding: 4 },
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: TH.tooltipBg, padding: 10, cornerRadius: 8,
              callbacks: {
                label: function (c) {
                  var pct = ARCH.length ? Math.round(c.parsed * 100 / ARCH.length) : 0;
                  return ' ' + c.label + ' ' + c.parsed + '건 (' + pct + '%)';
                }
              }
            }
          }
        },
        plugins: [centerTextPlugin(function (t) { return t + '건'; }, '이주영 님 업로드')]
      }));
    }
    makeLegend($('#legendArchive'), ARCH_CATS.map(function (c, i) {
      var pct = Math.round(archByCat[c] * 100 / ARCH.length);
      return { label: c, value: archByCat[c] + '건 · ' + pct + '%', color: ARCH_COLORS[i] };
    }));

    // ② 체크리스트 준비시기별 (hbar)
    var cc = document.getElementById('chartChecklist');
    if (cc) {
      var phaseShort = narrow ? ['2개월 전', '1개월 전', '1주일 전', 'D-1', '전시 기간', '철수 후'] : PHASES;
      charts.push(new Chart(cc.getContext('2d'), {
        type: 'bar',
        data: {
          labels: phaseShort,
          datasets: [{ label: '항목', data: PHASES.map(function (p) { return phaseCount[p]; }), backgroundColor: COLORS.blue2, borderWidth: 0, borderRadius: 4, barPercentage: 0.68 }]
        },
        options: {
          indexAxis: 'y', responsive: true, maintainAspectRatio: false,
          layout: { padding: { right: 26 } },
          scales: {
            x: { beginAtZero: true, suggestedMax: 7, grace: '12%', ticks: { stepSize: 2, color: TH.tick }, grid: { color: TH.grid }, border: { display: false } },
            y: { grid: { display: false }, border: { display: false }, ticks: { color: TH.label, font: { size: 11.5, weight: '600' }, autoSkip: false } }
          },
          plugins: {
            legend: { display: false },
            tooltip: { backgroundColor: TH.tooltipBg, padding: 10, cornerRadius: 8, callbacks: { label: function (c) { return ' ' + c.parsed.x + '항목'; } } }
          }
        },
        plugins: [valueLabelPlugin('항목')]
      }));
    }

    // ③ 농협 제안 품목 보관방법 (doughnut)
    var sc = document.getElementById('chartStorage');
    if (sc) {
      var st = D.productsSummary.byStorage;
      var stData = STORAGES.map(function (s) { return st[s] || 0; });
      charts.push(new Chart(sc.getContext('2d'), {
        type: 'doughnut',
        data: {
          labels: STORAGES,
          datasets: [{ data: stData, backgroundColor: STORAGES.map(function (s) { return STORAGE_COLORS[s]; }), borderColor: TH.doughnutBorder, borderWidth: 2, hoverOffset: 4 }]
        },
        options: {
          responsive: true, maintainAspectRatio: false, cutout: '66%', layout: { padding: 4 },
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: TH.tooltipBg, padding: 10, cornerRadius: 8,
              callbacks: {
                label: function (c) {
                  var pct = PROD.length ? Math.round(c.parsed * 100 / PROD.length) : 0;
                  return ' ' + c.label + ' ' + c.parsed + '개 (' + pct + '%)';
                }
              }
            }
          }
        },
        plugins: [centerTextPlugin(function (t) { return t + '개'; }, '농협 제안 품목')]
      }));
    }
    makeLegend($('#legendStorage'), STORAGES.map(function (s) {
      var n = D.productsSummary.byStorage[s] || 0;
      return { label: s, value: n + '개 · ' + Math.round(n * 100 / PROD.length) + '%', color: STORAGE_COLORS[s] };
    }));

    // ④ 2026 시식 품목 요청 수량 (bar)
    var tc = document.getElementById('chartTasting');
    if (tc) {
      var tNames = D.tasting2026.map(function (t) { return t.name; });
      var tQty = D.tasting2026.map(function (t) { return t.qty; });
      charts.push(new Chart(tc.getContext('2d'), {
        type: 'bar',
        data: {
          labels: tNames,
          datasets: [{
            label: '요청 수량 (봉)', data: tQty,
            backgroundColor: [COLORS.blue2, COLORS.blue2, COLORS.orange, COLORS.orange],
            borderWidth: 0, borderRadius: 5, barPercentage: 0.62
          }]
        },
        options: {
          responsive: true, maintainAspectRatio: false,
          layout: { padding: { top: 8, right: 8 } },
          scales: {
            x: { grid: { display: false }, border: { display: false }, ticks: { color: TH.label, font: { size: 11.5, weight: '600' } } },
            y: { beginAtZero: true, suggestedMax: 170, ticks: { color: TH.tick }, grid: { color: TH.grid }, border: { display: false } }
          },
          plugins: {
            legend: { display: false },
            tooltip: { backgroundColor: TH.tooltipBg, padding: 10, cornerRadius: 8, callbacks: { label: function (c) { return ' ' + c.parsed.y + '봉 (' + D.tasting2026[c.dataIndex].group + ')'; } } }
          }
        },
        plugins: [valueLabelPlugin('봉')]
      }));
    }
  }

  function applyChartTheme() {
    TH = chartTheme();
    if (!window.Chart) return;
    Chart.defaults.color = TH.tick;
    charts.forEach(function (c) {
      var o = c.options || {};
      if (o.scales) {
        ['x', 'y'].forEach(function (k) {
          var s = o.scales[k];
          if (!s) return;
          if (s.ticks) s.ticks.color = (k === 'y') ? TH.label : TH.tick;
          if (s.grid && s.grid.display !== false) s.grid.color = TH.grid;
        });
      }
      if (o.plugins && o.plugins.tooltip) o.plugins.tooltip.backgroundColor = TH.tooltipBg;
      if (c.config.type === 'doughnut') c.data.datasets.forEach(function (ds) { ds.borderColor = TH.doughnutBorder; });
      try { c.update('none'); } catch (err) { /* noop */ }
    });
  }
  if (darkQuery) {
    if (darkQuery.addEventListener) darkQuery.addEventListener('change', applyChartTheme);
    else if (darkQuery.addListener) darkQuery.addListener(applyChartTheme);
  }

  /* ---------------- Overview: points ---------------- */
  var POINTS = [
    { no: '01', tag: '공식 확정', title: 'SEOUL FOOD 2027 — 2027. 6. 8.(화)~6. 11.(금), KINTEX', body: 'KOTRA 공식: 4일간 KINTEX 1전시장 1~5홀 · 2전시장 7~8홀. 국내관 Hall 1~3 · 국제관 Hall 3~5 · 푸드테크관 Hall 7~8. 참관 6/8~10 10:00~17:00, 6/11 10:00~15:00. 온라인 사전등록 ~2027. 6. 4.(금) 무료.' },
    { no: '02', tag: '2026 실적', title: '2026 서울푸드 — 부스 2A201, 6. 9.~6. 12.', body: '2026. 6. 9.(화)~6. 12.(금) 4일간 킨텍스. 부스 위치 2A201(2026 온라인 초청장 안내 기준). 2025년은 제1전시관 2C301. 2027년 부스 번호는 아직 미정(확인 필요).' },
    { no: '03', tag: '부스', title: '부스 디자인 — 2026년 3개사 제안 → 3D 시안 확보', body: '2026-05-08 에이플랜컴퍼니 · 스페이스공감 · 마운틴디스플레이테크 3개사 제안서·견적서 공유·검토. 2026 부스 3D 렌더 시안(연두 프레임) 8장 중 4장 확보 — 2027년 업체 재선정 필요.' },
    { no: '04', tag: '시식·제품', title: '2026 시식 운영 4품목 · 460봉, 농협 제안 173개', body: '슬러시 — 십곡미숫가루 10봉 · 콩국물 150봉 / 홍보용 시식 — 부산밀면 150봉 · 부산비빔밀면 150봉. 26년 킨텍스 농협 제안 품목은 173개(냉장 73·상온 57·실온 26·냉동 17).' },
    { no: '05', tag: '홍보물', title: 'POP·유인물·초청장 디자인 원본 확보', body: '카테고리 POP 6종 · 수출전용제품 세계지도(8개 권역) · 수출 인증 POP 2종 · 조리시간 1분 POP · 2026 신제품 스티커 · 킨텍스 유인물(앞·뒷면) · 모바일 초대장 · 나눔초대 매뉴얼 29p.' },
    { no: '06', tag: '비용', title: '2026 비용 원문 — 단체티 204,500원 · 전기 330,000원', body: '탑앤탑 단체티 견적(2026-06-05) 204,500원(VAT 포함): 카라티 7장 · 3XL 2장 · 전사 인쇄 · 퀵배송. KOTRA 견적서(2026-05-29): 24시간용 전기 5kW 330,000원, 잔금 2026-06-02까지.' },
    { no: '07', tag: '인력', title: '2026 인력 — 4일간 일자별 6~7명 + 판촉사원 2명', body: '6/9~6/12 일자별 담당자 6·7·6·6명 + 판촉사원 2명·일. 전시 준비 6/8 09:00 전원 · 철거 6/12 15:00 전원. 팀장 매일 참석 · 부서별 1~2명 지원 · 단체티 착용.' },
    { no: '08', tag: '확인 필요', title: '2027 참가신청 마감·부스 배정·설치 일정은 공식 미공지', body: 'MICE365 기재 2027-02-15 참가신청 마감, 시공사 안내 6/5~7 설치·6/7 반입은 제3자 정보 — KOTRA 공식 페이지에서 확인 필요. 2026 체크리스트 31항목 완료일 0건 → 2027 담당·일정 재배정 필요.' },
    { no: '09', tag: '영상', title: '회사소개영상 최종수정본 2건 — 구글 드라이브 공유 (12-23 16:23)', body: '이지만 대리님이 잔디 0.074 방에 올린 폴더 ‘공장소개영상_20261223’ 안 2건: 칠갑농산_공장소개_한글_4K.mp4 (1.56GB) · ChilKab_Factory_English_4K.mp4 (1.55GB), 모두 4K mp4. 영상 파일은 대시보드에 올리지 않고 자료 아카이브의 드라이브 링크로 연결합니다.', href: D.links.videoFolder, hrefText: '드라이브 폴더 열기 ↗' }
  ];
  (function renderPoints() {
    var el = $('#pointsList');
    if (!el) return;
    el.innerHTML = POINTS.map(function (p) {
      var alert = p.tag === '확인 필요' ? ' point--alert' : '';
      return '<article class="point' + alert + '">' +
        '<div class="point-head"><span class="point-no">' + esc(p.no) + '</span><span class="point-tag">' + esc(p.tag) + '</span></div>' +
        '<h4>' + esc(p.title) + '</h4><p>' + esc(p.body) + '</p>' +
        (p.href ? '<a class="cal-link point-link" href="' + esc(p.href) + '" target="_blank" rel="noopener noreferrer">' + esc(p.hrefText || '열기 ↗') + '</a>' : '') +
        '</article>';
    }).join('');
  })();

  /* ---------------- Archive ---------------- */
  var arcState = { cat: '전체', got: '전체', q: '' };

  (function initArchiveSelect() {
    var sel = $('#archiveCatSelect');
    var opts = ['<option value="전체">전체 유형 (' + ARCH.length + '건)</option>'];
    ARCH_CATS.forEach(function (c) { opts.push('<option value="' + esc(c) + '">' + esc(c) + ' (' + archByCat[c] + '건)</option>'); });
    sel.innerHTML = opts.join('');
  })();

  function extBadgeClass(ext) {
    if (ext === 'pdf') return 'badge--blue';
    if (ext === 'ai') return 'badge--orange';
    if (ext === 'mp4') return 'badge--gray';
    if (ext === 'xls' || ext === 'xlsx') return 'badge--high';
    return 'badge--mid';
  }

  function arcCardHTML(a) {
    var gotBadge = a.got ? '<span class="badge badge--high">확보</span>' : '<span class="badge badge--low">목록만</span>';
    return '<article class="arc-card">' +
      '<div class="arc-top">' +
        '<span class="arc-no">' + pad2(a.no) + '</span>' +
        '<span class="arc-batch">' + esc(a.batch) + '</span>' +
        '<span class="badge ' + extBadgeClass(a.ext) + '">' + esc(a.ext.toUpperCase()) + '</span>' +
        '<span class="arc-badges">' + gotBadge + '</span>' +
      '</div>' +
      '<h3 class="arc-name">' + esc(a.name) + '</h3>' +
      '<p class="arc-desc">' + esc(a.desc) + '</p>' +
      '<div class="arc-meta">' +
        '<span class="tag">' + esc(a.cat) + '</span>' +
        '<span class="tag">' + esc(fmtSize(a.size)) + '</span>' +
        '<span class="tag">file ' + esc(a.id) + '</span>' +
        (a.link ? '<a class="cal-link arc-link" href="' + esc(a.link) + '" target="_blank" rel="noopener noreferrer">드라이브에서 보기 ↗</a>' : '') +
      '</div>' +
    '</article>';
  }

  /* ---------------- 회사소개영상 최종수정본 (Google Drive) ---------------- */
  (function renderVideoDrive() {
    var el = $('#videoDrive');
    var V = D.videoDrive;
    if (!el || !V) return;
    function sizeLabel(b) {
      return (b / 1e9).toFixed(2) + 'GB (' + b.toLocaleString('en-US') + ' bytes)';
    }
    var cards = V.files.map(function (f) {
      return '<a class="vd-file" href="' + esc(f.url) + '" target="_blank" rel="noopener noreferrer">' +
        '<span class="vd-file-top">' +
          '<span class="badge badge--gray">' + esc((f.ext || 'mp4').toUpperCase()) + '</span>' +
          (f.lang ? '<span class="tag">' + esc(f.lang) + ' · 4K</span>' : '') +
        '</span>' +
        '<b class="vd-file-name">' + esc(f.name) + '</b>' +
        '<span class="vd-file-meta">' + esc(sizeLabel(f.size)) + ' · ' + esc(f.modified) + ' 수정</span>' +
        '<span class="vd-file-go">드라이브에서 보기 ↗</span>' +
      '</a>';
    }).join('');
    el.innerHTML =
      '<div class="vd-box">' +
        '<div class="vd-head">' +
          '<div class="vd-head-text">' +
            '<span class="vd-kicker">FINAL CUT · GOOGLE DRIVE</span>' +
            '<h3 class="vd-title">회사소개영상 최종수정본 <span class="vd-count">' + V.files.length + '건</span></h3>' +
            '<p class="vd-sub">' + esc(V.sharedBy) + ' · 잔디 ' + esc(V.sharedRoom) + ' · ' + esc(V.sharedAt) + ' 공유 · 폴더 <b>' + esc(V.folderName) + '</b></p>' +
          '</div>' +
          '<a class="vd-open" href="' + esc(V.folderUrl) + '" target="_blank" rel="noopener noreferrer">드라이브 폴더 열기 ↗</a>' +
        '</div>' +
        '<div class="vd-files">' + cards + '</div>' +
        '<p class="vd-note">' + esc(V.note) + ' 기준 확인 ' + esc(V.checkedAt) + '.</p>' +
      '</div>';
  })();

  function filterArchive() {
    var q = arcState.q.trim().toLowerCase();
    return ARCH.filter(function (a) {
      if (arcState.cat !== '전체' && a.cat !== arcState.cat) return false;
      if (arcState.got === '확보' && !a.got) return false;
      if (arcState.got === '목록' && a.got) return false;
      if (!q) return true;
      return [a.name, a.desc, a.cat, a.ext, a.id].join(' ').toLowerCase().indexOf(q) !== -1;
    });
  }

  function renderArchive() {
    var list = filterArchive();
    var cnt = $('#archiveCount');
    var parts = ['<strong>' + list.length + '건</strong> 표시 · 전체 ' + ARCH.length + '건 · 확보 ' + archGot + ' / 목록만 ' + archMiss];
    if (arcState.cat !== '전체') parts.push('유형 ' + esc(arcState.cat));
    if (arcState.got !== '전체') parts.push('확보상태 ' + esc(arcState.got));
    if (arcState.q.trim()) parts.push('검색어 “' + esc(arcState.q.trim()) + '”');
    cnt.innerHTML = parts.join(' · ');
    var host = $('#archiveContent');
    if (!list.length) {
      host.innerHTML = '<div class="log-empty"><strong>조건에 맞는 자료가 없습니다.</strong>다른 유형을 선택하거나 검색어를 지워 보세요.</div>';
      return;
    }
    host.innerHTML = '<div class="arc-grid">' + list.map(arcCardHTML).join('') + '</div>';
  }

  $('#archiveCatSelect').addEventListener('change', function (e) { arcState.cat = e.target.value; renderArchive(); });
  $('#archiveGotSelect').addEventListener('change', function (e) { arcState.got = e.target.value; renderArchive(); });
  var arcTimer = null;
  $('#archiveSearch').addEventListener('input', function (e) {
    var v = e.target.value;
    clearTimeout(arcTimer);
    arcTimer = setTimeout(function () { arcState.q = v; renderArchive(); }, 100);
  });
  $('#archiveReset').addEventListener('click', function () {
    arcState = { cat: '전체', got: '전체', q: '' };
    $('#archiveSearch').value = '';
    $('#archiveCatSelect').value = '전체';
    $('#archiveGotSelect').value = '전체';
    renderArchive();
  });

  (function renderEarly() {
    var el = $('#earlyPosts');
    if (!el) return;
    el.innerHTML = D.earlyPosts.map(function (p) {
      var badge = p.kind === '요청' ? 'badge--blue' : (p.kind === '참고' ? 'badge--gray' : 'badge--high');
      return '<article class="arc-card" style="padding:12px 15px">' +
        '<div class="arc-top"><span class="arc-no">' + esc(p.date) + '</span>' +
        '<span class="tag">' + esc(p.room) + '</span>' +
        '<span class="tag">' + esc(p.who) + '</span>' +
        '<span class="arc-badges"><span class="badge ' + badge + '">' + esc(p.kind) + '</span></span></div>' +
        '<p class="arc-desc" style="margin-top:4px">' + esc(p.text) + '</p>' +
        (p.file ? '<div class="arc-meta"><span class="tag">첨부 · ' + esc(p.file) + '</span></div>' : '') +
      '</article>';
    }).join('');
  })();

  /* ---------------- Checklist ---------------- */
  var checkState = { phase: '전체', dept: '전체', q: '' };

  (function initCheckFacts() {
    var el = $('#checkFacts');
    if (!el) return;
    var facts = [
      { k: '체크리스트 항목', v: String(CHECK.length), s: '2026 원문 31항목 (1~31)', unit: '개' },
      { k: '준비 단계', v: String(PHASES.length), s: '2개월 전 ~ 철수 후', unit: '단계' },
      { k: '담당부서', v: String(DEPTS.length), s: DEPTS.join(' · '), unit: '곳' },
      { k: '완료일 기입', v: '0', s: '완료일 열 모두 미기입 — 2027 재배정 필요', unit: '/' + CHECK.length }
    ];
    el.innerHTML = facts.map(function (f) {
      return '<div class="fact-card"><div class="fact-k">' + esc(f.k) + '</div><div class="fact-v">' + esc(f.v) + '<small>' + esc(f.unit) + '</small></div><div class="fact-s">' + esc(f.s) + '</div></div>';
    }).join('');
  })();

  function renderCheckChips() {
    var el = $('#checkPhaseChips');
    var all = '<button type="button" class="chip' + (checkState.phase === '전체' ? ' is-active' : '') + '" data-phase="전체" aria-pressed="' + (checkState.phase === '전체') + '">전체 <span class="chip-n">' + CHECK.length + '</span></button>';
    el.innerHTML = all + PHASES.map(function (p) {
      var active = checkState.phase === p ? ' is-active' : '';
      return '<button type="button" class="chip' + active + '" data-phase="' + esc(p) + '" aria-pressed="' + (checkState.phase === p) + '">' + esc(p) + ' <span class="chip-n">' + phaseCount[p] + '</span></button>';
    }).join('');
  }
  (function initDeptSelect() {
    var sel = $('#checkDeptSelect');
    var opts = ['<option value="전체">전체 담당부서 (' + CHECK.length + '항목)</option>'];
    DEPTS.forEach(function (d) {
      var n = CHECK.filter(function (c) { return c.dept.indexOf(d) !== -1; }).length;
      opts.push('<option value="' + esc(d) + '">' + esc(d) + ' (' + n + ')</option>');
    });
    sel.innerHTML = opts.join('');
  })();

  function filterCheck() {
    var q = checkState.q.trim().toLowerCase();
    return CHECK.filter(function (c) {
      if (checkState.phase !== '전체' && c.phase !== checkState.phase) return false;
      if (checkState.dept !== '전체' && c.dept.indexOf(checkState.dept) === -1) return false;
      if (!q) return true;
      return [c.no, c.phase, c.cat, c.item, c.dept, c.owner].join(' ').toLowerCase().indexOf(q) !== -1;
    });
  }

  function phasePillClass(phase) {
    if (phase === '전시 2개월 전') return 'badge--blue';
    if (phase === '전시 1개월 전') return 'badge--high';
    if (phase === '전시 1주일 전') return 'badge--mid';
    if (phase === 'D-1') return 'badge--orange';
    if (phase === '전시 기간') return 'badge--blue';
    return 'badge--gray';
  }

  function renderCheck() {
    var list = filterCheck();
    var cnt = $('#checkCount');
    var parts = ['<strong>' + list.length + '항목</strong> 표시 · 전체 ' + CHECK.length + '항목 · 완료 0'];
    if (checkState.phase !== '전체') parts.push('준비시기 ' + esc(checkState.phase));
    if (checkState.dept !== '전체') parts.push('담당부서 ' + esc(checkState.dept));
    if (checkState.q.trim()) parts.push('검색어 “' + esc(checkState.q.trim()) + '”');
    cnt.innerHTML = parts.join(' · ');
    var host = $('#checkContent');
    if (!list.length) {
      host.innerHTML = '<div class="log-empty"><strong>조건에 맞는 항목이 없습니다.</strong>필터를 풀거나 다른 검색어를 입력해 보세요.</div>';
      return;
    }
    host.innerHTML = '<div class="table-wrap"><table class="data-table" style="min-width:920px">' +
      '<thead><tr><th>No</th><th>준비시기</th><th>카테고리</th><th>세부 항목</th><th>담당부서</th><th>담당자</th><th>완료일</th></tr></thead><tbody>' +
      list.map(function (c) {
        return '<tr>' +
          '<td class="num">' + pad2(c.no) + '</td>' +
          '<td class="nowrap"><span class="badge ' + phasePillClass(c.phase) + '">' + esc(c.phase) + '</span></td>' +
          '<td class="nowrap">' + esc(c.cat) + '</td>' +
          '<td class="col-title">' + esc(c.item) + '</td>' +
          '<td class="nowrap">' + esc(c.dept) + '</td>' +
          '<td class="nowrap">' + esc(c.owner || '—') + '</td>' +
          '<td class="nowrap"><span class="badge badge--gray">미기입</span></td>' +
        '</tr>';
      }).join('') +
      '</tbody></table></div>' +
      '<p class="table-note">원문: 서울국제식품산업대전_운영_체크리스트.pdf (2026년 기준) · 담당부서·담당자는 원문 표기 그대로이며, 여러 팀 공동 담당 항목은 ‘·’로 표기했습니다. (원문의 ‘영엄 상담 명함’은 ‘영업 상담 명함’으로 바로 적었습니다.)</p>';
  }

  $('#checkPhaseChips').addEventListener('click', function (e) {
    var b = e.target.closest('.chip');
    if (!b) return;
    checkState.phase = b.getAttribute('data-phase');
    renderCheckChips();
    renderCheck();
  });
  $('#checkDeptSelect').addEventListener('change', function (e) { checkState.dept = e.target.value; renderCheck(); });
  var checkTimer = null;
  $('#checkSearch').addEventListener('input', function (e) {
    var v = e.target.value;
    clearTimeout(checkTimer);
    checkTimer = setTimeout(function () { checkState.q = v; renderCheck(); }, 100);
  });
  $('#checkReset').addEventListener('click', function () {
    checkState = { phase: '전체', dept: '전체', q: '' };
    $('#checkSearch').value = '';
    $('#checkDeptSelect').value = '전체';
    renderCheckChips();
    renderCheck();
  });

  /* ---------------- Booth ---------------- */
  (function renderBooth() {
    var facts = [
      { k: '2026 부스', v: '2A201', s: 'KINTEX (2025년 2C301)' },
      { k: '2026 기간', v: '6.9 ~ 6.12', s: '4일간 · 2026년 기준' },
      { k: '준비 · 철거', v: '09:00 / 15:00', s: '6/8 09:00 전원 · 6/12 15:00 전원' },
      { k: '시식 품목', v: '4품목', s: '요청 460봉 (슬러시 2 · 시식 2)' },
      { k: '단체티 견적', v: '204,500원', s: '탑앤탑 · 카라티 7장 · 3XL 2장' },
      { k: '전기(24시간용)', v: '330,000원', s: '5kW × 66,000원 · KOTRA 견적' },
      { k: '부스 디자인', v: '3개사', s: '에이플랜 · 스페이스공감 · 마운틴디스플레이' },
      { k: '3D 부스 렌더', v: '8장 중 4장', s: '2026-05-21 카카오톡 · 나머지 목록만' }
    ];
    $('#boothFacts').innerHTML = facts.map(function (f) {
      return '<div class="fact-card"><div class="fact-k">' + esc(f.k) + '</div><div class="fact-v">' + esc(f.v) + '</div><div class="fact-s">' + esc(f.s) + '</div></div>';
    }).join('');

    var gallery = [
      { src: 'assets/img/booth_render_1.jpg', title: '부스시안 — 2026 부스 3D 렌더', desc: '칠갑농산 연두 프레임 부스 (정면·측면)' },
      { src: 'assets/img/booth_render_2.jpg', title: '부스 3D 렌더 시안 05', desc: '상담테이블·진열대 배치' },
      { src: 'assets/img/booth_render_3.jpg', title: '부스 3D 렌더 시안 06', desc: '진열대·카운터 구성' },
      { src: 'assets/img/booth_render_4.jpg', title: '부스 3D 렌더 시안 07', desc: '부스 전면·내부' },
      { src: 'assets/img/booth_graphics.jpg', title: '부스 그래픽 3종 시안', desc: '신제품 소개 등 벽면 그래픽 3종' },
      { src: 'assets/img/booth_map.jpg', title: '전시장 부스 위치 (2026)', desc: '2026 전시장 배치도 — 칠갑농산 부스 표시' },
      { src: 'assets/img/leaflet_1.jpg', title: '킨텍스 유인물 앞면', desc: '2026 신제품 소개 — SEOUL FOOD 2026 · Booth 2A201' },
      { src: 'assets/img/leaflet_2.jpg', title: '킨텍스 유인물 뒷면', desc: '제품 스펙 — PRODUCT SPECIFICATION' },
      { src: 'assets/img/export_map.jpg', title: '수출전용제품 세계지도 POP', desc: '900×600mm · WORLDWIDE EXPORT NETWORK' },
      { src: 'assets/img/tshirt.jpg', title: '2026 단체티 시안', desc: '연두 카라티 앞·뒷면 — 칠갑농산 로고' },
      { src: 'assets/img/photo_1.jpg', title: '2026 서울푸드 현장 사진 1', desc: '2026-06-10 10:12 · 진열대·부스 전경' },
      { src: 'assets/img/photo_2.jpg', title: '2026 서울푸드 현장 사진 2', desc: '2026-06-10 10:13 · 부스 전경' },
      { src: 'assets/img/photo_3.jpg', title: '2026 서울푸드 현장 사진 3', desc: '2026-06-10 10:14 · 진열대' },
      { src: 'assets/img/photo_4.jpg', title: '2026 서울푸드 현장 사진 4', desc: '2026-06-10 10:14 · 냉장 진열대' }
    ];
    $('#gallery').innerHTML = gallery.map(function (g) {
      return '<figure class="gal-item"><img loading="lazy" src="' + g.src + '" alt="' + esc(g.title) + '"><figcaption><b>' + esc(g.title) + '</b>' + esc(g.desc) + '</figcaption></figure>';
    }).join('');

    var stBody = $('#staffTable tbody');
    stBody.innerHTML = D.staff2026.map(function (d) {
      var total = d.names.length + d.promo;
      return '<tr><td class="nowrap"><strong>' + esc(d.date) + '</strong></td>' +
        '<td>' + esc(d.names.join(' · ')) + '</td>' +
        '<td class="num">' + d.names.length + '명 <span style="font-weight:600;color:var(--muted)">(+판촉 ' + d.promo + ')</span></td>' +
        '<td class="nowrap">판촉사원 ' + d.promo + '명</td></tr>';
    }).join('') +
      '<tr><td class="nowrap"><strong>전시준비</strong></td><td colspan="3">6월 8일(월) 오전 9시 집결 후 전시준비 — 모든 팀 전원 참석</td></tr>' +
      '<tr><td class="nowrap"><strong>전시철거</strong></td><td colspan="3">6월 12일(금) 오후 3시 집결 후 전시철거 준비 — 모든 팀 전원 참석</td></tr>';

    var ttBody = $('#tastingTable tbody');
    ttBody.innerHTML = D.tasting2026.map(function (t) {
      return '<tr><td class="nowrap">' + esc(t.group) + '</td><td><strong>' + esc(t.name) + '</strong></td><td class="num">' + t.qty + '봉</td></tr>';
    }).join('') + '<tr><td colspan="2"><strong>합계</strong></td><td class="num"><strong>' + D.tasting2026.reduce(function (a, b) { return a + b.qty; }, 0) + '봉</strong></td></tr>';

    var tsBody = $('#tshirtTable tbody');
    tsBody.innerHTML = D.tshirtQuote.map(function (q) {
      return '<tr><td>' + esc(q.item) + '</td><td class="num">' + esc(q.qty) + '</td><td class="num">' + esc(q.unit) + '</td><td class="num">' + esc(q.amount) + '</td></tr>';
    }).join('') + '<tr><td colspan="3"><strong>합계 (VAT 포함)</strong></td><td class="num"><strong>204,500</strong></td></tr>';

    var design = ARCH.filter(function (a) { return a.cat === '디자인 원본'; });
    $('#designTable tbody').innerHTML = design.map(function (a) {
      return '<tr><td><strong>' + esc(a.name) + '</strong>' + (a.got ? '' : ' <span class="badge badge--low">목록만</span>') + '</td>' +
        '<td>' + esc(a.desc) + '</td><td class="nowrap">' + esc(fmtSize(a.size)) + '</td></tr>';
    }).join('');
  })();

  /* ---------------- Products ---------------- */
  var prodState = { storage: '전체', cat: '전체', q: '' };

  (function initProdFacts() {
    var cats = Object.keys(prodCatCount).length;
    var facts = [
      { k: '전체 품목', v: String(PROD.length), s: '소매 시트 · 총순번 1~173', unit: '개' },
      { k: '냉장', v: String(D.productsSummary.byStorage['냉장'] || 0), s: '면 36 · 떡볶이 14 · 수제비 8 · 젓갈 8', unit: '개' },
      { k: '상온', v: String(D.productsSummary.byStorage['상온'] || 0), s: '면 33 · 가루 13 · 누룽지 3 · 유지 3', unit: '개' },
      { k: '실온', v: String(D.productsSummary.byStorage['실온'] || 0), s: '숙면 10 · 소스 9 · 육수 5 · 떡 2', unit: '개' },
      { k: '냉동', v: String(D.productsSummary.byStorage['냉동'] || 0), s: '만두 5 · 면 5 · 만두피 2 · 옹심이 2', unit: '개' },
      { k: '중분류', v: String(cats), s: '면 74 · 떡볶이 14 · 가루 13 · 소스 11', unit: '종' }
    ];
    $('#prodFacts').innerHTML = facts.map(function (f) {
      return '<div class="fact-card"><div class="fact-k">' + esc(f.k) + '</div><div class="fact-v">' + esc(f.v) + '<small>' + esc(f.unit) + '</small></div><div class="fact-s">' + esc(f.s) + '</div></div>';
    }).join('');
  })();

  function renderProdChips() {
    var el = $('#prodStorageChips');
    var parts = ['<button type="button" class="chip' + (prodState.storage === '전체' ? ' is-active' : '') + '" data-storage="전체" aria-pressed="' + (prodState.storage === '전체') + '">전체 <span class="chip-n">' + PROD.length + '</span></button>'];
    STORAGES.forEach(function (s) {
      var n = D.productsSummary.byStorage[s] || 0;
      parts.push('<button type="button" class="chip' + (prodState.storage === s ? ' is-active' : '') + '" data-storage="' + esc(s) + '" aria-pressed="' + (prodState.storage === s) + '">' + esc(s) + ' <span class="chip-n">' + n + '</span></button>');
    });
    el.innerHTML = parts.join('');
  }
  (function initProdCatSelect() {
    var sel = $('#prodCatSelect');
    var opts = ['<option value="전체">전체 중분류 (' + PROD.length + '개)</option>'];
    PROD_CATS.forEach(function (c) { opts.push('<option value="' + esc(c) + '">' + esc(c) + ' (' + prodCatCount[c] + ')</option>'); });
    sel.innerHTML = opts.join('');
  })();

  function filterProd() {
    var q = prodState.q.trim().toLowerCase();
    return PROD.filter(function (p) {
      if (prodState.storage !== '전체' && p.storage !== prodState.storage) return false;
      if (prodState.cat !== '전체' && p.cat !== prodState.cat) return false;
      if (!q) return true;
      return [p.name, p.code, p.cat, p.storage, p.etc].join(' ').toLowerCase().indexOf(q) !== -1;
    });
  }

  function renderProd() {
    var list = filterProd();
    var parts = ['<strong>' + list.length + '개</strong> 표시 · 전체 ' + PROD.length + '개'];
    if (prodState.storage !== '전체') parts.push('보관방법 ' + esc(prodState.storage));
    if (prodState.cat !== '전체') parts.push('중분류 ' + esc(prodState.cat));
    if (prodState.q.trim()) parts.push('검색어 “' + esc(prodState.q.trim()) + '”');
    $('#prodCount').innerHTML = parts.join(' · ');
    $('#prodTable tbody').innerHTML = list.map(function (p) {
      return '<tr><td class="num">' + p.seq + '</td><td class="nowrap"><span class="badge ' +
        (p.storage === '냉동' ? 'badge--high' : (p.storage === '냉장' ? 'badge--blue' : (p.storage === '실온' ? 'badge--mid' : 'badge--gray'))) +
        '">' + esc(p.storage) + '</span></td><td class="nowrap">' + esc(p.cat) + '</td><td class="nowrap">' + esc(p.etc || '—') +
        '</td><td class="nowrap">' + esc(p.code) + '</td><td><strong>' + esc(p.name) + '</strong></td></tr>';
    }).join('');
  }

  $('#prodStorageChips').addEventListener('click', function (e) {
    var b = e.target.closest('.chip');
    if (!b) return;
    prodState.storage = b.getAttribute('data-storage');
    renderProdChips();
    renderProd();
  });
  $('#prodCatSelect').addEventListener('change', function (e) { prodState.cat = e.target.value; renderProd(); });
  var prodTimer = null;
  $('#prodSearch').addEventListener('input', function (e) {
    var v = e.target.value;
    clearTimeout(prodTimer);
    prodTimer = setTimeout(function () { prodState.q = v; renderProd(); }, 100);
  });
  $('#prodReset').addEventListener('click', function () {
    prodState = { storage: '전체', cat: '전체', q: '' };
    $('#prodSearch').value = '';
    $('#prodCatSelect').value = '전체';
    renderProdChips();
    renderProd();
  });
  var goBooth = $('#gotoBooth');
  if (goBooth) goBooth.addEventListener('click', function () { switchTab('booth'); window.scrollTo({ top: 0, behavior: 'smooth' }); });

  /* ---------------- Calendar ---------------- */
  var EV_SHORT = ['SEOUL FOOD 2027', '사전등록 마감', '참관시간', '2개월 전', '1개월 전', '1주일 전', 'D-1', '철수 후', '참가신청 마감?', '어워즈 출품?', '설치·반입?'];
  var EV_KIND_LABEL = { official: '공식 확정', deadline: '공식 마감', info: '공식 정보', relative: '역산 참고', tbd: '확인 필요' };
  var EV_KIND_BADGE = { official: 'badge--blue', deadline: 'badge--mid', info: 'badge--gray', relative: 'badge--gray', tbd: 'badge--low' };
  var EVS = D.calendarEvents.map(function (e, i) { var o = {}; for (var k in e) o[k] = e[k]; o.short = EV_SHORT[i] || e.title; return o; });

  (function renderCal() {
    var base = parseDate(D.meta.baseDate);
    var openD = parseDate('2027-06-08');

    // D-day banner
    var banner = $('#ddayBanner');
    banner.innerHTML =
      '<div class="dday-num">D-' + daysBetween(base, openD) + '<small>2026-12-23 기준</small></div>' +
      '<div class="dday-body"><h3>SEOUL FOOD 2027 · 2027. 6. 8.(화) ~ 6. 11.(금)</h3>' +
      '<p>KINTEX 1전시장 1~5홀 · 2전시장 7~8홀 · 주최 KOTRA (공동 Informa Markets·KINTEX)</p></div>' +
      '<div class="dday-side">온라인 사전등록 ~2027. 6. 4.(금) 무료<br>참관 6/8~10 10:00~17:00 · 6/11 10:00~15:00</div>';

    // month calendars
    var host = $('#monthCalendar');
    var html = '';
    D.calendarMonths.forEach(function (ym) {
      var y = Number(ym.slice(0, 4)), m = Number(ym.slice(5, 7));
      var first = new Date(y, m - 1, 1);
      var offset = (first.getDay() + 6) % 7; // Monday-first
      var daysInMonth = new Date(y, m, 0).getDate();
      var cells = [];
      for (var i = 0; i < offset; i++) cells.push({ d: new Date(y, m - 1, 1 - (offset - i)), out: true });
      for (var dd = 1; dd <= daysInMonth; dd++) cells.push({ d: new Date(y, m - 1, dd), out: false });
      while (cells.length % 7 !== 0) cells.push({ d: new Date(y, m, cells.length - offset - daysInMonth + 1), out: true });

      var rows = '';
      cells.forEach(function (c) {
        var key = c.d.getFullYear() + '-' + pad2(c.d.getMonth() + 1) + '-' + pad2(c.d.getDate());
        var evs = EVS.filter(function (e) {
          var s = parseDate(e.date), t = parseDate(e.end || e.date);
          return c.d >= s && c.d <= t;
        });
        var cls = 'cal-day' + (c.out ? ' is-out' : '') + (key === D.meta.baseDate ? ' is-today' : '') + (c.d.getDay() === 0 ? ' sun' : '');
        var evHtml = evs.map(function (e) {
          return '<span class="cal-ev cal-ev--' + e.kind + '" title="' + esc(e.title + ' — ' + e.desc) + '">' + esc(e.short) + '</span>';
        }).join('');
        rows += '<div class="' + cls + '"><span class="dnum">' + c.d.getDate() + '</span>' + evHtml + '</div>';
      });
      html += '<section class="cal-month"><h4>' + y + '.' + pad2(m) + '<small>' +
        (ym === D.meta.baseDate.slice(0, 7) ? '기준월 (2026-12-23)' : '') +
        '</small></h4>' +
        '<div class="cal-weekdays"><span class="sun">월</span><span>화</span><span>수</span><span>목</span><span>금</span><span>토</span><span>일</span></div>' +
        '<div class="cal-days">' + rows + '</div></section>';
    });
    host.innerHTML = html;

    // timeline (sorted by date)
    var tl = EVS.slice().sort(function (a, b) {
      if (a.date !== b.date) return a.date < b.date ? -1 : 1;
      var order = { official: 0, deadline: 1, info: 2, relative: 3, tbd: 4 };
      return (order[a.kind] || 0) - (order[b.kind] || 0);
    });
    $('#timelineList').innerHTML = tl.map(function (e) {
      var d = parseDate(e.date);
      var dd = daysBetween(base, d);
      var dateTxt = (e.end && e.end !== e.date) ? fmtKoDate(e.date) + ' ~ ' + fmtKoDate(e.end) : fmtKoDate(e.date);
      var ddayTxt = dd >= 0 ? 'D-' + dd : 'D+' + Math.abs(dd);
      var calLink = e.link ? ' · <a class="cal-link" href="' + e.link + '" target="_blank" rel="noopener noreferrer">전사 캘린더에서 보기 ↗</a>' : '';
      return '<article class="tl-item">' +
        '<div class="tl-date">' + esc(dateTxt) + '</div>' +
        '<div class="tl-badge"><span class="badge ' + EV_KIND_BADGE[e.kind] + '">' + esc(EV_KIND_LABEL[e.kind]) + '</span></div>' +
        '<div class="tl-body"><b>' + esc(e.title) + '</b>' +
          '<p>' + esc(e.desc) + '</p>' +
          '<div class="tl-src">' + esc(ddayTxt) + ' · 근거: ' + esc(e.src) + calLink + '</div>' +
        '</div></article>';
    }).join('');

    // TBD cards
    $('#tbdList').innerHTML = EVS.filter(function (e) { return e.kind === 'tbd'; }).map(function (e) {
      return '<article class="tbd-card"><div class="tbd-date">' + esc(fmtKoDate(e.date)) + (e.end && e.end !== e.date ? ' ~ ' + esc(fmtKoDate(e.end)) : '') + '</div>' +
        '<h4>' + esc(e.title) + '</h4><p>' + esc(e.desc) + '</p><div class="tbd-src">근거: ' + esc(e.src) + '</div></article>';
    }).join('');

    // registered in company calendar
    $('#calRegistered').innerHTML = EVS.filter(function (e) { return e.cal; }).map(function (e) {
      return '<article class="arc-card" style="padding:12px 15px">' +
        '<div class="arc-top"><span class="arc-no">' + esc(fmtKoDate(e.date)) + (e.end && e.end !== e.date ? ' ~ ' + esc(fmtKoDate(e.end)) : '') + '</span>' +
        '<span class="arc-badges"><span class="badge badge--high">전사 캘린더 등록</span></span></div>' +
        '<h3 class="arc-name" style="font-size:14px">' + esc(e.title) + '</h3>' +
        '<div class="arc-meta"><a class="cal-link" href="' + e.link + '" target="_blank" rel="noopener noreferrer">전사 캘린더에서 보기 ↗</a></div></article>';
    }).join('');
  })();

  /* ---------------- init ---------------- */
  renderArchive();
  renderCheckChips();
  renderCheck();
  renderProdChips();
  renderProd();
  initCharts();

  var initial = (location.hash || '').replace('#', '');
  if (TAB_NAMES.indexOf(initial) !== -1 && initial !== 'overview') switchTab(initial, false);
  else switchTab('overview', false);

  window.__sfReady = true;
})();
