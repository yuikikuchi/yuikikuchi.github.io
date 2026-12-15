/* Contact：メールアドレスをコピーするボタン。
   押すと、少しの間だけ「コピー済み」に変わる（文は、ボタンの data-done）。 */
(function () {
  'use strict';

  var btn = document.querySelector('[data-copy]');
  if (!btn) return;
  var label = btn.querySelector('span');
  var first = label.textContent;
  var timer = 0;

  function done() {
    btn.classList.add('is-done');
    label.textContent = btn.getAttribute('data-done') || first;
    clearTimeout(timer);
    timer = setTimeout(function () {
      btn.classList.remove('is-done');
      label.textContent = first;
    }, 1800);
  }

  // 新しいやり方が使えない所（古いブラウザなど）のための控え
  function oldCopy(text) {
    var t = document.createElement('textarea');
    t.value = text;
    t.setAttribute('readonly', '');
    t.style.position = 'fixed';
    t.style.opacity = '0';
    document.body.appendChild(t);
    t.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { /* できなければ何もしない */ }
    document.body.removeChild(t);
    return ok;
  }

  btn.addEventListener('click', function () {
    var text = btn.getAttribute('data-copy');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { if (oldCopy(text)) done(); });
    } else if (oldCopy(text)) {
      done();
    }
  });
})();
