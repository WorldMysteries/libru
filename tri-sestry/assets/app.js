(function () {
  'use strict';
  var root = document.documentElement;
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var main = document.getElementById('main');
  var isRead = main && main.getAttribute('data-slug');
  document.body.setAttribute('data-page', isRead ? 'read' : 'index');

  /* ---------- оформление ---------- */
  function currentTheme() {
    var t = root.getAttribute('data-theme');
    if (t === 'light') return 'paper';
    if (t === 'dark') return 'night';
    if (t) return t;
    return window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'night' : 'paper';
  }
  function markThemes() {
    var c = currentTheme();
    document.querySelectorAll('[data-set-theme]').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-set-theme') === c ? 'true' : 'false');
    });
  }
  document.querySelectorAll('[data-set-theme]').forEach(function (b) {
    b.addEventListener('click', function () {
      var t = b.getAttribute('data-set-theme');
      root.setAttribute('data-theme', t); set('ts-theme', t); markThemes();
    });
  });
  markThemes();

  var size = parseFloat(get('ts-size')) || 1.125;
  document.querySelectorAll('[data-size]').forEach(function (b) {
    b.addEventListener('click', function () {
      size = Math.min(1.6, Math.max(0.95, size + parseInt(b.getAttribute('data-size'), 10) * 0.075));
      root.style.setProperty('--fs', size + 'rem'); set('ts-size', size);
    });
  });

  /* ---------- лента чтения ---------- */
  var bar = document.getElementById('ribbon-bar');
  var text = document.getElementById('text');
  var pos = document.getElementById('pos');
  function progress() {
    if (!text || !bar) return 0;
    var r = text.getBoundingClientRect();
    var total = r.height - window.innerHeight * 0.6;
    var p = total > 0 ? Math.min(1, Math.max(0, (-r.top + window.innerHeight * 0.2) / total)) : 1;
    bar.style.width = (p * 100).toFixed(1) + '%';
    return p;
  }

  /* ---------- закладки и место чтения ---------- */
  function load() { try { return JSON.parse(get('ts-bm') || '[]'); } catch (e) { return []; } }
  function save(a) { set('ts-bm', JSON.stringify(a)); }
  function blocks() { return text ? Array.prototype.slice.call(text.querySelectorAll('[data-b]')) : []; }
  function topBlock() {
    var bs = blocks(), y = 110;
    for (var i = 0; i < bs.length; i++) { if (bs[i].getBoundingClientRect().bottom > y) return i; }
    return Math.max(0, bs.length - 1);
  }
  function snippet(i) {
    var b = blocks()[i]; if (!b) return '';
    var t = (b.textContent || '').replace(/\s+/g, ' ').trim();
    return t.length > 70 ? t.slice(0, 68) + '…' : t;
  }

  if (isRead && text) {
    var slug = main.getAttribute('data-slug'), title = main.getAttribute('data-title');
    var btn = document.getElementById('bm-btn');
    function mark() {
      var has = load().some(function (b) { return b.slug === slug; });
      if (btn) { btn.setAttribute('aria-pressed', has ? 'true' : 'false'); btn.textContent = has ? 'Закладка стоит · снять' : 'Поставить закладку'; }
    }
    if (btn) btn.addEventListener('click', function () {
      var a = load(), has = a.some(function (b) { return b.slug === slug; });
      if (has) a = a.filter(function (b) { return b.slug !== slug; });
      else { var i = topBlock(); a.push({ slug: slug, title: title, i: i, sn: snippet(i), t: Date.now() }); }
      save(a); mark();
    });
    mark();

    // перейти к сохранённому месту (?b=N)
    var m = /[?&]b=(\d+)/.exec(location.search);
    if (m) {
      var el = blocks()[parseInt(m[1], 10)];
      if (el) setTimeout(function () { el.scrollIntoView({ block: 'start' }); el.classList.add('hit'); setTimeout(function () { el.classList.remove('hit'); }, 2200); }, 80);
    }

    var tmr;
    function last() {
      clearTimeout(tmr);
      tmr = setTimeout(function () {
        if (!blocks().length) return;
        var i = topBlock();
        set('ts-last', JSON.stringify({ slug: slug, title: title, i: i, sn: snippet(i), p: progress() }));
      }, 400);
    }
    window.addEventListener('scroll', function () { progress(); last(); }, { passive: true });
    window.addEventListener('resize', progress);
    progress();
    if (pos) {
      var base = pos.textContent;
      window.addEventListener('scroll', function () { pos.textContent = (base ? base + ' · ' : '') + Math.round(progress() * 100) + '%'; }, { passive: true });
    }

    document.addEventListener('keydown', function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey || /input|textarea/i.test((e.target || {}).tagName || '')) return;
      var l = document.querySelector(e.key === 'ArrowRight' ? '.pager .next' : e.key === 'ArrowLeft' ? '.pager .prev' : '#none');
      if (l) location.href = l.href;
    });
  }

  /* ---------- главная: закладки ---------- */
  var mine = document.getElementById('mine');
  if (mine) {
    var a = load(), lastPos = null;
    try { lastPos = JSON.parse(get('ts-last') || 'null'); } catch (e) {}
    var cont = document.getElementById('continue'), list = document.getElementById('bm-list');
    function url(o) { return o.slug + '.html' + (o.i ? '?b=' + o.i : ''); }
    function draw() {
      a = load();
      list.innerHTML = a.map(function (b, k) {
        return '<li><a href="' + esc(url(b)) + '"><b>' + esc(b.title) + '</b><span class="sn">' + esc(b.sn || '') + '</span></a><button type="button" data-rm="' + k + '">Убрать</button></li>';
      }).join('');
      if (lastPos && lastPos.slug) {
        cont.innerHTML = '<a href="' + esc(url(lastPos)) + '">Продолжить чтение: ' + esc(lastPos.title) + (lastPos.p ? ' (' + Math.round(lastPos.p * 100) + '%)' : '') + '</a>';
      }
      mine.hidden = !(a.length || (lastPos && lastPos.slug));
    }
    list.addEventListener('click', function (e) {
      var k = e.target.getAttribute && e.target.getAttribute('data-rm');
      if (k === null || k === undefined) return;
      var arr = load(); arr.splice(parseInt(k, 10), 1); save(arr); draw();
    });
    draw();
  }

  /* ---------- подсветка реплик героя ---------- */
  var chips = document.querySelectorAll('.chip[data-who]');
  chips.forEach(function (ch) {
    ch.addEventListener('click', function () {
      var on = ch.getAttribute('aria-pressed') === 'true', w = ch.getAttribute('data-who');
      chips.forEach(function (c) { c.setAttribute('aria-pressed', 'false'); });
      document.querySelectorAll('.rep').forEach(function (r) { r.style.opacity = (on || r.getAttribute('data-who') === w) ? '' : '.28'; });
      if (!on) ch.setAttribute('aria-pressed', 'true');
    });
  });

  /* ---------- сноски во всплывающем окне ---------- */
  var pop = null, popY = 0;
  function closePop() { if (pop) { pop.remove(); pop = null; } }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('sup.fn a[data-n]');
    if (!a) { if (!(e.target.closest && e.target.closest('.pop'))) closePop(); return; }
    var li = document.getElementById('n' + a.getAttribute('data-n'));
    if (!li) return;
    e.preventDefault(); closePop();
    var nb = li.querySelector('.nb'), by = li.querySelector('.by');
    pop = document.createElement('div'); pop.className = 'pop'; pop.setAttribute('role', 'note');
    pop.innerHTML = '<div>' + (nb ? nb.innerHTML : '') + '</div>' + (by ? '<span class="by">' + by.textContent + '</span>' : '');
    document.body.appendChild(pop);
    var r = a.getBoundingClientRect(), pw = pop.offsetWidth;
    var left = Math.max(16, Math.min(window.scrollX + r.left - 8, window.scrollX + document.documentElement.clientWidth - pw - 16));
    popY = window.scrollY; pop.style.left = left + 'px'; pop.style.top = (window.scrollY + r.bottom + 8) + 'px';
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closePop(); });
  window.addEventListener('scroll', function () { if (pop && Math.abs(window.scrollY - popY) > 90) closePop(); }, { passive: true });
})();
