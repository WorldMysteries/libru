(function () {
  "use strict";
  var doc = document, root = doc.documentElement, body = doc.body;
  var NS = (body.dataset.ns || "zt") + ":";
  var K = { theme: NS + "theme", font: NS + "font", bm: NS + "bookmarks", last: NS + "last", prog: NS + "progress" };

  function get(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function $(s, r) { return (r || doc).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); }

  // ---------- themes ----------
  function applyTheme(t) {
    root.setAttribute("data-theme", t);
    try { localStorage.setItem(K.theme, t); } catch (e) {}
    var m = $('meta[name="theme-color"]');
    if (m) m.setAttribute("content", { paper: "#f3ecdc", sepia: "#e8d6b2", night: "#14130f" }[t]);
  }
  $$("[data-set-theme]").forEach(function (b) {
    b.addEventListener("click", function () { applyTheme(b.getAttribute("data-set-theme")); });
  });
  applyTheme(root.getAttribute("data-theme") || "paper");

  var toastEl = $("#toast"), toastT;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg; toastEl.classList.add("show");
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove("show"); }, 1800);
  }

  var progress = get(K.prog, {}); // slug -> 0..1 (max reached)

  // ---------- reader ----------
  if (body.classList.contains("reader")) {
    var slug = body.dataset.slug, title = body.dataset.chapter;
    var bar = $("#progress");

    // font size
    var fs = parseInt(getComputedStyle(root).getPropertyValue("--fs")) || 20;
    function setFs(n) {
      fs = Math.max(14, Math.min(30, n));
      root.style.setProperty("--fs", fs + "px");
      try { localStorage.setItem(K.font, fs); } catch (e) {}
    }
    $("#fs-minus").addEventListener("click", function () { setFs(fs - 1); });
    $("#fs-plus").addEventListener("click", function () { setFs(fs + 1); });

    // drawer / toc
    var T = window.TOC;
    var d = $("#drawer");
    var h = '<div class="top"><a href="index.html">← К оглавлению</a></div>';
    function link(s, label, num) {
      return '<a href="' + s + '.html"' + (s === slug ? ' class="cur"' : "") + ">" + (num ? "<small>" + num.replace("Глава ", "") + "</small>" : "") + label + "</a>";
    }
    (T.front || []).forEach(function (p) { h += link(p.slug, p.title); });
    T.parts.forEach(function (pt) {
      var has = pt.chapters.some(function (c) { return c.slug === slug; });
      h += "<details" + (has ? " open" : "") + "><summary>" + pt.label + (pt.title ? ". " + pt.title : "") + "</summary>";
      pt.chapters.forEach(function (c) { h += link(c.slug, c.title, c.num); });
      h += "</details>";
    });
    h += "<h4>В конце</h4>";
    T.back.forEach(function (p) { h += link(p.slug, p.title); });
    d.innerHTML = h;
    function drawer(open) {
      body.classList.toggle("drawer-open", open);
      if (open) { var c = $(".cur", d); if (c) d.scrollTop = c.offsetTop - d.clientHeight / 3; }
    }
    $("#toc-btn").addEventListener("click", function () { drawer(true); });
    $("#drawer-bg").addEventListener("click", function () { drawer(false); });

    // progress + remember position
    var paras = $$(".text p[id]");
    function currentPara() {
      var y = 90, best = null;
      for (var i = 0; i < paras.length; i++) {
        var r = paras[i].getBoundingClientRect();
        if (r.bottom > y) { best = paras[i]; break; }
      }
      return best;
    }
    var tick = false;
    function onScroll() {
      if (tick) return; tick = true;
      requestAnimationFrame(function () {
        tick = false;
        var max = doc.documentElement.scrollHeight - innerHeight;
        var f = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 1;
        bar.style.width = (f * 100).toFixed(1) + "%";
        if (f > (progress[slug] || 0)) { progress[slug] = Math.round(f * 1000) / 1000; }
      });
    }
    var saveT;
    function save() {
      var p = currentPara();
      set(K.last, { slug: slug, title: title, p: p ? p.id : null, t: Date.now() });
      set(K.prog, progress);
    }
    addEventListener("scroll", function () { onScroll(); clearTimeout(saveT); saveT = setTimeout(save, 400); }, { passive: true });
    addEventListener("pagehide", save);
    onScroll();

    // restore: hash > saved paragraph of this chapter
    var last = get(K.last, null);
    if (!location.hash && last && last.slug === slug && last.p) {
      var el = doc.getElementById(last.p);
      if (el && (progress[slug] || 0) < 0.985) setTimeout(function () { el.scrollIntoView(); }, 30);
    } else if (location.hash) {
      var t = doc.getElementById(location.hash.slice(1));
      if (t) setTimeout(function () { t.scrollIntoView(); }, 30);
    }

    // bookmarks
    var bmBtn = $("#bm-btn");
    function list() { return get(K.bm, []); }
    function mark() {
      var has = list().some(function (b) { return b.slug === slug; });
      bmBtn.classList.toggle("on", has);
      bmBtn.title = has ? "Убрать закладку" : "Поставить закладку";
    }
    bmBtn.addEventListener("click", function () {
      var l = list(), i = -1;
      l.forEach(function (b, n) { if (b.slug === slug) i = n; });
      if (i >= 0) { l.splice(i, 1); set(K.bm, l); toast("Закладка убрана"); }
      else {
        var p = currentPara();
        l.unshift({ slug: slug, title: title, p: p ? p.id : null, snip: p ? p.textContent.trim().slice(0, 90) : "", t: Date.now() });
        set(K.bm, l); toast("Закладка поставлена");
      }
      mark();
    });
    mark();

    // keyboard
    doc.addEventListener("keydown", function (e) {
      if (e.target.matches("input,textarea") || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Escape") drawer(false);
      if (e.key === "ArrowRight" && body.dataset.next) location.href = body.dataset.next + ".html";
      if (e.key === "ArrowLeft" && body.dataset.prev) location.href = body.dataset.prev + ".html";
    });
    // jump to start of a chapter when arriving from "next"
    // (nothing to do: new page starts at top)
  }

  // ---------- home ----------
  if (body.classList.contains("home") && $("#toc")) {
    var last2 = get(K.last, null);
    var c = $("#continue");
    if (last2 && last2.slug) {
      c.textContent = "Продолжить чтение";
      c.href = last2.slug + ".html";
      var lp = $('.tpart a[data-slug="' + last2.slug + '"]');
      if (lp) { var dt = lp.closest("details"); if (dt) dt.open = true; }
    }
    $$(".tpart a[data-slug]").forEach(function (a) {
      var f = progress[a.dataset.slug] || 0;
      if (f > 0.02) { var r = $(".rd", a); r.style.width = Math.min(100, f * 100) + "%"; }
      if (f > 0.97) a.classList.add("done");
    });
    function renderBm() {
      var l = get(K.bm, []), box = $("#bookmarks"), ul = $("#bm-list");
      box.hidden = !l.length; ul.innerHTML = "";
      l.forEach(function (b, i) {
        var li = doc.createElement("li");
        var a = doc.createElement("a");
        a.href = b.slug + ".html" + (b.p ? "#" + b.p : "");
        a.innerHTML = "<b></b><small></small>";
        a.firstChild.textContent = b.title;
        a.lastChild.textContent = b.snip ? "«" + b.snip + "…»" : "";
        var x = doc.createElement("button");
        x.type = "button"; x.setAttribute("aria-label", "Удалить закладку"); x.textContent = "×";
        x.addEventListener("click", function () { var l2 = get(K.bm, []); l2.splice(i, 1); set(K.bm, l2); renderBm(); });
        li.appendChild(a); li.appendChild(x); ul.appendChild(li);
      });
    }
    renderBm();
  }
})();
