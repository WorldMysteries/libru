#!/usr/bin/env python3
"""Генератор сайта «Дар»: python3 tools/build.py путь/к/book.html  (xhtml из epub)."""
import re, html, json, sys, os
SRC = sys.argv[1]
OUT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TITLE, AUTHOR, YEAR = 'Дар', 'Владимир Набоков', '1935–1937'
ORD = {'первая': 1, 'вторая': 2, 'третья': 3, 'четвертая': 4, 'пятая': 5}
ROM = ['', 'I', 'II', 'III', 'IV', 'V']

raw = open(SRC, encoding='utf8').read()
ps = [html.unescape(re.sub(r'<[^>]+>', '', p)).replace('­', '').strip() for p in re.findall(r'<p[^>]*>(.*?)</p>', raw, flags=re.S)]

def typo(t):
    t = re.sub(r'^[–-]\s*', '— ', t)
    t = re.sub(r'\s*–(?=\s|$)\s*', lambda m: '\u00a0— ' if m.end() < len(t) else '\u00a0—', t)  # пробел/nbsp + тире
    t = t.replace('\u00a0—\u00a0—', '\u00a0—')
    return t

def find(prefix, start=0):
    return next(i for i in range(start, len(ps)) if ps[i].startswith(prefix))
i_pre = find('Предисловие к английскому')
i_ch = {n: find('Глава ' + k) for k, n in ORD.items()}
i_end = find('Прощай же, книга') + 1
i_notes = find('Впервые – «Современные записки»')
# границы
bounds = [('front', 'Предисловие', 'П', i_pre + 1, i_ch[1])]
for n in range(1, 6):
    e = i_ch[n + 1] if n < 5 else i_end
    bounds.append(('chapter', f'Глава {ROM[n]}', ROM[n], i_ch[n] + 1, e))
bounds.append(('notes', 'Комментарии', 'К', i_notes, len(ps)))

def build_blocks(a, b, verse_ok):
    """Возвращает список блоков: ('p', text, cls) | ('verse', [lines]) | ('epig', [lines])"""
    out, run = [], []
    def flush():
        nonlocal run
        if not run: return
        short = verse_ok and len(run) >= 3 and all(len(x) < 75 for x in run) \
            and not any(x[:1] in '«“—–"' for x in run) and sum(map(len, run)) / len(run) < 50
        if short: out.append(('verse', [typo(x) for x in run]))
        else:
            for x in run: out.append(('p', typo(x), ''))
        run = []
    for i in range(a, b):
        t = ps[i]
        if not t: flush(); continue
        run.append(t)
    flush()
    return out

sections = []
for kind, label, badge, a, b in bounds:
    blocks = build_blocks(a, b, verse_ok=(kind != 'notes'))
    # служебные абзацы
    for k, bl in enumerate(blocks):
        if bl[0] == 'p':
            if bl[1] == '* * *': blocks[k] = ('p', '* * *', 'ctr')
            elif re.match(r'^(Владимир Набоков|Монтре,)', bl[1]): blocks[k] = ('p', bl[1], 'sig')
    sections.append({'kind': kind, 'label': label, 'badge': badge, 'blocks': blocks})

# эпиграф главы I: Смирновский + «Учебник…»
c1 = sections[1]['blocks']
ep = []
while c1 and not (c1[0][0] == 'p' and len(c1[0][1]) > 150):
    ep.append(c1.pop(0))
sections[1]['epig'] = [(b[1], 'src' if re.match(r'^(П\. Смирновский|Учебник)', b[1]) else '') for b in ep if b[0] == 'p']
epigraph_text = ep[0][1]

def esc(x): return html.escape(x, quote=False)
def plain(sec): return [b[1] for b in sec['blocks'] if b[0] == 'p'] + [l for b in sec['blocks'] if b[0] == 'verse' for l in b[1]]
for n, s in enumerate(sections):
    s['n'] = n + 1
    s['file'] = 'razdel-%02d.html' % (n + 1)
    words = sum(len(x.split()) for x in plain(s)) + sum(len(x[0].split()) for x in s.get('epig', []))
    s['words'] = words; s['min'] = max(1, round(words / 190))
    first = next(b[1] for b in s['blocks'] if b[0] == 'p' and len(b[1]) > 120)
    if len(first) <= 170: te = first
    else:
        m = re.match(r'(.{60,170}?[.!?…])(\s|$)', first)
        te = m.group(1) if m else first[:150].rsplit(' ', 1)[0].rstrip(' ,;:— ') + '…'
    s['teaser'] = te
    s['group'] = {'front': 'Вступление', 'chapter': 'Роман', 'notes': 'Приложение'}[s['kind']]
total_words = sum(s['words'] for s in sections); total_min = sum(s['min'] for s in sections)
rom_min = sum(s['min'] for s in sections if s['kind'] == 'chapter')

meta = [{'n': s['n'], 'label': s['label'], 'badge': s['badge'], 'file': s['file'], 'min': s['min']} for s in sections]
open(f'{OUT}/assets/chapters.js', 'w', encoding='utf8').write('window.BOOK=' + json.dumps({'title': TITLE, 'chapters': meta}, ensure_ascii=False) + ';')

HEAD = '''<!doctype html>
<html lang="ru" data-theme="paper">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta name="theme-color" content="#f3f1ea">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="assets/icon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&family=Literata:ital,opsz,wght@0,7..72,400;0,7..72,500;1,7..72,400&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/style.css">
<script>try{{var t=localStorage.getItem('dar:theme');if(t)document.documentElement.dataset.theme=t;var f=localStorage.getItem('dar:fs');if(f)document.documentElement.style.setProperty('--fs',f+'px')}}catch(e){{}}</script>
</head>
'''
SETTINGS = open(f'{OUT}/../detstvo/tools/build.py', encoding='utf8').read().split("SETTINGS = '''")[1].split("'''")[0]
TOC_DRAWER = open(f'{OUT}/../detstvo/tools/build.py', encoding='utf8').read().split("TOC_DRAWER = '''")[1].split("'''")[0]
TAIL = '<script src="assets/chapters.js"></script>\n<script src="assets/app.js"></script>\n</body>\n</html>\n'
def write(name, s): open(f'{OUT}/{name}', 'w', encoding='utf8').write(s)

# ---------- index ----------
items, last_g = [], None
for s in sections:
    if s['group'] != last_g:
        items.append(f'<li class="toc-group" aria-hidden="true">{s["group"]}</li>'); last_g = s['group']
    items.append(f'''<li><a class="toc-item" href="{s["file"]}" data-ch="{s["n"]}">
<span class="toc-num">{s["badge"]}</span>
<span class="toc-body"><span class="toc-name">{s["label"]}</span><span class="toc-tease">{esc(s["teaser"])}</span></span>
<span class="toc-meta"><span class="toc-min">{s["min"]} мин</span><span class="toc-state" aria-hidden="true"></span></span>
</a></li>''')
first_file = sections[1]['file']
index = HEAD.format(title=f'{TITLE} — {AUTHOR}', desc=f'{AUTHOR}. Роман «{TITLE}»: пять глав, предисловие автора и комментарии. Читать онлайн, закладки, тёмная тема, чтение без интернета.') + f'''<body class="home">
<a class="skip" href="#toc-list">К оглавлению</a>
<header class="bar"><a class="brand" href="index.html">{TITLE}</a>
<nav class="nav"><a href="#toc-list">Оглавление</a><a href="{first_file}">Читать роман</a><a href="#bookmarks" id="nav-bm" hidden>Закладки</a></nav>
{SETTINGS}
</header>
{TOC_DRAWER}
<main>
<section class="hero">
<div class="hero-card">
<p class="kicker">Роман · {YEAR}</p>
<p class="author">{AUTHOR}</p>
<h1>{TITLE}</h1>
<svg class="wave" viewBox="0 0 240 14" aria-hidden="true"><path d="M0 7c10-8 20-8 30 0s20 8 30 0 20-8 30 0 20 8 30 0 20-8 30 0 20 8 30 0 20-8 30 0 20 8 30 0"/></svg>
<blockquote class="epi"><p>{esc(epigraph_text)}</p><p class="epi-src">П. Смирновский. Учебник русской грамматики</p></blockquote>
<p class="lede">Последний русский роман Набокова. Электронное издание для неторопливого чтения: пять глав, предисловие автора, комментарии, лента прогресса, закладки на любой абзац, три темы оформления и работа без интернета.</p>
<div class="cta"><a class="btn primary" id="start" href="{first_file}">Начать чтение →</a><a class="btn" href="#toc-list">Перейти к оглавлению</a></div>
<p class="continue" id="continue" hidden></p>
<dl class="facts"><div><dt>5</dt><dd>глав</dd></div><div><dt>≈ {rom_min // 60} ч {rom_min % 60:02d} мин</dt><dd>чтения романа</dd></div><div><dt>{format(round(total_words, -3), ",").replace(",", chr(160))}</dt><dd>слов с комментариями</dd></div></dl>
</div>
</section>

<section class="sec" id="bookmarks" hidden><h2>Ваши закладки</h2><p class="sub">Нажмите на любой абзац в тексте, чтобы поставить закладку. Они хранятся только в вашем браузере.</p><ul class="bm-list" id="bm-list"></ul></section>

<section class="sec" id="toc-list"><div class="sec-head"><h2>Оглавление</h2><span class="sub" id="overall">{len(sections)} разделов</span></div>
<div class="overall"><i id="overall-bar"></i></div>
<ol class="toc">
{chr(10).join(items)}
</ol>
</section>

<section class="sec note-sec"><h2>Об издании</h2>
<p>Предисловие к английскому изданию переведено Верой Набоковой и Геннадием Барабтарло. Комментарии вынесены в отдельный раздел в конце книги. Типографика приведена к современной: диалоги и вставные пояснения оформлены длинным тире, стихи набраны отдельными строками.</p></section>
</main>
<footer class="foot"><p>{AUTHOR} · {TITLE}</p><p><a href="{first_file}">Глава I</a> · <a href="#toc-list">Оглавление</a></p></footer>
''' + TAIL
write('index.html', index)

# ---------- pages ----------
chap_total = 5
for i, s in enumerate(sections):
    prev = sections[i - 1] if i else None
    nxt = sections[i + 1] if i + 1 < len(sections) else None
    pid = 0
    out = []
    def P(t, cls=''):
        global pid
        pid += 1
        return f'<p id="p{pid}" data-p="{pid}"' + (f' class="{cls}"' if cls else '') + f'>{esc(t)}</p>'
    if s.get('epig'):
        out.append('<div class="epig">' + ''.join(P(t, c) for t, c in s['epig']) + '</div>')
    first = s['kind'] != 'notes'
    for b in s['blocks']:
        if b[0] == 'verse':
            out.append('<div class="verse">' + ''.join(P(l) for l in b[1]) + '</div>')
        else:
            cls = b[2]
            if first and not cls and len(b[1]) > 120: cls = 'first'; first = False
            elif b[2] == 'ctr' or b[2] == 'sig': pass
            if cls == 'first' or b[2]: pass
            if not cls and b[1].startswith('—'): cls = 'dlg'
            out.append(P(b[1], cls))
    body = '\n'.join(out)
    if s['kind'] == 'chapter':
        h1 = f'<h1><span>Глава</span> {s["badge"]}</h1>'; where = f'{s["label"]} <em>из V</em>'
    else:
        h1 = f'<h1 class="long">{s["label"]}</h1>'; where = s['label']
    if nxt: pg_n = f'<a class="pg next" href="{nxt["file"]}"><small>Дальше</small><b>{nxt["label"]} →</b></a>'
    else: pg_n = '<a class="pg next" href="index.html#toc-list"><small>Конец</small><b>К оглавлению →</b></a>'
    pg_p = f'<a class="pg prev" href="{prev["file"]}"><small>Назад</small><b>← {prev["label"]}</b></a>' if prev else '<a class="pg prev" href="index.html"><small>Назад</small><b>← Титул</b></a>'
    page = HEAD.format(title=f'{s["label"]} — {TITLE} — {AUTHOR}', desc=s['teaser']) + f'''<body class="reader" data-ch="{s["n"]}" data-total="{len(sections)}">
<div class="progress" aria-hidden="true"><i id="prog"></i></div>
<header class="bar"><a class="brand" href="index.html">{TITLE}</a><span class="where">{where}</span>
{SETTINGS}
</header>
{TOC_DRAWER}
<main>
<article class="chapter{' notes' if s['kind'] == 'notes' else ''}" id="text">
<header class="ch-head"><p class="kicker">{TITLE}</p>{h1}<p class="ch-meta">≈ {s["min"]} мин чтения</p></header>
{body}
</article>
<nav class="pager" aria-label="Переход между разделами">{pg_p}{pg_n}</nav>
</main>
<div class="mark-bar" id="markbar" hidden><button id="markbtn" type="button">Поставить закладку</button><button id="markclose" type="button" aria-label="Закрыть">×</button></div>
<footer class="foot"><p>{AUTHOR} · {TITLE}</p><p><a href="index.html#toc-list">Оглавление</a></p></footer>
''' + TAIL
    write(s['file'], page)

files = ['./', 'index.html', 'assets/style.css', 'assets/app.js', 'assets/chapters.js', 'assets/icon.svg', 'manifest.webmanifest'] + [s['file'] for s in sections]
write('sw.js', f"""const V='dar-v1';const FILES={json.dumps(files)};
self.addEventListener('install',e=>{{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))}});
self.addEventListener('activate',e=>{{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))}});
self.addEventListener('fetch',e=>{{if(e.request.method!=='GET')return;e.respondWith(fetch(e.request).then(r=>{{if(r.ok&&new URL(e.request.url).origin===location.origin){{const c=r.clone();caches.open(V).then(x=>x.put(e.request,c))}}return r}}).catch(()=>caches.match(e.request).then(r=>r||caches.match('index.html'))))}});
""")
write('manifest.webmanifest', json.dumps({'name': f'{AUTHOR} — {TITLE}', 'short_name': TITLE, 'lang': 'ru', 'start_url': 'index.html', 'display': 'standalone', 'background_color': '#f3f1ea', 'theme_color': '#f3f1ea', 'icons': [{'src': 'assets/icon.svg', 'sizes': 'any', 'type': 'image/svg+xml', 'purpose': 'any maskable'}]}, ensure_ascii=False, indent=1))
for s in sections: print(s['file'], s['label'], s['words'], s['min'], sum(1 for b in s['blocks'] if b[0] == 'verse'), 'стих.блоков')
