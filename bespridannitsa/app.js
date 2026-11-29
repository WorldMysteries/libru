(function () {
  var L = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  var root = document.documentElement;

  /* themes */
  var theme = L.get('besp-theme', 'paper');
  function applyTheme(t) {
    theme = t; root.dataset.theme = t; L.set('besp-theme', t);
    document.querySelectorAll('.themes button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.t === t); });
  }
  document.querySelectorAll('.themes button').forEach(function (b) { b.addEventListener('click', function () { applyTheme(b.dataset.t); }); });
  applyTheme(theme);

  /* reading progress */
  var bar = document.querySelector('.progress i');
  function prog() {
    var h = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.width = (h > 0 ? Math.min(100, window.scrollY / h * 100) : 0) + '%';
  }
  window.addEventListener('scroll', prog, { passive: true }); prog();

  /* footnotes */
  var tip = document.getElementById('tip');
  function showTip(el) {
    tip.textContent = el.dataset.note || '';
    tip.hidden = false;
    var r = el.getBoundingClientRect();
    var x = Math.max(8, Math.min(window.scrollX + r.left - 8, window.scrollX + window.innerWidth - tip.offsetWidth - 8));
    tip.style.left = x + 'px';
    tip.style.top = (window.scrollY + r.bottom + 8) + 'px';
  }
  document.addEventListener('click', function (e) {
    var f = e.target.closest('.fn');
    if (f) { e.preventDefault(); if (!tip.hidden && tip._for === f) { tip.hidden = true; tip._for = null; } else { tip._for = f; showTip(f); } }
    else if (!e.target.closest('#tip')) { tip.hidden = true; tip._for = null; }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { tip.hidden = true; }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('fn')) { e.preventDefault(); e.target.click(); }
  });

  /* bookmarks */
  var book = document.querySelector('.book');
  var page = book ? book.dataset.page : null;
  var marks = L.get('besp-marks', []);
  function saveMarks() { L.set('besp-marks', marks); }
  function has(id) { return marks.some(function (m) { return m.id === id; }); }
  if (book) {
    book.querySelectorAll('p.rep, p.rem').forEach(function (p) {
      var b = document.createElement('button');
      b.className = 'bm' + (has(p.id) ? ' on' : '');
      b.type = 'button'; b.textContent = '⚑';
      b.setAttribute('aria-label', 'Поставить закладку');
      b.addEventListener('click', function () {
        if (has(p.id)) { marks = marks.filter(function (m) { return m.id !== p.id; }); b.classList.remove('on'); p.classList.remove('mk'); }
        else {
          var sc = p.closest('.scene');
          marks.push({ id: p.id, page: page, scene: sc ? sc.dataset.title : '', text: p.textContent.replace('⚑', '').trim().slice(0, 90) });
          b.classList.add('on'); p.classList.add('mk');
        }
        saveMarks();
      });
      if (has(p.id)) p.classList.add('mk');
      p.insertBefore(b, p.firstChild);
    });

    /* sidebar highlight and last position */
    var links = {};
    document.querySelectorAll('.side a').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (en.isIntersecting) {
          Object.keys(links).forEach(function (k) { links[k].classList.remove('on'); });
          if (links[en.target.id]) links[en.target.id].classList.add('on');
          L.set('besp-last', { page: page, id: en.target.id, title: en.target.dataset.title });
        }
      });
    }, { rootMargin: '-20% 0px -70% 0px' });
    book.querySelectorAll('.scene').forEach(function (s) { io.observe(s); });
  }

  /* index: bookmarks list and continue button */
  var list = document.getElementById('marklist');
  if (list) {
    var last = L.get('besp-last', null);
    var cta = document.querySelector('.cta');
    if (last && cta) {
      var c = document.createElement('a');
      c.className = 'btn'; c.href = last.page + '.html#' + last.id; c.textContent = 'Продолжить: ' + last.title;
      cta.insertBefore(c, cta.firstChild);
      cta.querySelector('a:nth-child(2)').className = 'btn ghost';
    }
    function render() {
      list.innerHTML = '';
      document.getElementById('marks').hidden = !marks.length;
      marks.forEach(function (m) {
        var li = document.createElement('li');
        var a = document.createElement('a');
        a.href = m.page + '.html#' + m.id; a.textContent = '«' + m.text + '…»';
        var s = document.createElement('span'); s.className = 'm-t'; s.textContent = m.scene;
        var d = document.createElement('div'); d.appendChild(a); d.appendChild(s);
        var x = document.createElement('button'); x.type = 'button'; x.textContent = 'Удалить';
        x.addEventListener('click', function () { marks = marks.filter(function (k) { return k.id !== m.id; }); saveMarks(); render(); });
        li.appendChild(d); li.appendChild(x); list.appendChild(li);
      });
    }
    render();
  }
})();
