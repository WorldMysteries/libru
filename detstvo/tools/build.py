#!/usr/bin/env python3
"""Генератор сайта: python3 tools/build.py путь/к/книге.xhtml  (одна xhtml-страница из epub)."""
import re, html, json, sys, os
SRC = sys.argv[1]
OUT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ROMAN = re.compile(r'^[IVXL]+$')
TITLE, AUTHOR, YEAR = 'Детство', 'Максим Горький', '1913–1914'

raw = open(SRC, encoding='utf8').read()
ps = [html.unescape(re.sub(r'<[^>]+>', '', p)).strip() for p in re.findall(r'<p[^>]*>(.*?)</p>', raw, flags=re.S)]

def typo(t):
    """Дефисы -> тире, прямые кавычки -> «ёлочки», правка явных дефектов исходника."""
    for a, b in (('укрепля- лись', 'укреплялись'), ('откуда- то', 'откуда-то'), ('что- тоневидимое', 'что-то невидимое'),
                 ('где- то', 'где-то'), ('молчать- ладно', 'молчать — ладно'), ('бедности=горя', 'бедности-горя'),
                 ('прозрачно- багровой', 'прозрачно-багровой')):
        t = t.replace(a, b)
    t = re.sub(r'^[-–]\s*', '— ', t)
    t = re.sub(r'\s*([,.!?…:;])\s*-\s*', lambda m: m.group(1) + '\u00a0— ', t)
    t = re.sub(r'(?<=[\w»"!?.,])\s-(?=[\w«"])', '\u00a0— ', t)
    t = re.sub(r'\s+-\s+', '\u00a0— ', t)
    t = re.sub(r'(?<=\s)-(?=[\w«"])', '— ', t)
    t = re.sub(r'"([^"]*)"', r'«\1»', t)
    t = re.sub(r'^"', '«', t); t = t.replace('"', '»')
    return t

# --- find end of body (strip royallib footer) ---
end = next(i for i, p in enumerate(ps) if p.startswith('1913-1914'))
colophon = ps[end]
starts = [i for i, p in enumerate(ps) if ROMAN.match(p) and i > 6]
dedication = ps[6]
chapters = []
for n, s in enumerate(starts):
    e = starts[n + 1] if n + 1 < len(starts) else end
    body = []
    for p in ps[s + 1:e]:
        if not p: continue
        note = p.startswith('-------')
        if note: p = p.lstrip('-').strip()
        body.append({'t': typo(p), 'note': note})
    chapters.append({'n': n + 1, 'roman': ps[s], 'paras': body})

def esc(x): return html.escape(x, quote=False)
def teaser(c):
    t = next(p['t'] for p in c['paras'] if not p['note'] and not p['t'].startswith('—'))
    if len(t) <= 160: return t
    m = re.match(r'(.{40,160}?[.!?…])(\s|$)', t)
    if m: return m.group(1)
    cut = t[:140].rsplit(' ', 1)[0].rstrip(' ,;:—\u00a0')
    return cut + '…'
for c in chapters:
    text = ' '.join(p['t'] for p in c['paras'])
    c['words'] = len(text.split()); c['min'] = max(1, round(c['words'] / 190)); c['teaser'] = teaser(c)
    c['file'] = 'glava-%02d.html' % c['n']
total_words = sum(c['words'] for c in chapters); total_min = sum(c['min'] for c in chapters)

meta = [{'n': c['n'], 'roman': c['roman'], 'file': c['file'], 'min': c['min'], 'teaser': c['teaser']} for c in chapters]
open(f'{OUT}/assets/chapters.js', 'w', encoding='utf8').write('window.BOOK=' + json.dumps({'title': TITLE, 'chapters': meta}, ensure_ascii=False) + ';')

HEAD = '''<!doctype html>
<html lang="ru" data-theme="paper">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta name="theme-color" content="#f6f1e7">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="assets/icon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&family=Literata:ital,opsz,wght@0,7..72,400;0,7..72,500;1,7..72,400&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/style.css">
<script>try{{var t=localStorage.getItem('detstvo:theme');if(t)document.documentElement.dataset.theme=t;var f=localStorage.getItem('detstvo:fs');if(f)document.documentElement.style.setProperty('--fs',f+'px')}}catch(e){{}}</script>
</head>
'''
SETTINGS = '''<div class="tools">
<button class="icon-btn" data-open="toc" aria-label="Оглавление" title="Оглавление"><svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h10"/></svg></button>
<div class="pop-wrap"><button class="icon-btn" data-open="set" aria-label="Настройки чтения" title="Настройки чтения"><span class="aa">Aa</span></button>
<div class="pop" id="set" hidden>
<div class="pop-row"><span>Тема</span><div class="seg" data-theme-seg><button data-th="paper">Бумага</button><button data-th="sepia">Сепия</button><button data-th="night">Ночь</button></div></div>
<div class="pop-row"><span>Шрифт</span><div class="seg"><button data-fs="-1" aria-label="Меньше">A−</button><button data-fs="1" aria-label="Больше">A+</button></div></div>
</div></div>
</div>'''
TOC_DRAWER = '''<aside class="drawer" id="toc" hidden aria-label="Оглавление">
<div class="drawer-in"><div class="drawer-head"><b>Оглавление</b><button class="icon-btn" data-close aria-label="Закрыть"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
<ol class="drawer-list" id="drawer-list"></ol></div><div class="scrim" data-close></div></aside>'''
TAIL = '<script src="assets/chapters.js"></script>\n<script src="assets/app.js"></script>\n</body>\n</html>\n'

def write(name, s): open(f'{OUT}/{name}', 'w', encoding='utf8').write(s)

# ---------- index ----------
toc_items = '\n'.join(f'''<li><a class="toc-item" href="{c["file"]}" data-ch="{c["n"]}">
<span class="toc-num">{c["roman"]}</span>
<span class="toc-body"><span class="toc-name">Глава {c["roman"]}</span><span class="toc-tease">{esc(c["teaser"])}</span></span>
<span class="toc-meta"><span class="toc-min">{c["min"]} мин</span><span class="toc-state" aria-hidden="true"></span></span>
</a></li>''' for c in chapters)

index = HEAD.format(title=f'{TITLE} — {AUTHOR}', desc=f'{AUTHOR}. {TITLE}. Автобиографическая повесть ({YEAR}). Читать онлайн: {len(chapters)} глав, закладки, тёмная тема, чтение без интернета.') + f'''<body class="home">
<a class="skip" href="#toc-list">К оглавлению</a>
<header class="bar"><a class="brand" href="index.html">{TITLE}</a>
<nav class="nav"><a href="#toc-list">Оглавление</a><a href="{chapters[0]["file"]}">Читать с начала</a><a href="#bookmarks" id="nav-bm" hidden>Закладки</a></nav>
{SETTINGS}
</header>
{TOC_DRAWER}
<main>
<section class="hero">
<div class="hero-card">
<p class="kicker">Автобиографическая повесть · {YEAR}</p>
<p class="author">{AUTHOR}</p>
<h1>{TITLE}</h1>
<svg class="wave" viewBox="0 0 240 14" aria-hidden="true"><path d="M0 7c10-8 20-8 30 0s20 8 30 0 20-8 30 0 20 8 30 0 20-8 30 0 20 8 30 0 20-8 30 0 20 8 30 0"/></svg>
<blockquote class="epi"><p>{esc(dedication)}</p></blockquote>
<p class="lede">Первая часть трилогии «Детство — В людях — Мои университеты». Электронное издание для неторопливого чтения: {len(chapters)} глав, лента прогресса, закладки на любой абзац, три темы оформления и работа без интернета.</p>
<div class="cta"><a class="btn primary" id="start" href="{chapters[0]["file"]}">Начать чтение →</a><a class="btn" href="#toc-list">Перейти к оглавлению</a></div>
<p class="continue" id="continue" hidden></p>
<dl class="facts"><div><dt>{len(chapters)}</dt><dd>глав</dd></div><div><dt>≈ {total_min // 60} ч {total_min % 60:02d} мин</dt><dd>чтения</dd></div><div><dt>{format(round(total_words, -2), ",").replace(",", chr(160))}</dt><dd>слов</dd></div></dl>
</div>
</section>

<section class="sec" id="bookmarks" hidden><h2>Ваши закладки</h2><p class="sub">Нажмите на любой абзац в тексте, чтобы поставить закладку. Они хранятся только в вашем браузере.</p><ul class="bm-list" id="bm-list"></ul></section>

<section class="sec" id="toc-list"><div class="sec-head"><h2>Оглавление</h2><span class="sub" id="overall">{len(chapters)} глав</span></div>
<div class="overall"><i id="overall-bar"></i></div>
<ol class="toc">
{toc_items}
</ol>
</section>

<section class="sec note-sec"><h2>Об издании</h2>
<p>Текст повести {AUTHOR.split()[1]}а «{TITLE}» печатается по электронному изданию библиотеки Royallib.com; сноски автора сохранены. Орфография приведена к современной типографике: диалоги оформлены тире, кавычки — «ёлочки».</p></section>
</main>
<footer class="foot"><p>{AUTHOR} · {TITLE}</p><p><a href="{chapters[0]["file"]}">Первая глава</a> · <a href="#toc-list">Оглавление</a></p></footer>
''' + TAIL
write('index.html', index)

# ---------- chapters ----------
for i, c in enumerate(chapters):
    prev = chapters[i - 1] if i else None
    nxt = chapters[i + 1] if i + 1 < len(chapters) else None
    out, first = [], True
    pid = 0
    for p in c['paras']:
        pid += 1
        t = esc(p['t'])
        if p['note']:
            out.append(f'<p class="fn" id="p{pid}" data-p="{pid}">{t}</p>')
            continue
        t = t.replace('*', '<sup class="star">*</sup>')
        cls = []
        if first: cls.append('first'); first = False
        if p['t'].startswith('—'): cls.append('dlg')
        out.append(f'<p id="p{pid}" data-p="{pid}"' + (f' class="{" ".join(cls)}"' if cls else '') + f'>{t}</p>')
    body = '\n'.join(out)
    if nxt:
        pager = f'<a class="pg next" href="{nxt["file"]}"><small>Дальше</small><b>Глава {nxt["roman"]} →</b></a>'
    else:
        pager = '<a class="pg next" href="index.html#toc-list"><small>Конец повести</small><b>К оглавлению →</b></a>'
    pager = (f'<a class="pg prev" href="{prev["file"]}"><small>Назад</small><b>← Глава {prev["roman"]}</b></a>' if prev else '<a class="pg prev" href="index.html"><small>Назад</small><b>← Титул</b></a>') + pager
    colo = f'<p class="colophon">{esc(colophon)}</p>' if not nxt else ''
    page = HEAD.format(title=f'Глава {c["roman"]} — {TITLE} — {AUTHOR}', desc=c['teaser']) + f'''<body class="reader" data-ch="{c["n"]}" data-total="{len(chapters)}">
<div class="progress" aria-hidden="true"><i id="prog"></i></div>
<header class="bar"><a class="brand" href="index.html">{TITLE}</a><span class="where">Глава {c["roman"]} <em>из {chapters[-1]["roman"]}</em></span>
{SETTINGS}
</header>
{TOC_DRAWER}
<main>
<article class="chapter" id="text">
<header class="ch-head"><p class="kicker">{TITLE}</p><h1><span>Глава</span> {c["roman"]}</h1><p class="ch-meta">≈ {c["min"]} мин чтения</p></header>
{body}
{colo}
</article>
<nav class="pager" aria-label="Переход между главами">{pager}</nav>
</main>
<div class="mark-bar" id="markbar" hidden><button id="markbtn" type="button">Поставить закладку</button><button id="markclose" type="button" aria-label="Закрыть">×</button></div>
<footer class="foot"><p>{AUTHOR} · {TITLE}</p><p><a href="index.html#toc-list">Оглавление</a></p></footer>
''' + TAIL
    write(c['file'], page)

files = ['./', 'index.html', 'assets/style.css', 'assets/app.js', 'assets/chapters.js', 'assets/icon.svg', 'manifest.webmanifest'] + [c['file'] for c in chapters]
write('sw.js', f"""const V='detstvo-v1';const FILES={json.dumps(files)};
self.addEventListener('install',e=>{{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))}});
self.addEventListener('activate',e=>{{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))}});
self.addEventListener('fetch',e=>{{if(e.request.method!=='GET')return;e.respondWith(fetch(e.request).then(r=>{{if(r.ok&&new URL(e.request.url).origin===location.origin){{const c=r.clone();caches.open(V).then(x=>x.put(e.request,c))}}return r}}).catch(()=>caches.match(e.request).then(r=>r||caches.match('index.html'))))}});
""")
write('manifest.webmanifest', json.dumps({'name': f'{AUTHOR} — {TITLE}', 'short_name': TITLE, 'lang': 'ru', 'start_url': 'index.html', 'display': 'standalone', 'background_color': '#f6f1e7', 'theme_color': '#f6f1e7', 'icons': [{'src': 'assets/icon.svg', 'sizes': 'any', 'type': 'image/svg+xml', 'purpose': 'any maskable'}]}, ensure_ascii=False, indent=1))
print('chapters', len(chapters), 'words', total_words, 'min', total_min)
