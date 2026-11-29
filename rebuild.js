/* 커서 무리 다시 짓기 — 크롬 확장 'Swarm Rebuild' 의 작용 화면처럼(2026-11-12 소유자 요청).
   이름표 없는 색 커서 여럿(넓은 화면 14, 좁은 화면 9 — 2026-11-12 줄여서 짓는 모습이 오래 보이게)이 화면을 나눠 짓는다.
   - 큰 바탕 칸: 십자 커서로 왼쪽 위에서 끌어 그림 — 파란 1px 선택 틀, 네 모서리 흰 손잡이, 아래 가운데 파란 크기 표(가로 × 세로).
     다 그리면 빨간 기준선이 틀 가장자리에 잠깐 붙음(맞춤).
   - 글·숫자 조각: I 자 커서로 파란 틀 안에서 한 글자씩 치는 것처럼 왼쪽부터 드러냄(깜박이는 글자 막대).
   - 단추·입력칸·아이콘 조각: 화살표 커서가 가서 눌러 놓음.
   - 일이 없는 커서는 마지막 작업 자리 둘레를 무리 지어 빙빙 돎.
   역할(속으로만): 바탕 · 글 · 숫자 · 단추·입력칸 · 그 밖 — 커서마다 하나씩 돌려 맡고, 자기 몫을 끝내면 남은 일을 돕는다.
   prepare(root): root 안의 조각(.pc)을 모두 숨김. team(바탕, 조각): 바탕 먼저, 나머지는 무작위. cancel(): 남은 조각을 바로 다 보이게. */
(function (g) {
  "use strict";
  var S = g.OJSite;
  var COLORS = ["#F24E1E", "#A259FF", "#1ABCFE", "#0ACF83", "#FF7262", "#FFC700", "#9747FF", "#E8467C", "#14AE5C", "#0D99FF", "#FF8A00", "#00B5CE"];
  var ROLE = { t: 1, n: 2, f: 3, o: 4 };                    // 조각 종류(data-k) → 역할 번호. 0 은 바탕
  var TYPE = { t: 1, n: 1 };                                 // 치는 것처럼 드러낼 조각(글·숫자)
  var SVG = '<svg viewBox="0 0 24 24" width="22" height="22">' +
    '<g class="t-arrow"><path d="M4.6 3.9C4.2 3.1 4.9 2.4 5.7 2.8l13.9 6.2c.9.4.8 1.7-.2 1.9l-5.9 1.5c-.5.1-.9.5-1 1l-1.5 5.9c-.2 1-1.5 1.1-1.9.2z"/></g>' +
    '<g class="t-cross"><path class="u" d="M12 4v16M4 12h16"/><path class="o" d="M12 4v16M4 12h16"/></g>' +
    '<g class="t-ibeam"><path class="u" d="M9 4.5h6M12 4.5v15M9 19.5h6"/><path class="o" d="M9 4.5h6M12 4.5v15M9 19.5h6"/></g></svg>';
  var HOT = { arrow: [5, 3.5], cross: [12, 12], ibeam: [12, 12] };

  function ease(k) { return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }
  function easeOut(k) { return 1 - Math.pow(1 - k, 3); }
  function div(cls, html) { var d = document.createElement("div"); d.className = cls; if (html) d.innerHTML = html; return d; }

  function Crew(stage) {
    var me = this;
    this.stage = stage; this.speed = 1;   /* 1배속(2026-11-12 소유자: 너무 빨라서 줄임) */ this.follow = false; this.run = 0; this.units = []; this.px = null; this.home = { x: 0, y: 0 };
    var many = (stage.clientWidth || 1040) >= 640 ? 14 : 9;
    var lay = this.layer = div("crew"); lay.setAttribute("aria-hidden", "true");
    this.people = [];
    for (var i = 0; i < many; i++) {
      var c = COLORS[i % COLORS.length];
      var box = div("mq", "<i></i><i></i><i></i><i></i><b></b>");
      var caret = div("caret"), gh = div("gd h"), gv = div("gd v");
      var el = div("who", SVG); el.style.setProperty("--c", c);
      [gh, gv, box, caret, el].forEach(function (x) { lay.appendChild(x); });
      this.people.push({
        el: el, box: box, badge: box.lastChild, caret: caret, gh: gh, gv: gv, x: -40, y: -40, busy: false, tool: "",
        role: i % 5, ring: 46 + (i * 37 % 70), spin: (i % 2 ? 1 : -1) * (0.55 + (i * 13 % 7) / 10), phase: i / many * Math.PI * 2
      });
      this.setTool(this.people[i], "arrow");
    }
    stage.appendChild(lay);
    stage.addEventListener("pointermove", function (e) { if (!me.follow) { me.px = null; return; } var r = stage.getBoundingClientRect(); me.px = { x: e.clientX - r.left, y: e.clientY - r.top }; });
    stage.addEventListener("pointerleave", function () { me.px = null; });
    var last = 0;
    (function loop(now) {                       // 쉬는 커서는 작업 자리 둘레를 무리 지어 돌고, 모든 커서 위치를 그린다
      var dt = Math.min(0.05, (now - last) / 1000 || 0), t = now / 1000; last = now;
      me.people.forEach(function (p) {
        if (!p.busy && me.on) {
          var c = me.px || me.home, a = p.phase + t * p.spin, k = Math.min(1, dt * 3.2);
          var tx = c.x + Math.cos(a) * p.ring, ty = c.y + Math.sin(a) * p.ring * 0.62;
          p.x += (tx - p.x) * k; p.y += (ty - p.y) * k;
        }
        var h = HOT[p.tool] || HOT.arrow;
        p.el.style.transform = "translate(" + (p.x - h[0]).toFixed(1) + "px," + (p.y - h[1]).toFixed(1) + "px)";
      });
      requestAnimationFrame(loop);
    })(0);
  }

  Crew.prototype.setTool = function (p, t) { if (p.tool !== t) { p.tool = t; p.el.setAttribute("data-t", t); } };
  Crew.prototype.show = function (on) {
    var was = this.on; this.on = on; this.layer.hidden = !on;
    if (on && !was) {                           // 양옆 두 무리로 들어와 가운데서 섞임
      var w = this.stage.clientWidth, h = this.stage.clientHeight, n = this.people.length; this.home = { x: w / 2, y: h / 2 };
      this.people.forEach(function (p, i) { p.x = i % 2 ? w + 30 + (i % 5) * 14 : -30 - (i % 5) * 14; p.y = h * (0.25 + 0.5 * i / n); });
    }
  };

  /* 시간 */
  Crew.prototype.ms = function (v) { return v / this.speed; };
  Crew.prototype.wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  Crew.prototype.tween = function (ms, fn, my) {
    var me = this;
    return new Promise(function (res) {
      var t0 = performance.now(), end = false;
      function fin(ok) { if (!end) { end = true; res(ok); } }
      (function f(now) {
        if (end) return; if (my !== me.run) return fin(false);
        var k = Math.min(1, (now - t0) / ms); fn(k);
        if (k < 1) requestAnimationFrame(f); else fin(true);
      })(t0);
      setTimeout(function () { if (!end) { if (my === me.run) fn(1); fin(my === me.run); } }, ms + 400);   // 숨은 탭에서 rAF 가 멈춰도 끝나게
    });
  };
  /* 살짝 휘어 날아가기 */
  Crew.prototype.move = function (p, x, y, my) {
    var fx = p.x, fy = p.y, d = Math.hypot(x - fx, y - fy), bend = (Math.random() - 0.5) * Math.min(80, d * 0.25);
    var nx = d ? -(y - fy) / d : 0, ny = d ? (x - fx) / d : 0;
    return this.tween(this.ms(110 + d / 1.7), function (k) {
      var e = ease(k), s = Math.sin(Math.PI * e) * bend;
      p.x = fx + (x - fx) * e + nx * s; p.y = fy + (y - fy) * e + ny * s;
    }, my);
  };
  Crew.prototype.rect = function (el) {
    var s = this.stage.getBoundingClientRect(), r = el.getBoundingClientRect();
    return { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height, vis: r.width > 0 && r.top - s.top < s.height - 8 && r.bottom > s.top + 8 };
  };

  /* 조각 고르기·숨기기 */
  Crew.prototype.prepare = function (root) {
    var units = [].map.call(root.querySelectorAll(".pc"), function (el) { el.classList.add("rb-h"); return { el: el }; });
    this.units = this.units.concat(units);
    return units;
  };
  function reveal(u) {
    if (u.done) return; u.done = true;
    u.el.classList.remove("rb-h"); u.el.style.clipPath = "";
  }

  /* 선택 틀 그리기 */
  function frame(p, x, y, w, h, badge) {
    var b = p.box; b.style.display = "block";
    b.style.transform = "translate(" + x + "px," + y + "px)"; b.style.width = w + "px"; b.style.height = h + "px";
    b.classList.toggle("nb", !badge);
    if (badge) p.badge.textContent = Math.round(w) + " × " + Math.round(h);
  }

  /* 역할 나눠 짓기: 바탕 칸 먼저, 겹치는 바탕이 놓인 뒤에만 조각을 붙인다. 저마다 자기 몫에서 무작위로 고르고, 다 하면 남은 일을 돕는다 */
  Crew.prototype.team = function (tiles, adds) {
    var me = this, my = this.run, all = tiles.concat(adds);
    if (!all.length) return Promise.resolve(true);
    function box(u) { var r = u.el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }
    function hit(a, b) { return a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]; }
    tiles.forEach(function (u) { u.role = 0; u.big = true; u.bx = box(u); });
    adds.forEach(function (u) {
      var k = u.el.getAttribute("data-k"); u.role = ROLE[k] == null ? 4 : ROLE[k]; u.type = !!TYPE[k];
      var b = box(u); u.need = tiles.filter(function (t) { return hit(b, t.bx); });
    });
    function ready(u) { return !u.taken && (!u.need || u.need.every(function (t) { return t.done; })); }
    function pick(p) {
      var mine = all.filter(function (u) { return u.role === p.role && !u.taken; });
      var pool = mine.length ? mine.filter(ready) : all.filter(ready);
      if (!pool.length) return null;
      var u = pool[Math.floor(Math.random() * pool.length)]; u.taken = true; return u;
    }
    function work(p, i) {
      return (async function () {
        await me.wait(me.ms(i * 35));                              // 한꺼번에 튀어 나가지 않게 조금씩 늦게
        while (my === me.run) {
          var u = pick(p);
          if (!u) { if (all.every(function (x) { return x.taken; })) break; p.busy = false; me.setTool(p, "arrow"); await me.wait(60); continue; }
          p.busy = true;
          await me.unit(p, u, my);
          reveal(u);
        }
        p.busy = false; me.setTool(p, "arrow");
      })();
    }
    return Promise.all(this.people.map(work)).then(function () { me.units = me.units.filter(function (u) { return !u.done; }); return my === me.run; });   // 다 붙인 조각은 목록에서 뺌(반복 재생)
  };
  /* 예전 이름: 순서대로 짓기 */
  Crew.prototype.build = function (units) { return this.team([], units); };

  Crew.prototype.unit = async function (p, u, my) {
    var r = this.rect(u.el), me = this;
    if (!r.vis) { await this.wait(8); return; }
    this.home = { x: r.x + r.w / 2, y: r.y + r.h / 2 };
    var small = r.w * r.h < 900 || Math.min(r.w, r.h) < 6;

    if (u.type && !small) {                                        // 글·숫자: I 자 커서로 한 글자씩
      this.setTool(p, "arrow");
      await this.move(p, r.x, r.y + r.h / 2, my); if (my !== this.run) return;
      this.setTool(p, "ibeam");
      frame(p, r.x, r.y, r.w, r.h, false);
      var ch = Math.max(8, Math.min(r.h - 2, 22));
      p.caret.style.display = "block"; p.caret.style.height = ch + "px";
      u.el.style.clipPath = "inset(0 100% 0 0)"; u.el.classList.remove("rb-h");
      await this.tween(this.ms(Math.max(160, Math.min(900, r.w * 7))), function (k) {
        var steps = Math.max(2, Math.round(r.w / 9)), q = Math.round(k * steps) / steps, cx = r.x + r.w * q;
        u.el.style.clipPath = "inset(0 " + ((1 - q) * 100).toFixed(1) + "% 0 0)";
        p.caret.style.transform = "translate(" + cx + "px," + (r.y + (r.h - ch) / 2) + "px)";
        p.x = cx + 1; p.y = r.y + r.h / 2;
      }, my);
      u.el.style.clipPath = "";
      p.caret.style.display = "none"; p.box.style.display = "none";
      return;
    }
    if (!u.big && small) {                                         // 작은 것: 가서 눌러 놓음
      this.setTool(p, "arrow");
      await this.move(p, r.x + r.w / 2, r.y + r.h / 2, my); if (my !== this.run) return;
      u.el.classList.add("rb-pop"); u.el.classList.remove("rb-h");
      p.el.classList.remove("tap"); void p.el.offsetWidth; p.el.classList.add("tap");
      await this.wait(this.ms(60)); return;
    }
    // 상자: 십자 커서로 끌어 그림(크기 표) → 맞춤 기준선
    this.setTool(p, "arrow");
    await this.move(p, r.x, r.y, my); if (my !== this.run) return;
    this.setTool(p, "cross");
    await this.tween(this.ms(Math.min(u.big ? 1100 : 620, 200 + Math.sqrt(r.w * r.h) * (u.big ? 1.1 : 0.8))), function (k) {
      var e = easeOut(k), w = Math.max(1, r.w * e), h = Math.max(1, r.h * e);
      frame(p, r.x, r.y, w, h, true);
      p.x = r.x + w; p.y = r.y + h;
    }, my);
    u.el.classList.add("rb-pop"); u.el.classList.remove("rb-h");
    p.gh.style.transform = "translateY(" + r.y + "px)"; p.gv.style.transform = "translateX(" + r.x + "px)";
    p.gh.classList.add("on"); p.gv.classList.add("on");
    await this.wait(this.ms(u.big ? 260 : 140));
    p.gh.classList.remove("on"); p.gv.classList.remove("on");
    p.box.style.display = "none";
  };

  /* 멈추고 남은 조각을 모두 보이게 */
  Crew.prototype.cancel = function () {
    var me = this;
    this.run++;
    this.units.forEach(reveal); this.units = [];
    this.people.forEach(function (p) { p.busy = false; p.box.style.display = "none"; p.caret.style.display = "none"; p.gh.classList.remove("on"); p.gv.classList.remove("on"); me.setTool(p, "arrow"); });
  };

  S.Crew = Crew;
})(window);
