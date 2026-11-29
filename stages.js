/* 에듀파인 부스터 소개 사이트: 판 단계 그림.
   각 단계는 960×600 화면 스케치를 "조각(op) 목록"으로 만든다 — 상자(box)·글(txt)·바탕(flow). 커서 무리(build.js)가 이 조각을
   하나씩 그려(상자는 끌어서, 글은 타자로) 화면을 다시 짓는다. 실제 화면 캡처가 아니라 단계마다 무엇이 생겼는지 보여 주는 그림이고,
   숫자·이름은 모두 예시다. 판 번호·날짜는 GitHub 기록(lysbone609-stack/edufine-booster)에서 고름. */
(function (g) {
  "use strict";
  var W = 960, H = 600;
  var C = {
    page: "#eef1f6", navy: "#24427a", navy2: "#1b335f", menu: "#d9dfe8", tree: "#f4f6f9", line: "#cfd6e0", white: "#ffffff",
    text: "#2b3546", sub: "#7a8699", brand: "#1747c9", brand2: "#0b64c0", sky: "#9fd8ff", sky2: "#d3ecff", surface: "#f6faff",
    ok: "#1baf7a", warn: "#eb6834", bad: "#c62f2f", amber: "#f2b233"
  };
  var FONT = '"Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';

  /* 조각 모으기: 아래 그리기 도우미는 그리지 않고 OPS 에 쌓는다(x 는 예전 꼴을 지키려고 받기만 함) */
  var OPS = null, MEASURE = null;
  function push(o) { o.k = JSON.stringify(o); OPS.push(o); }
  function box(x, c, a, b, w, h, r) { push({ t: "box", c: c, a: a, b: b, w: w, h: h, r: r || 0 }); }
  function txt(x, s, a, b, size, color, weight) { push({ t: "txt", s: s, a: a, b: b, size: size, c: color || C.text, wt: weight || 600 }); }
  function textW(s, size, wt) {
    if (!MEASURE && typeof document !== "undefined") MEASURE = document.createElement("canvas").getContext("2d");
    if (!MEASURE) return s.length * size;
    MEASURE.font = wt + " " + size + "px " + FONT; return MEASURE.measureText(s).width;
  }
  function lines(x, a, b, w, n, gap, color) { for (var i = 0; i < n; i++) box(x, color || C.line, a, b + i * gap, w, 2); }
  function pill(x, s, a, b, on) {
    var w = textW(s, 15, 700) + 28;
    box(x, on ? C.brand : C.sky2, a, b, w, 30, 15); txt(x, s, a + 14, b + 15, 15, on ? C.white : C.brand2, 700);
    return w;
  }
  function bar(x, a, b, w, ratio, color) { box(x, C.sky2, a, b, w, 14, 7); box(x, color || C.brand, a, b, Math.max(14, w * ratio), 14, 7); }
  function flow(x, a, b, w, h) { push({ t: "flow", a: a, b: b, w: w, h: h }); }   /* 부스터 바탕(디자인 시스템 eb-bg-flow 를 흉내) */

  /* 조각 하나 그리기. p(0~1): 상자·바탕은 진하기, 글은 쳐진 글자 수 */
  function rrect(x, a, b, w, h, r) {
    x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r);
    x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath();
  }
  function paintOp(x, o, p) {
    if (p <= 0) return;
    if (o.t === "txt") {
      var n = p >= 1 ? o.s.length : Math.ceil(o.s.length * p);
      x.fillStyle = o.c; x.font = o.wt + " " + o.size + "px " + FONT; x.textBaseline = "middle"; x.fillText(o.s.slice(0, n), o.a, o.b);
      return;
    }
    x.globalAlpha = Math.min(1, p);
    if (o.t === "flow") {
      x.fillStyle = C.surface; x.fillRect(o.a, o.b, o.w, o.h);
      var gr = x.createRadialGradient(o.a + o.w * 0.15, o.b + o.h * 0.1, 10, o.a + o.w * 0.15, o.b + o.h * 0.1, o.w * 0.55);
      gr.addColorStop(0, C.sky); gr.addColorStop(1, "rgba(246,250,255,0)"); x.fillStyle = gr; x.fillRect(o.a, o.b, o.w, o.h);
      gr = x.createRadialGradient(o.a + o.w * 0.9, o.b + o.h * 0.85, 10, o.a + o.w * 0.9, o.b + o.h * 0.85, o.w * 0.5);
      gr.addColorStop(0, "#8ccfff"); gr.addColorStop(1, "rgba(246,250,255,0)"); x.fillStyle = gr; x.fillRect(o.a, o.b, o.w, o.h);
    } else {
      x.fillStyle = o.c;
      if (o.r) { rrect(x, o.a, o.b, o.w, o.h, Math.min(o.r, o.w / 2, o.h / 2)); x.fill(); } else x.fillRect(o.a, o.b, o.w, o.h);
    }
    x.globalAlpha = 1;
  }
  /* 글 조각의 너비(커서가 글 끝을 따라가게) */
  function opWidth(o) { return o.t === "txt" ? textW(o.s, o.size, o.wt) : o.w; }

  /* 원래 에듀파인 틀: 위 띠·메뉴 줄·왼쪽 메뉴 나무·가운데 표 */
  function frame(x, opt) {
    opt = opt || {};
    box(x, C.page, 0, 0, W, H);
    box(x, C.navy, 0, 0, W, 54); txt(x, "K-에듀파인", 24, 27, 22, C.white, 800);
    ["학교회계", "예산", "지출", "세입", "계약", "결산"].forEach(function (m, i) { txt(x, m, 220 + i * 92, 27, 16, "#c9d6ee", 600); });
    box(x, C.menu, 0, 54, W, 34);
    ["업무포털", "공지", "결재함", "문서함"].forEach(function (m, i) { txt(x, m, 24 + i * 96, 71, 14, C.text, 600); });
    if (!opt.noTree) {
      box(x, C.tree, 0, 88, 190, H - 88); box(x, C.line, 190, 88, 2, H - 88);
      for (var i = 0; i < 13; i++) { box(x, i % 4 ? "#c3ccd8" : "#9aa7b9", i % 4 ? 34 : 18, 112 + i * 34, i % 4 ? 120 : 140, 10, 5); }
    }
    if (!opt.noGrid) {
      var gx = opt.noTree ? 24 : 214, gw = W - gx - 24;
      box(x, C.white, gx, 108, gw, 44, 4); box(x, "#c3ccd8", gx + 16, 124, 160, 12, 6); box(x, C.navy2, gx + gw - 92, 118, 76, 24, 4);
      box(x, C.white, gx, 166, gw, H - 190, 4); box(x, "#dfe5ee", gx, 166, gw, 34);
      lines(x, gx, 228, gw, 11, 32, "#e3e8ef");
      for (var r = 0; r < 11; r++) for (var k = 0; k < 4; k++) box(x, "#c9d1dc", gx + 20 + k * (gw / 4), 212 + r * 32, gw / 4 - 60, 9, 4);
    }
  }
  function boosterBar(x, tabs, on) {               /* 부스터 탭 줄(0.39.8 부터 화면 아래 → 지금은 위) */
    box(x, C.white, 0, 88, W, 50); box(x, C.sky2, 0, 137, W, 2);
    var a = 20; tabs.forEach(function (t, i) { a += pill(x, t, a, 98, i === (on || 0)) + 8; });
  }
  function card(x, a, b, w, h, title) {
    box(x, "rgba(28,43,74,0.08)", a + 2, b + 4, w, h, 14); box(x, C.white, a, b, w, h, 14);
    if (title) txt(x, title, a + 18, b + 26, 17, C.text, 700);
  }

  var STAGES = [
    { ver: "원래 화면", date: "", title: "부스터 없는 K-에듀파인",
      desc: "메뉴를 찾아 들어가고, 표를 하나씩 열어 보던 화면.",
      draw: function (x) { frame(x); } },
    { ver: "0.x", date: "2026-10-11", title: "농협 잔액이 에듀파인에",
      desc: "통장 잔액을 에듀파인 화면 위에 띄우고, 세션이 끊기지 않게 자동 연장.",
      draw: function (x) {
        frame(x);
        card(x, 600, 104, 336, 132, "농협 학교 통장");
        txt(x, "12,345,670원", 618, 176, 34, C.brand, 800); txt(x, "오늘 09:12 기준", 620, 212, 14, C.sub, 600);
        box(x, C.ok, 760, 560, 176, 28, 14); txt(x, "세션 자동 연장", 784, 574, 14, C.white, 700);
      } },
    { ver: "0.39.8", date: "2026-10-12", title: "부스터 탭 줄",
      desc: "공지 자리에 부스터 메인 탭. 예산·통장·급여를 탭 하나로.",
      draw: function (x) {
        frame(x, { noGrid: true });
        flow(x, 192, 88, W - 192, H - 140);
        box(x, C.white, 192, H - 52, W - 192, 52); var a = 210;
        ["메인", "예산", "통장", "급여", "점검"].forEach(function (t, i) { a += pill(x, t, a, H - 41, i === 0) + 8; });
        card(x, 216, 112, 340, 180, "오늘 할 일"); lines(x, 236, 160, 290, 4, 30, C.sky2);
        card(x, 576, 112, 360, 180, "통장 잔액"); txt(x, "12,345,670원", 596, 190, 30, C.brand, 800);
        card(x, 216, 312, 720, 220, "결재 진행"); for (var i = 0; i < 4; i++) bar(x, 236, 366 + i * 40, 640, [0.8, 0.45, 0.62, 0.3][i]);
      } },
    { ver: "0.52.1", date: "2026-10-13", title: "첫 스토어 판",
      desc: "크롬 웹 스토어에 처음 올린 판. 디자인 시스템과 움직이는 바탕.",
      draw: function (x) {
        frame(x, { noTree: true, noGrid: true }); boosterBar(x, ["메인", "예산", "통장", "급여", "점검", "도움말"]);
        flow(x, 0, 140, W, H - 140);
        card(x, 24, 160, 290, 200, "예산"); bar(x, 44, 230, 250, 0.64); bar(x, 44, 264, 250, 0.41); bar(x, 44, 298, 250, 0.85, C.warn);
        card(x, 334, 160, 290, 200, "통장"); txt(x, "12,345,670원", 354, 240, 28, C.brand, 800);
        card(x, 644, 160, 292, 200, "급여"); for (var i = 0; i < 4; i++) box(x, C.sky2, 664, 214 + i * 34, 250, 18, 9);
        card(x, 24, 380, 912, 196, "결재 문서"); lines(x, 44, 430, 872, 4, 34, C.sky2);
      } },
    { ver: "0.73.0", date: "2026-10-21", title: "예산 대시보드",
      desc: "세부사업마다 지급·집행 두 겹 게이지와 목표선. 나이스 복무 달력.",
      draw: function (x) {
        frame(x, { noTree: true, noGrid: true }); boosterBar(x, ["메인", "예산", "통장", "급여", "복무"], 1);
        flow(x, 0, 140, W, H - 140);
        card(x, 24, 160, 560, 416, "세부사업 집행률");
        ["교육과정 운영", "방과후학교", "시설 유지관리", "교무행정 지원", "급식 운영"].forEach(function (n, i) {
          var y = 214 + i * 70; txt(x, n, 44, y, 15, C.text, 700);
          bar(x, 44, y + 18, 500, [0.82, 0.55, 0.92, 0.4, 0.7][i], C.sky); bar(x, 44, y + 18, 500, [0.65, 0.45, 0.85, 0.33, 0.69][i], i === 2 ? C.warn : C.brand);
          box(x, C.text, 44 + 500 * 0.75, y + 12, 3, 26);
        });
        card(x, 604, 160, 332, 416, "복무 달력");
        for (var r = 0; r < 5; r++) for (var c = 0; c < 7; c++) {
          box(x, (r * 7 + c) % 9 === 3 ? C.sky : C.surface, 622 + c * 44, 206 + r * 70, 38, 60, 8);
          if ((r * 7 + c) % 5 === 1) box(x, C.ok, 628 + c * 44, 246 + r * 70, 26, 8, 4);
        }
      } },
    { ver: "0.87 ~ 0.90", date: "2026-10-26", title: "에듀파인 화면 안 도움",
      desc: "품의등록에 [비슷한 품의]·[계약 방법], 목록에 기한·N일째, 나만의 달력.",
      draw: function (x) {
        frame(x, { noGrid: true });
        box(x, C.white, 214, 108, 500, 468, 6); txt(x, "품의등록", 234, 132, 18, C.text, 800);
        var a = 380; a += pill(x, "비슷한 품의", a, 117, true) + 8; pill(x, "계약 방법", a, 117, false);
        for (var i = 0; i < 6; i++) { box(x, "#e3e8ef", 234, 170 + i * 58, 90, 34, 4); box(x, C.white, 334, 170 + i * 58, 360, 34); box(x, C.line, 334, 202 + i * 58, 360, 2); }
        card(x, 730, 108, 206, 468, "나만의 달력");
        ["원천세 신고", "4대보험 납부", "물품 정기 점검", "결산 준비"].forEach(function (t, i) {
          box(x, [C.brand, C.ok, C.amber, C.warn][i], 748, 150 + i * 86, 6, 60, 3); txt(x, t, 764, 168 + i * 86, 15, C.text, 700);
          txt(x, ["매월 10일", "매월 10일", "D-6", "D-21"][i], 764, 196 + i * 86, 14, C.sub, 600);
        });
        box(x, C.warn, 596, 456, 98, 26, 13); txt(x, "5일째", 624, 469, 13, C.white, 700);
      } },
    { ver: "1.1.0", date: "2026-11-04", title: "통장 입출금 대조",
      desc: "에듀파인 현금출납부와 농협 거래를 한 건씩 맞춰 보고 차이 난 날을 먼저.",
      draw: function (x) {
        frame(x, { noTree: true, noGrid: true }); boosterBar(x, ["메인", "예산", "통장", "급여", "복무", "카드"], 2);
        flow(x, 0, 140, W, H - 140);
        card(x, 24, 160, 420, 416, "에듀파인 현금출납부"); card(x, 516, 160, 420, 416, "농협 거래내역");
        for (var i = 0; i < 8; i++) {
          var y = 210 + i * 44, ok = i !== 2 && i !== 5;
          box(x, C.surface, 40, y, 388, 32, 8); box(x, C.surface, 532, y, 388, 32, 8);
          box(x, "#b8c4d6", 56, y + 12, 140, 9, 4); box(x, "#b8c4d6", 548, y + 12, 140, 9, 4);
          box(x, ok ? C.ok : C.bad, 444, y + 14, 72, 4, 2);
          box(x, ok ? C.ok : C.bad, 470, y + 6, 20, 20, 10);
        }
      } },
    { ver: "1.3.0", date: "2026-11-06", title: "PC 프로그램과 기안문",
      desc: "기안서 창에 [맞춤법 검사]·[기안문 만들기]. AI 모델은 이 PC 안에서만.",
      draw: function (x) {
        box(x, "#3b4a63", 0, 0, W, H);
        box(x, C.white, 40, 40, 560, 520, 8); box(x, "#e9edf3", 40, 40, 560, 40, 8); txt(x, "기안서", 60, 60, 16, C.text, 700);
        var a = 268; a += pill(x, "맞춤법 검사", a, 45, false) + 8; pill(x, "기안문 만들기", a, 45, true);
        lines(x, 70, 120, 500, 10, 36, "#e3e8ef"); for (var i = 0; i < 9; i++) box(x, "#c3ccd8", 70, 106 + i * 36, 140 + (i * 53) % 330, 10, 5);
        box(x, "rgba(198,47,47,0.18)", 220, 176, 70, 22, 4); box(x, "rgba(235,104,52,0.2)", 120, 248, 90, 22, 4);
        box(x, "rgba(28,43,74,0.25)", 632, 128, 300, 400, 12); box(x, C.white, 626, 120, 300, 400, 12);
        box(x, C.brand, 626, 120, 300, 60, 12); box(x, C.brand, 626, 160, 300, 20); txt(x, "에듀파인 부스터", 646, 150, 18, C.white, 800);
        var b = 646; b += pill(x, "홈", b, 196, true) + 8; pill(x, "설정", b, 196, false);
        card(x, 642, 244, 268, 116, "브라우저 연결"); box(x, C.ok, 662, 304, 100, 28, 14); txt(x, "연결됨", 686, 318, 14, C.white, 700);
        card(x, 642, 376, 268, 128, "AI 모델"); box(x, C.brand, 662, 440, 150, 32, 16); txt(x, "준비됨", 702, 456, 14, C.white, 700);
      } },
    { ver: "1.3.9", date: "2026-11-11", title: "지금의 에듀파인 부스터",
      desc: "견적서로 품의를 자동 작성하고, 공문 규칙으로 검사하고, 카드 결제일로 대조.",
      draw: function (x) { finalSketch(x); } }
  ];

  /* 마지막 단계: 체험 화면(demo.js)과 같은 배치 — 입자가 다 모이면 이 자리에 진짜 화면이 겹쳐 뜬다 */
  function finalSketch(x) {
    box(x, C.page, 0, 0, W, H);
    box(x, C.brand, 0, 0, W, 56); txt(x, "에듀파인 부스터", 24, 28, 20, C.white, 800);
    box(x, "rgba(255,255,255,0.18)", W - 214, 14, 190, 28, 14); txt(x, "예시초등학교 · 행정실", W - 198, 28, 13, C.white, 700);
    box(x, C.white, 0, 56, W, 52);
    var a = 16; ["예산", "품의", "자동 품의", "공문 검사", "통장", "법인카드", "달력", "문서"].forEach(function (t, i) { a += pill(x, t, a, 67, i === 0) + 6; });
    flow(x, 0, 108, W, H - 108);
    card(x, 20, 126, 216, 104, "올해 예산"); txt(x, "130,200,000", 38, 196, 22, C.brand, 800);
    card(x, 252, 126, 216, 104, "집행"); txt(x, "86,050,000", 270, 196, 22, C.brand, 800);
    card(x, 484, 126, 216, 104, "집행률"); txt(x, "66.1%", 502, 196, 24, C.ok, 800);
    card(x, 716, 126, 224, 104, "주의"); txt(x, "1개 사업", 734, 196, 22, C.warn, 800);
    card(x, 20, 246, 920, 334, "세부사업별 집행");
    for (var i = 0; i < 5; i++) {
      var y = 300 + i * 54; box(x, "#b8c4d6", 40, y, 150, 12, 6);
      bar(x, 220, y - 1, 600, [0.65, 0.45, 0.85, 0.33, 0.69][i], i === 2 ? C.warn : C.brand);
      box(x, "#b8c4d6", 850, y, 70, 12, 6);
    }
  }

  /* 단계마다: build = 조각 쌓기(위의 그리기 함수), ops() = 조각 목록(한 번 만들고 기억), draw(x) = 다 그린 그림 */
  STAGES.forEach(function (st) {
    var build = st.draw, cache = null;
    st.ops = function () { if (!cache) { OPS = []; build(null); cache = OPS; OPS = null; } return cache; };
    st.draw = function (x) { st.ops().forEach(function (o) { paintOp(x, o, 1); }); };
  });
  g.OJSite = g.OJSite || {};
  g.OJSite.STAGES = STAGES; g.OJSite.W = W; g.OJSite.H = H; g.OJSite.paintOp = paintOp; g.OJSite.opWidth = opWidth; g.OJSite.FONT = FONT;
  if (typeof module !== "undefined" && module.exports) module.exports = { STAGES: STAGES, W: W, H: H };
})(typeof window !== "undefined" ? window : globalThis);
