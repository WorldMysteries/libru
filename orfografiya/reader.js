/* «Орфография» — читалка: темы, прогресс чтения, закладки. Работает офлайн. */
(function () {
  'use strict';
  var LS = { theme: 'orf-theme', bm: 'orf-bookmarks' };
  var THEMES = ['paper', 'sepia', 'night'];

  /* ---------- тема ---------- */
  var saved = null;
  try { saved = localStorage.getItem(LS.theme); } catch (e) {}
  if (THEMES.indexOf(saved) < 0) saved = 'paper';
  document.documentElement.setAttribute('data-theme', saved);
  document.querySelectorAll('[data-set-theme]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var t = btn.getAttribute('data-set-theme');
      document.documentElement.setAttribute('data-theme', t);
      try { localStorage.setItem(LS.theme, t); } catch (e) {}
    });
  });

  /* ---------- лента чтения ---------- */
  var bar = document.getElementById('progress');
  function updateProgress() {
    if (!bar) return;
    var doc = document.documentElement;
    var max = doc.scrollHeight - doc.clientHeight;
    var y = window.scrollY || doc.scrollTop || 0;
    bar.style.width = (max > 0 ? Math.min(100, y / max * 100) : 0) + '%';
  }
  window.addEventListener('scroll', updateProgress, { passive: true });
  window.addEventListener('resize', updateProgress);
  updateProgress();

  /* ---------- закладки ---------- */
  function loadBm() {
    try { return JSON.parse(localStorage.getItem(LS.bm) || '{}'); } catch (e) { return {}; }
  }
  function saveBm(o) {
    try { localStorage.setItem(LS.bm, JSON.stringify(o)); } catch (e) {}
  }
  var star = document.getElementById('bm-star');
  if (star) {
    var pid = document.body.getAttribute('data-page');
    var ptit = document.body.getAttribute('data-title') || pid;
    var cur = loadBm();
    function paint() { star.classList.toggle('on', !!cur[pid]); star.innerHTML = cur[pid] ? '★' : '☆'; }
    paint();
    star.addEventListener('click', function () {
      cur = loadBm();
      if (cur[pid]) { delete cur[pid]; } else { cur[pid] = { t: ptit, u: pid }; }
      saveBm(cur); paint();
    });
  }

  /* список закладок на титульной странице */
  var list = document.getElementById('bm-list');
  if (list) {
    var bm = loadBm();
    var keys = Object.keys(bm);
    var empty = document.getElementById('bm-empty');
    if (keys.length && empty) empty.style.display = 'none';
    keys.forEach(function (k) {
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.href = bm[k].u;
      a.textContent = bm[k].t;
      var del = document.createElement('button');
      del.className = 'del'; del.type = 'button'; del.setAttribute('aria-label', 'Убрать закладку');
      del.innerHTML = '✕';
      del.addEventListener('click', function () {
        var c = loadBm(); delete c[k]; saveBm(c); li.remove();
        if (!Object.keys(loadBm()).length && empty) empty.style.display = '';
      });
      li.appendChild(a); li.appendChild(del);
      list.appendChild(li);
    });
  }
})();
