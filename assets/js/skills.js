/* Skills：アイコンを押すと、そのスキルの説明（できること・経験年数）をカードに出す。
   説明の文は skills.html の各 <li> にあり、ここではそれをカードへ写すだけ。
   広い画面では、カードは右にいつも出ていて、押すたびに中身が入れ替わる（はじめは1つ目）。
   それ以外（スマホなど）では、押すとカードが下から立ち上がり、×・Esc・外側を押すと閉じる。 */
(function () {
  'use strict';

  var list = document.querySelector('.skills');
  var card = document.getElementById('skill-card');
  if (!list || !card || !window.matchMedia) return;

  var buttons = Array.prototype.slice.call(list.querySelectorAll('.skill'));
  var icon = card.querySelector('.skill-card-ico use');
  var years = card.querySelector('.skill-years');
  var closeBtn = card.querySelector('.skill-close');
  function slot(name) { return card.querySelector('[data-skill="' + name + '"]'); }
  var out = { cat: slot('cat'), name: slot('name'), can: slot('can'), years: slot('years') };

  // カードを右にいつも出す画面かどうか（style.css の @media と同じ条件にしておく）
  var SIDE = matchMedia('(min-aspect-ratio: 1/1) and (min-width: 1280px) and (min-height: 560px)');

  var current = null;   // いま選んでいるアイコン
  var turn = 0;         // 入れ替えた回数（後ろの色紙の傾きを、1回ごとに左右へ振る）

  buttons.forEach(function (b, i) {
    b.parentNode.style.setProperty('--i', i);   // 開いたとき、順に上がってくるための番号
    b.setAttribute('aria-pressed', 'false');
    b.setAttribute('aria-controls', 'skill-card');
  });

  // 押したアイコンの中身を、カードへ写す
  function fill(b) {
    var cat = b.getAttribute('data-cat') || '';
    var y = (b.getAttribute('data-years') || '').replace(/^\s+|\s+$/g, '');
    var src = b.parentNode.querySelector('ul');

    icon.setAttribute('href', b.querySelector('use').getAttribute('href'));
    card.setAttribute('data-cat', cat);
    out.cat.textContent = cat;
    out.name.textContent = b.getAttribute('data-title') || b.querySelector('.skill-name').textContent;
    out.years.textContent = y || '—';
    years.classList.toggle('is-blank', !y);

    out.can.textContent = '';
    if (src) {
      Array.prototype.forEach.call(src.children, function (li) {
        out.can.appendChild(li.cloneNode(true));
      });
    }
  }

  function select(b, quiet) {
    if (current) current.setAttribute('aria-pressed', 'false');
    current = b;
    b.setAttribute('aria-pressed', 'true');
    fill(b);

    turn++;
    card.style.setProperty('--tilt', (turn % 2 ? -1.5 : 1.3) + 'deg');
    card.classList.add('is-open');
    card.classList.remove('is-swap');
    if (!quiet) {
      void card.offsetWidth;            // 入れ替えの動きを、頭からやり直す
      card.classList.add('is-swap');
    }
  }

  function close(backToIcon) {
    if (!current) return;
    var b = current;
    current = null;
    b.setAttribute('aria-pressed', 'false');
    card.classList.remove('is-open', 'is-swap');
    if (backToIcon) b.focus();
  }

  // 画面の広さが変わったとき：広い画面なら何か1つ選んでおく。そうでなければ閉じておく
  function fit() {
    if (SIDE.matches) {
      if (!current) select(buttons[0], true);
    } else {
      close(false);
    }
  }

  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      if (b === current && !SIDE.matches) close(false);   // 同じアイコンをもう一度押したら閉じる
      else if (b !== current) select(b, false);
    });
  });

  closeBtn.addEventListener('click', function () { close(true); });

  document.addEventListener('keydown', function (e) {
    if ((e.key === 'Escape' || e.key === 'Esc') && current && !SIDE.matches) close(true);
  });

  // カードの外（アイコン以外）を押したら閉じる
  document.addEventListener('click', function (e) {
    if (!current || SIDE.matches) return;
    var t = e.target;
    if (card.contains(t) || (t.closest && t.closest('.skill'))) return;
    close(false);
  });

  if (SIDE.addEventListener) SIDE.addEventListener('change', fit);
  else if (SIDE.addListener) SIDE.addListener(fit);
  fit();
})();
