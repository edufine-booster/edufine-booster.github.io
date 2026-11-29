/* 체험 화면: 분석용 크롬에서 찍은 실제 에듀파인 화면. 이름·학교·가게·계좌·카드 번호는 찍기 전에 가명으로 바꿨다.
   장면(scenes.js)마다 사진 세 장 — 원래 화면(shots/<b>.webp, 통째로 보임), 부스터 화면(<k>.webp)과 그 큰 바탕(<k>-bg: 작은 요소를 떼어 내고 메운 것).
   바탕 칸(tiles)은 크게 한 번에, 작은 요소(add: 글 낱말·번호·단추·입력칸·알약)는 조각(.pc)으로 하나씩 얹는다.
   조각 = 같은 사진을 background-position 으로 잘라 보이는 <i>. 자리·크기는 사이트 CSP(style-src 'self') 때문에 JS 로 넣는다.
   html() 은 첫 모습(장면 틀과 설명 글) — tools/prerender.mjs 가 index.html 에 미리 넣는다. 조각은 브라우저에서 장면을 열 때 만든다(scene). */
(function (g) {
  "use strict";
  var S = g.OJSite = g.OJSite || {};
  var W = 1440, H = 780;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function html() {
    return "<div class=\"dm-view\">" + (S.SCENES || []).map(function (s, i) {
      return "<section class=\"dm-scene\" id=\"p-" + s.k + "\" role=\"img\" aria-label=\"" + esc(s.before + " → 에듀파인 부스터 " + s.name + ": " + s.desc) + "\"" + (i ? " hidden" : "") + "></section>";
    }).join("") + "</div>";
  }

  /* 조각 하나: 사진 src 의 [x,y,w,h] 부분을 같은 자리에 */
  function piece(src, r, cls) {
    var p = document.createElement("i"), st = p.style, x = r[0], y = r[1], w = r[2], h = r[3];
    p.className = "pc" + (cls ? " " + cls : "");
    if (r[4]) p.setAttribute("data-k", r[4]);                    // 조각 종류(t 글·n 숫자·f 단추·입력칸·o 그 밖) — 커서 역할 나누기
    st.left = x / W * 100 + "%"; st.top = y / H * 100 + "%"; st.width = w / W * 100 + "%"; st.height = h / H * 100 + "%";
    st.backgroundImage = "url(\"shots/" + src + ".webp\")";
    st.backgroundSize = W / w * 100 + "% " + H / h * 100 + "%";
    st.backgroundPosition = (w < W ? x / (W - w) * 100 : 0) + "% " + (h < H ? y / (H - h) * 100 : 0) + "%";
    return p;
  }
  function layer(cls) { var d = document.createElement("div"); d.className = "ly " + cls; return d; }

  /* 장면 열기: 원래 화면 사진 위에 숨긴 바탕 칸·요소 조각과 다 지은 사진을 깔아 둔다 */
  function scene(root, k) {
    var s = (S.SCENES || []).filter(function (x) { return x.k === k; })[0], sec = root.querySelector("#p-" + k);
    sec.textContent = "";
    var bb = layer("bb"), tl = layer("tl"), ap = layer("ap"), af = layer("af");
    bb.appendChild(piece(s.b, [0, 0, W, H]));
    s.tiles.forEach(function (r) { tl.appendChild(piece(k + "-bg", r, "rb-h")); });
    s.add.forEach(function (r) { ap.appendChild(piece(k, r, "rb-h")); });
    af.appendChild(piece(k, [0, 0, W, H]));
    af.hidden = true;
    [bb, tl, ap, af].forEach(function (x) { sec.appendChild(x); });
    return { el: sec, s: s, tiles: tl, add: ap, final: af };
  }
  function show(root, k) {
    (S.SCENES || []).forEach(function (s) { var x = root.querySelector("#p-" + s.k); x.hidden = s.k !== k; x.classList.remove("fade"); if (s.k !== k) x.textContent = ""; });
  }
  /* 앞 장면 위로 다음 장면(원래 화면)이 서서히 나타남. 다 나타나면 앞 장면을 치운다 */
  function fadeTo(root, k, ms) {
    var sec = root.querySelector("#p-" + k);
    sec.style.animationDuration = ms + "ms";
    sec.classList.add("fade"); sec.hidden = false;
    return new Promise(function (res) { setTimeout(function () { show(root, k); res(); }, ms + 30); });
  }

  S.demoHTML = html; S.scene = scene; S.showScene = show; S.fadeTo = fadeTo; S.SHOT = { w: W, h: H };
})(window);
