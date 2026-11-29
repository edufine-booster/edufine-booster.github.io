/* 리빌드 스웜: 단계 그림을 점(입자)으로 나눠, 다음 단계로 넘어갈 때 점들이 흩어졌다가 새 그림 자리로 다시 모인다.
   - 모든 단계는 같은 격자(STEP 칸마다 점 하나)에서 색을 뽑는다. 넘어갈 때 점마다 새 격자 자리를 섞어 정하고,
     바깥으로 부풀었다 들어오는 곡선(2차 베지어)으로 움직인다. 왼쪽 위에서 오른쪽 아래로 차례로 출발해 "다시 짓는" 느낌.
   - 그리기는 ImageData 하나에 픽셀을 직접 쓴다(점 6만 개도 가볍게). */
(function (g) {
  "use strict";
  var S = g.OJSite, W = S.W, H = S.H, STEP = 3, DOT = 2;
  var BG = [11, 13, 18];

  function Swarm(canvas) {
    this.cv = canvas; canvas.width = W; canvas.height = H;
    this.cx = canvas.getContext("2d");
    this.img = this.cx.createImageData(W, H);
    this.buf = new Uint32Array(this.img.data.buffer);
    this.bg = (255 << 24) | (BG[2] << 16) | (BG[1] << 8) | BG[0];
    var cols = Math.floor(W / STEP), rows = Math.floor(H / STEP), n = cols * rows;
    this.n = n; this.cols = cols;
    this.gx = new Float32Array(n); this.gy = new Float32Array(n);
    for (var i = 0; i < n; i++) { this.gx[i] = (i % cols) * STEP; this.gy[i] = Math.floor(i / cols) * STEP; }
    this.x = new Float32Array(n); this.y = new Float32Array(n);
    this.fx = new Float32Array(n); this.fy = new Float32Array(n); this.tx = new Float32Array(n); this.ty = new Float32Array(n);
    this.kx = new Float32Array(n); this.ky = new Float32Array(n); this.delay = new Float32Array(n);
    this.col = new Uint32Array(n); this.fcol = new Uint32Array(n); this.tcol = new Uint32Array(n); this.glow = new Uint32Array(n);
    this.cache = {};
    this.anim = null;
  }
  /* 단계 그림 → 격자 칸마다 색(ABGR) */
  Swarm.prototype.colors = function (k) {
    if (this.cache[k]) return this.cache[k];
    var off = document.createElement("canvas"); off.width = W; off.height = H;
    var x = off.getContext("2d"); S.STAGES[k].draw(x);
    var d = x.getImageData(0, 0, W, H).data, out = new Uint32Array(this.n);
    for (var i = 0; i < this.n; i++) {
      var p = ((this.gy[i] + 1) * W + this.gx[i] + 1) * 4;
      out[i] = (255 << 24) | (d[p + 2] << 16) | (d[p + 1] << 8) | d[p];
    }
    return (this.cache[k] = out);
  };
  Swarm.prototype.show = function (k) {          // 움직임 없이 바로 그 단계
    var c = this.colors(k);
    for (var i = 0; i < this.n; i++) { this.x[i] = this.gx[i]; this.y[i] = this.gy[i]; this.col[i] = c[i]; }
    this.anim = null; this.paint();
  };
  /* k 단계로 다시 짓기. ms 동안, 끝나면 done() */
  Swarm.prototype.go = function (k, ms, done) {
    var c = this.colors(k), n = this.n, self = this;
    /* 자리 섞기는 TILE×TILE 칸 묶음 안에서만: 점이 멀리 튀지 않고 물결처럼 흘러 다시 모인다(전체를 섞으면 지지직 잡음처럼 보임) */
    var TILE = 14, cols = this.cols, rows = Math.floor(n / cols), order = new Uint32Array(n), list = [];
    for (var ty = 0; ty < rows; ty += TILE) for (var tx = 0; tx < cols; tx += TILE) {
      list.length = 0;
      for (var r = ty; r < Math.min(rows, ty + TILE); r++) for (var q = tx; q < Math.min(cols, tx + TILE); q++) list.push(r * cols + q);
      var sh = list.slice();
      for (var a = sh.length - 1; a > 0; a--) { var b = (Math.random() * (a + 1)) | 0, t = sh[a]; sh[a] = sh[b]; sh[b] = t; }
      for (a = 0; a < list.length; a++) order[list[a]] = sh[a];
    }
    var cxm = W / 2, cym = H / 2;
    for (var i = 0; i < n; i++) {
      var to = order[i];
      this.fx[i] = this.x[i]; this.fy[i] = this.y[i]; this.fcol[i] = this.col[i];
      this.tx[i] = this.gx[to]; this.ty[i] = this.gy[to]; this.tcol[i] = c[to]; this.glow[i] = glow(c[to]);
      /* 가운데를 도는 소용돌이: 중심에서 본 방향의 수직으로 밀었다가 들어온다 */
      var mx = (this.fx[i] + this.tx[i]) / 2, my = (this.fy[i] + this.ty[i]) / 2, dx = mx - cxm, dy = my - cym;
      var d = Math.sqrt(dx * dx + dy * dy) || 1, swirl = (40 + Math.random() * 90) * (0.4 + d / 500);
      this.kx[i] = mx - (dy / d) * swirl + dx * 0.12 + (Math.random() - 0.5) * 30;
      this.ky[i] = my + (dx / d) * swirl + dy * 0.12 + (Math.random() - 0.5) * 30;
      this.delay[i] = ((this.tx[i] / W) * 0.65 + (this.ty[i] / H) * 0.35) * 0.48 + Math.random() * 0.05;
    }
    var t0 = performance.now(), dur = ms || 2400;
    this.anim = { k: k, done: done };
    function frame(now) {
      if (!self.anim || self.anim.k !== k) return;
      var T = (now - t0) / dur, all = true;
      for (var i = 0; i < n; i++) {
        var u = (T - self.delay[i]) / 0.47;
        if (u <= 0) { all = false; self.x[i] = self.fx[i]; self.y[i] = self.fy[i]; self.col[i] = self.fcol[i]; continue; }
        if (u >= 1) { self.x[i] = self.tx[i]; self.y[i] = self.ty[i]; self.col[i] = self.tcol[i]; continue; }
        all = false;
        var e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2, a = 1 - e;
        self.x[i] = a * a * self.fx[i] + 2 * a * e * self.kx[i] + e * e * self.tx[i];
        self.y[i] = a * a * self.fy[i] + 2 * a * e * self.ky[i] + e * e * self.ty[i];
        self.col[i] = e < 0.15 ? self.fcol[i] : e > 0.85 ? self.tcol[i] : self.glow[i];      // 나는 동안은 밝게
      }
      self.paint();
      if (all) { self.anim = null; if (done) done(); return; }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  };
  /* 날아가는 점 색: 도착할 색을 하늘색(#cfe9ff) 쪽으로 반쯤 밝힘 */
  function glow(c) {
    var r = c & 255, g2 = (c >> 8) & 255, b = (c >> 16) & 255;
    r = (r + 207) >> 1; g2 = (g2 + 233) >> 1; b = (b + 255) >> 1;
    return (255 << 24) | (b << 16) | (g2 << 8) | r;
  }
  Swarm.prototype.stop = function () { this.anim = null; };
  Swarm.prototype.paint = function () {
    var b = this.buf, n = this.n; b.fill(this.bg);
    /* 작게 보이는 화면(휴대폰)에서는 점 사이 틈이 줄무늬(모아레)로 보여서, 틈 없이 3칸으로 그린다 */
    var full = this.cv.clientWidth > 0 && this.cv.clientWidth < 720;
    for (var i = 0; i < n; i++) {
      var px = this.x[i] | 0, py = this.y[i] | 0;
      if (px < 0 || py < 0 || px >= W - 2 || py >= H - 2) continue;
      var c = this.col[i], o = py * W + px;
      b[o] = c; b[o + 1] = c; b[o + W] = c; b[o + W + 1] = c;
      if (full) { b[o + 2] = c; b[o + W + 2] = c; o += 2 * W; b[o] = c; b[o + 1] = c; b[o + 2] = c; }
    }
    this.cx.putImageData(this.img, 0, 0);
  };
  S.Swarm = Swarm; S.DOT = DOT;
})(window);
