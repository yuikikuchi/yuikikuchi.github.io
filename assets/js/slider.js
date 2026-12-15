/* Work：プロジェクトの枠を、横にスライドして見る。
   スライドそのものは CSS（横スクロール＋1枚ずつ止まる）。指でのスワイプ・横スクロールはそのまま効く。
   ここでは、前へ・次へのボタン、←→ のキー、マウスのホイール（縦に回すと1枚ずつ）、
   「いま何枚目か」の数字、枠の中身が入りきらないときの印（端を薄く消すため）を受け持つ。 */
(function () {
  'use strict';

  var slider = document.querySelector('.slider');
  if (!slider) return;
  var slides = slider.children;
  var total = slides.length;
  var count = document.querySelector('.slider-count');
  var buttons = document.querySelectorAll('.slider-btn');
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function two(n) { return (n < 10 ? '0' : '') + n; }

  // 枚数は HTML から数える（「1 / 5」の読み上げも、ここで付け直す）
  Array.prototype.forEach.call(slides, function (s, i) {
    s.setAttribute('aria-label', (i + 1) + ' / ' + total);
  });

  // i 枚目を左端に合わせるための、横スクロールの量
  function leftOf(i) { return slides[i].offsetLeft - slides[0].offsetLeft; }

  // いま見えている枠（左端にいちばん近いもの）
  function current() {
    var x = slider.scrollLeft, best = 0, near = Infinity;
    for (var i = 0; i < total; i++) {
      var d = Math.abs(leftOf(i) - x);
      if (d < near) { near = d; best = i; }
    }
    return best;
  }

  function go(i) {
    i = Math.max(0, Math.min(total - 1, i));
    slider.scrollTo({ left: leftOf(i), behavior: calm ? 'auto' : 'smooth' });
  }

  function update() {
    var i = current();
    if (count) count.innerHTML = '<b>' + two(i + 1) + '</b> / ' + two(total);
    Array.prototype.forEach.call(buttons, function (b) {
      var dir = +b.getAttribute('data-dir');
      b.disabled = dir < 0 ? i === 0 : i === total - 1;
    });
  }

  var waiting = false;
  slider.addEventListener('scroll', function () {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(function () { waiting = false; update(); });
  }, { passive: true });
  addEventListener('resize', update);

  Array.prototype.forEach.call(buttons, function (b) {
    b.addEventListener('click', function () { go(current() + (+b.getAttribute('data-dir'))); });
  });

  document.addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var t = e.target;
    if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); go(current() + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(current() - 1); }
  });

  // マウスのホイール：縦に回したら1枚ずつ進める。横の動き（トラックパッドの横スワイプ）はそのまま
  var lock = 0;
  slider.addEventListener('wheel', function (e) {
    if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    // 枠の中身が縦にスクロールできるときは、そちらを優先する
    var body = e.target.closest ? e.target.closest('.frame-body') : null;
    if (body && body.scrollHeight > body.clientHeight + 1) return;
    e.preventDefault();
    var now = Date.now();
    if (now < lock) { lock = Math.max(lock, now + 160); return; }   // 惰性で続く分は、数えない
    if (Math.abs(e.deltaY) < 8) return;
    go(current() + (e.deltaY > 0 ? 1 : -1));
    lock = now + 520;
  }, { passive: false });

  // 枠の中身が入りきらないとき：続きがある側（上・下）に印を付ける（CSS が、その端を薄く消す）
  var bodies = slider.querySelectorAll('.frame-body');
  // 2〜3ピクセルのはみ出しは、行の下の余白のぶんで字は切れないので、印を付けない
  function edges(b) {
    var rest = b.scrollHeight - b.clientHeight - b.scrollTop;
    b.classList.toggle('is-cut-top', b.scrollTop > 3);
    b.classList.toggle('is-cut-bottom', rest > 3);
  }
  function allEdges() { Array.prototype.forEach.call(bodies, edges); }
  Array.prototype.forEach.call(bodies, function (b) {
    b.addEventListener('scroll', function () { edges(b); }, { passive: true });
  });
  addEventListener('resize', allEdges);
  addEventListener('load', allEdges);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(allEdges);   // 字の形が入ると、高さが変わる

  update();
  allEdges();
})();
