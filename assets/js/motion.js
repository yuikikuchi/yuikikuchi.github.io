/* ページを開いたときの動き。
   - 文字を1字ずつに分ける（名前・見出し。動かし方は style.css）
   - トップ：散らばった色紙のかけらが集まり、裏返りながら犬の絵になる（canvas に描く）
   各ページの「色紙が折れて開く」は CSS で動く（style.css の .fold）。ここでは、ますの縦横の比だけ渡す。
   「動きを減らす」設定のときは、<html> に anim が付かないので、何も動かさない。
   確かめ用：URL に ?t=900 を付けると、開いてから 900 ミリ秒の所で止めて見られる。 */
(function () {
  'use strict';

  var root = document.documentElement;
  var anim = root.classList.contains('anim');
  var m = /[?&]t=(\d+)/.exec(location.search);
  var freeze = m ? +m[1] : null;

  // 絵から拾った色
  var C = {
    cobalt: '#1d4fa3', sky: '#55aede', navy: '#0d1b4c',
    orange: '#f07830', amber: '#f0a050', yellow: '#f8d838', red: '#e83840', pink: '#f0b4bc'
  };

  /* ---- 文字を1字ずつに分ける ---- */
  var letterColors = [C.cobalt, C.orange, C.red, C.sky, C.amber, C.cobalt, C.red, C.orange, C.sky, C.cobalt];
  if (anim) {
    Array.prototype.forEach.call(document.querySelectorAll('[data-split]'), function (el) {
      var text = el.textContent;
      el.setAttribute('aria-label', text);   // 読み上げは、分ける前の言葉のまま
      el.textContent = '';
      var n = 0;
      text.split('').forEach(function (ch) {
        if (ch === ' ') { el.appendChild(document.createTextNode(' ')); return; }
        var s = document.createElement('span');
        s.className = 'ch';
        s.setAttribute('aria-hidden', 'true');
        s.style.setProperty('--i', n);
        s.style.setProperty('--c', letterColors[n % letterColors.length]);
        s.textContent = ch;
        el.appendChild(s);
        n++;
      });
    });
  }

  /* ---- 各ページ：開くときの色紙の、ますの幅と高さを CSS に渡す（対角線を軸に折るため） ---- */
  var cell = document.querySelector('.fold .cell');
  if (cell) {
    var fit = function () {
      var b = cell.getBoundingClientRect();
      if (b.width > 0 && b.height > 0) {
        root.style.setProperty('--fw', b.width.toFixed(2));
        root.style.setProperty('--fh', b.height.toFixed(2));
      }
    };
    fit();
    addEventListener('resize', fit);
    addEventListener('load', fit);
  }

  /* ---- 確かめ用：CSS の動きを、指定の時刻で止める ---- */
  if (freeze !== null && document.getAnimations) {
    requestAnimationFrame(function () {
      document.getAnimations().forEach(function (a) { a.pause(); a.currentTime = freeze; });
    });
  }

  /* ---- トップ：色紙のかけらが集まって、犬の絵になる ---- */
  var img = document.querySelector('.bg-dog');
  if (!img) return;

  var canvas = null;
  var ended = false;
  var onResize = null;
  function finish() {
    if (ended) return;
    ended = true;
    root.classList.remove('intro-pending');   // 本物の絵を出す（かけらの絵の真下に、同じ絵が出る）
    if (onResize) removeEventListener('resize', onResize);
    if (canvas) {
      var c = canvas;
      c.style.opacity = '0';
      setTimeout(function () { if (c.parentNode) c.parentNode.removeChild(c); }, 360);
    }
  }
  if (!anim || !root.classList.contains('intro-pending')) { finish(); return; }

  var ready = img.decode ? img.decode() : new Promise(function (ok, ng) {
    if (img.complete) ok(); else { img.onload = ok; img.onerror = ng; }
  });
  ready.then(start).catch(function (e) { if (window.console) console.warn('intro:', e); finish(); });

  function start() {
    if (ended || !img.naturalWidth || !root.classList.contains('intro-pending')) { finish(); return; }
    clearTimeout(window.introTimer);   // 始められたので、時間切れの見張り（index.html の先頭）は止める

    canvas = document.createElement('canvas');
    canvas.className = 'bg-intro';
    img.parentNode.appendChild(canvas);
    var ctx = canvas.getContext('2d');
    var pic = document.createElement('canvas');   // 絵を、画面に出る大きさで描いておく所（毎コマ縮め直さないため）

    // 小さく写して、かけらごとの色を調べる（白いだけの所は、かけらにしない）
    var SW = 72, SH = Math.round(SW * img.naturalHeight / img.naturalWidth), px = null;
    try {
      var smp = document.createElement('canvas');
      smp.width = SW; smp.height = SH;
      var sctx = smp.getContext('2d');
      sctx.drawImage(img, 0, 0, SW, SH);
      px = sctx.getImageData(0, 0, SW, SH).data;
    } catch (e) { px = null; }   // file:// で開いたときは読めない。そのときは全部をかけらにする

    function sample(x, y) {
      var ix = Math.min(SW - 1, Math.max(0, Math.floor(x * SW)));
      var iy = Math.min(SH - 1, Math.max(0, Math.floor(y * SH)));
      var o = (iy * SW + ix) * 4;
      return [px[o], px[o + 1], px[o + 2]];
    }

    var named = [C.cobalt, C.sky, C.navy, C.orange, C.amber, C.yellow, C.red, C.pink].map(function (hex) {
      return { hex: hex, rgb: [parseInt(hex.substr(1, 2), 16), parseInt(hex.substr(3, 2), 16), parseInt(hex.substr(5, 2), 16)] };
    });
    var loose = [C.cobalt, C.cobalt, C.cobalt, C.sky, C.sky, C.orange, C.orange, C.amber, C.yellow, C.red, C.pink];
    function nearest(c) {
      var best = named[0], bd = Infinity;
      named.forEach(function (p) {
        var d = Math.pow(c[0] - p.rgb[0], 2) + Math.pow(c[1] - p.rgb[1], 2) + Math.pow(c[2] - p.rgb[2], 2);
        if (d < bd) { bd = d; best = p; }
      });
      return best.hex;
    }

    // 絵を三角のかけらに切る：ます目の交点を少しずらし、ますごとに対角線で2つに分ける。
    // ここでは場所を割合（0〜1）で持ち、画面の大きさに合わせるのは layout() でやる
    var COLS = 6, ROWS = 7, pts = [], i, j;
    for (j = 0; j <= ROWS; j++) {
      pts.push([]);
      for (i = 0; i <= COLS; i++) {
        var jx = (i === 0 || i === COLS) ? 0 : (Math.random() - 0.5) * 0.6;
        var jy = (j === 0 || j === ROWS) ? 0 : (Math.random() - 0.5) * 0.6;
        pts[j].push([(i + jx) / COLS, (j + jy) / ROWS]);
      }
    }
    var FACE = [0.45, 0.27];   // 顔のあたり（絵の中での位置）。ここを最後に仕上げる
    var shards = [];
    function add(a, b, c) {
      var cx = (a[0] + b[0] + c[0]) / 3, cy = (a[1] + b[1] + c[1]) / 3;
      var color;
      if (px) {
        var spots = [[cx, cy]];
        [a, b, c].forEach(function (p) { spots.push([cx + (p[0] - cx) * 0.62, cy + (p[1] - cy) * 0.62]); });
        [[a, b], [b, c], [c, a]].forEach(function (e) {
          var mx = (e[0][0] + e[1][0]) / 2, my = (e[0][1] + e[1][1]) / 2;
          spots.push([cx + (mx - cx) * 0.8, cy + (my - cy) * 0.8]);
        });
        var sum = [0, 0, 0], n = 0;
        spots.forEach(function (s) {
          var v = sample(s[0], s[1]);
          if (Math.min(v[0], v[1], v[2]) < 236) { sum[0] += v[0]; sum[1] += v[1]; sum[2] += v[2]; n++; }
        });
        if (n === 0) return;   // 白いだけ：かけらにしない
        var avg = [sum[0] / n, sum[1] / n, sum[2] / n];
        var vivid = Math.max(avg[0], avg[1], avg[2]) - Math.min(avg[0], avg[1], avg[2]) > 48;
        color = vivid ? nearest(avg) : loose[Math.floor(Math.random() * loose.length)];
      } else {
        color = loose[Math.floor(Math.random() * loose.length)];
      }
      shards.push({
        tri: [a, b, c], cx: cx, cy: cy,                                  // 絵の中での場所（割合）
        fx: 0.04 + Math.random() * 0.92, fy: 0.05 + Math.random() * 0.9, // はじめに散らばる場所（画面の割合）
        bend: (Math.random() < 0.5 ? -1 : 1) * (0.12 + Math.random() * 0.2),
        color: color,
        rot0: (Math.random() - 0.5) * Math.PI * 1.6,
        spin: (Math.random() - 0.5) * 0.0007,
        phase: Math.random() * Math.PI * 2,
        pop: Math.random() * 220,
        key: Math.hypot(cx - FACE[0], cy - FACE[1]) + Math.random() * 0.22
      });
    }
    for (j = 0; j < ROWS; j++) {
      for (i = 0; i < COLS; i++) {
        var p00 = pts[j][i], p10 = pts[j][i + 1], p01 = pts[j + 1][i], p11 = pts[j + 1][i + 1];
        if (Math.random() < 0.5) { add(p00, p10, p11); add(p00, p11, p01); }
        else { add(p00, p10, p01); add(p10, p11, p01); }
      }
    }
    if (!shards.length) { finish(); return; }

    // 時間の割りふり（ミリ秒）：ぱっと散らばる → 外側から順に飛んで来る → 顔が最後
    var POP = 340, T0 = 460, SPREAD = 820, FLY = 980;
    shards.sort(function (a, b) { return b.key - a.key; });
    shards.forEach(function (s, k) { s.delay = T0 + SPREAD * k / shards.length; });
    var TOTAL = T0 + SPREAD + FLY;

    // 画面の大きさに合わせる（はじめと、途中で画面の大きさが変わったとき）
    var r, vw, vh, dpr;
    function layout() {
      r = img.getBoundingClientRect();
      vw = innerWidth; vh = innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(vw * dpr);
      canvas.height = Math.round(vh * dpr);
      pic.width = Math.max(1, Math.round(r.width * dpr));
      pic.height = Math.max(1, Math.round(r.height * dpr));
      pic.getContext('2d').drawImage(img, 0, 0, pic.width, pic.height);
      shards.forEach(function (s) {
        s.hx = r.left + s.cx * r.width;        // 家（絵の中の場所）
        s.hy = r.top + s.cy * r.height;
        s.sx = vw * s.fx;                      // はじめの場所
        s.sy = vh * s.fy;
        var dx = s.hx - s.sx, dy = s.hy - s.sy;
        s.qx = (s.sx + s.hx) / 2 - dy * s.bend;   // 弧を描いて飛ぶための、途中の点
        s.qy = (s.sy + s.hy) / 2 + dx * s.bend;
        s.v = s.tri.map(function (p) { return [(p[0] - s.cx) * r.width, (p[1] - s.cy) * r.height]; });
      });
    }

    function clamp(t) { return t < 0 ? 0 : t > 1 ? 1 : t; }
    function inOut(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
    function outBack(t) { var c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }

    function draw(now) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, vw, vh);
      for (var k = 0; k < shards.length; k++) {
        var s = shards[k];
        var tp = clamp((now - s.pop) / POP);
        if (tp <= 0) continue;
        var size = outBack(tp);
        var tf = clamp((now - s.delay) / FLY);
        var e = inOut(tf), u = 1 - e;
        // 位置：はじめの場所から家へ、弧を描いて
        var x = u * u * s.sx + 2 * u * e * s.qx + e * e * s.hx;
        var y = u * u * s.sy + 2 * u * e * s.qy + e * e * s.hy;
        var wait = Math.min(now, s.delay);
        x += Math.sin(wait * 0.0021 + s.phase) * 7 * u;     // 飛ぶ前は、ふわふわ漂う
        y += Math.cos(wait * 0.0017 + s.phase) * 7 * u;
        var rot = (s.rot0 + s.spin * wait) * u;
        // 裏返り：色の面（裏）から、絵の面（表）へ
        var f = inOut(clamp((tf - 0.28) / 0.5));
        var face = Math.cos(Math.PI * (1 - f));             // -1（色の面）→ 1（絵の面）
        var w = Math.max(Math.abs(face), 0.02) * size;

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.scale(face < 0 ? -w : w, size);
        var grow = face < 0 ? 1 : 1.03;                     // 絵の面は少し大きく描いて、すきまを埋める
        ctx.beginPath();
        ctx.moveTo(s.v[0][0] * grow, s.v[0][1] * grow);
        ctx.lineTo(s.v[1][0] * grow, s.v[1][1] * grow);
        ctx.lineTo(s.v[2][0] * grow, s.v[2][1] * grow);
        ctx.closePath();
        if (face < 0) {
          ctx.fillStyle = s.color;
          ctx.fill();
        } else {
          ctx.save();
          ctx.clip();
          ctx.drawImage(pic, r.left - s.hx, r.top - s.hy, r.width, r.height);
          ctx.restore();
        }
        var shade = (1 - Math.abs(face)) * 0.28;            // 裏返る途中は、少し陰る
        if (shade > 0.01) { ctx.fillStyle = 'rgba(13,27,76,' + shade.toFixed(3) + ')'; ctx.fill(); }
        ctx.restore();
      }
    }

    layout();
    var last = 0;
    onResize = function () { layout(); draw(last); };
    addEventListener('resize', onResize);

    if (freeze !== null) { last = freeze; draw(freeze); if (freeze >= TOTAL) finish(); return; }

    var t0 = null;
    function tick(ts) {
      if (ended) return;
      if (t0 === null) t0 = ts;
      last = ts - t0;
      draw(last);
      if (last >= TOTAL) finish(); else requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
})();
