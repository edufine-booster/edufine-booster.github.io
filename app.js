/* 첫 화면 차례(2026-11-12 소유자 요청). 단추 없이 자동 재생만, 1배속, 끝나면 처음부터 다시(계속 반복).
   장면마다: 부스터 없는 원래 에듀파인 화면(실제 사진, 그대로 보임) →
     ① 십자 커서들이 부스터 화면의 큰 바탕 칸을 끌어 그리고 → ② 나머지 커서가 글·숫자는 한 글자씩, 단추·아이콘은 눌러 붙임(rebuild.js team) → ③ 다 지은 부스터 화면 사진으로 맞춤 →
     다음 장면의 원래 화면이 서서히 나타남. 예산 대시보드 → 전체 예산 → 통장 현황 → 법인카드 → 급식 메뉴 → 공람 정리 → 문서등록대장 → 물품 대장 → 출장여비.
   왼쪽 아래 이름표는 "원래 화면" / 기능 이름만. 커서는 짓는 동안만 보이고 원래 화면에서는 숨는다.
   재생 중에는 마우스를 올리거나 눌러도 아무것도 바뀌지 않는다(무대는 누름을 받지 않음). 움직임 줄이기 설정이면 바로 마지막 화면. */
(function (g) {
  "use strict";
  var S = g.OJSite, SC = S.SCENES;
  var demo = document.getElementById("demo"), stage = document.getElementById("stage");
  var capTitle = document.getElementById("capTitle");
  var still = g.matchMedia && g.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var crew = new S.Crew(stage);

  /* 사진을 미리 받아 둔다. 장면을 열기 전에 그 장면 사진 세 장을 기다림(오래 걸리면 그냥 진행) */
  var imgs = {};
  function want(n) { if (!imgs[n]) { var im = new Image(); im.src = n; imgs[n] = im; } return imgs[n]; }
  function shots(s) { return ["shots/" + s.b + ".webp", "shots/" + s.k + ".webp", "shots/" + s.k + "-bg.webp"]; }
  SC.forEach(function (s) { shots(s).forEach(want); });
  function ready(s) {
    return Promise.race([Promise.all(shots(s).map(function (n) {
      var im = want(n); return im.complete ? null : (im.decode ? im.decode().catch(function () {}) : null);
    })), crew.wait(5000)]);
  }
  function cap(t) { capTitle.textContent = t; }

  async function play() {
    crew.follow = false;
    for (var round = 0; ; round++) {                                // 끝나면 첫 장면 원래 화면이 서서히 나타나며 처음부터 다시
      for (var i = 0; i < SC.length; i++) {
        var s = SC[i];
        await ready(s);
        var sc = S.scene(demo, s.k);
        if (i || round) await S.fadeTo(demo, s.k, crew.ms(600)); else S.showScene(demo, s.k);
        cap("원래 화면");                                           // 원래 화면에서는 커서를 보이지 않음
        await crew.wait(crew.ms(i || round ? 1000 : 1500));
        cap(s.tab);
        crew.show(true);                                            // 짓기 시작할 때 양옆에서 들어옴
        await crew.team(crew.prepare(sc.tiles), crew.prepare(sc.add)); // ① 큰 바탕 칸 먼저, ② 커서들이 역할대로 작은 요소를 무작위로
        await crew.wait(crew.ms(700));                              // 마지막 조각이 다 자리 잡은 걸 보여 준 뒤
        sc.final.hidden = false;                                    // ③ 다 지은 화면(천천히 겹침)
        crew.show(false);                                           // 다 지으면 커서를 없앰
        await crew.wait(crew.ms(3200));
      }
    }
  }

  if (still || !SC || !SC.length) {
    var last = SC[SC.length - 1]; S.showScene(demo, last.k); var f = S.scene(demo, last.k); f.final.hidden = false;
    crew.show(false); stage.classList.add("done");
  } else {
    var first = SC[0]; S.showScene(demo, first.k); S.scene(demo, first.k); cap("원래 화면"); crew.show(false);
    /* 화면에 보일 때 시작(아래로 내려 둔 채 새로고침하면 올라올 때 재생) */
    var io = "IntersectionObserver" in g ? new IntersectionObserver(function (en) {
      if (en[0].isIntersecting) { io.disconnect(); play(); }
    }, { threshold: 0.35 }) : null;
    if (io) io.observe(stage); else play();
  }
})(window);
