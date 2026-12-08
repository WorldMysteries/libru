const TEXT_URL = 'registraciya.txt';

const STORAGE_KEYS = {
  fontFamily: 'reg_archive_font_family',
  fontSize: 'reg_archive_font_size',
  viewMode: 'reg_archive_view_mode',
  focusMode: 'reg_archive_focus_mode',
  lastChapter: 'reg_archive_last_chapter',
  readChapters: 'reg_archive_read_chapters',
  lastScrollY: 'reg_archive_last_scroll_y',
};

const state = {
  book: null,
  activeSlug: 'chapter-1',
  viewMode: localStorage.getItem(STORAGE_KEYS.viewMode) === 'all' ? 'all' : 'chapter',
  fontFamily: localStorage.getItem(STORAGE_KEYS.fontFamily) === 'sans' ? 'sans' : 'serif',
  fontSize: clampNumber(parseInt(localStorage.getItem(STORAGE_KEYS.fontSize) || '18', 10), 15, 24),
  focusMode: localStorage.getItem(STORAGE_KEYS.focusMode) === '1',
  readSlugs: loadReadSlugs(),
  tocFilter: '',
  pendingTarget: null,
  observer: null,
};

const els = {
  progressBar: document.getElementById('readingProgressBar'),
  archiveShell: document.getElementById('archiveShell'),
  sidebarToc: document.getElementById('sidebarToc'),
  drawerBackdrop: document.getElementById('drawerBackdrop'),
  mobileTocBtn: document.getElementById('mobileTocBtn'),
  closeTocBtn: document.getElementById('closeTocBtn'),
  focusModeBtn: document.getElementById('focusModeBtn'),
  tocFilterInput: document.getElementById('tocFilterInput'),
  chapterList: document.getElementById('chapterList'),
  fontDecBtn: document.getElementById('fontDecBtn'),
  fontIncBtn: document.getElementById('fontIncBtn'),
  fontSizeValue: document.getElementById('fontSizeValue'),
  resumeBanner: document.getElementById('resumeBanner'),
  resumeDetail: document.getElementById('resumeDetail'),
  resumeGoBtn: document.getElementById('resumeGoBtn'),
  resumeDismissBtn: document.getElementById('resumeDismissBtn'),
  dossierHeader: document.getElementById('dossierHeader'),
  bookTitle: document.getElementById('bookTitle'),
  bookAuthor: document.getElementById('bookAuthor'),
  metaChapters: document.getElementById('metaChapters'),
  metaWords: document.getElementById('metaWords'),
  metaReadTime: document.getElementById('metaReadTime'),
  epigraphBlock: document.getElementById('epigraphBlock'),
  epigraphText: document.getElementById('epigraphText'),
  currentCrumb: document.getElementById('currentCrumb'),
  chapterStats: document.getElementById('chapterStats'),
  proseCanvas: document.getElementById('proseCanvas'),
  chapterPagination: document.getElementById('chapterPagination'),
  prevChapterBtn: document.getElementById('prevChapterBtn'),
  prevChapterLabel: document.getElementById('prevChapterLabel'),
  nextChapterBtn: document.getElementById('nextChapterBtn'),
  nextChapterLabel: document.getElementById('nextChapterLabel'),
  jumpTopBtn: document.getElementById('jumpTopBtn'),
  openSearchBtn: document.getElementById('openSearchBtn'),
  closeSearchBtn: document.getElementById('closeSearchBtn'),
  searchModal: document.getElementById('searchModal'),
  fullSearchInput: document.getElementById('fullSearchInput'),
  searchMetaLine: document.getElementById('searchMetaLine'),
  searchResultsList: document.getElementById('searchResultsList'),
  scrollTopBtn: document.getElementById('scrollTopBtn'),
};

function clampNumber(val, min, max) {
  if (Number.isNaN(val)) return min;
  return Math.min(max, Math.max(min, val));
}

function loadReadSlugs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.readChapters);
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function saveReadSlugs() {
  try {
    localStorage.setItem(STORAGE_KEYS.readChapters, JSON.stringify([...state.readSlugs]));
  } catch {
    // Ignore storage quota errors
  }
}

function formatNumber(num) {
  return new Intl.NumberFormat('ru-RU').format(num);
}

function formatReadMinutes(words) {
  const mins = Math.max(1, Math.round(words / 210));
  if (mins < 60) return `~${mins} мин`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `~${h} ч ${m} мин` : `~${h} ч`;
}

function decodeBuffer(buffer) {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buffer);
  } catch {
    return new TextDecoder('windows-1251').decode(buffer);
  }
}

function cleanLine(line) {
  // невидимые символы мешают распознать заголовок
  return line.replace(/[\u00AD\u200B-\u200F\u2060\uFEFF]/g, '').trim();
}

// «1», «1.», «— 1 —», «Глава 1», «I» → { num }, «Эпилог» → { epilogue }
function parseHeading(line) {
  if (line.length > 30) return null;
  const core = line
    .replace(/^[\s*#=_~•·\-–—\[(]+|[\s*#=_~•·\-–—\]).:]+$/g, '')
    .replace(/^глава\s*№?\s*/i, '');

  if (/^эпилог$/i.test(core)) return { epilogue: true };
  if (/^\d{1,3}$/.test(core)) return { num: Number(core) };

  const roman = core.replace(/Х/g, 'X').replace(/І/g, 'I');
  if (/^[IVX]+$/.test(roman)) {
    const val = { I: 1, V: 5, X: 10 };
    const num = [...roman].reduce(
      (sum, c, i) => sum + (val[c] < val[roman[i + 1]] ? -val[c] : val[c]),
      0
    );
    return { num };
  }
  return null;
}

function createChapter(slug, shortIndex, title, eyebrow) {
  return { slug, shortIndex, title, eyebrow, blocks: [], words: 0, preview: '' };
}

function parseBookText(rawText) {
  // \r без \n и разделители строк Unicode тоже считаются переносом
  const lines = rawText.split(/\r\n|[\r\n\f\u2028\u2029]/).map(cleanLine).filter(Boolean);

  let title = 'Регистрация';
  let author = 'Дмитрий Глуховский';
  const epigraphLines = [];
  const chapters = [];

  const firstChapterIdx = lines.findIndex((line) => parseHeading(line)?.num === 1);
  const hasNumbers = firstChapterIdx !== -1;

  // Если номера глав не найдены, текст не выбрасываем, а показываем одним разделом
  const bodyStart = hasNumbers ? firstChapterIdx : Math.min(2, lines.length);
  const preamble = lines.slice(0, bodyStart);
  if (preamble[0]) title = preamble[0];
  if (preamble[1]) author = preamble[1];

  for (let i = 2; i < preamble.length; i++) {
    const item = preamble[i];
    if (item === `${author}. ${title}` || item === title) continue;
    epigraphLines.push(item);
  }

  let currentChapter = null;
  let nextNum = 1;

  for (let i = bodyStart; i < lines.length; i++) {
    const trimmed = lines[i];

    if (
      trimmed === 'glukhovsky.com' ||
      trimmed === 'Спасибо за чтение!' ||
      trimmed.includes('moreknig.org')
    ) {
      continue;
    }

    const heading = parseHeading(trimmed);

    // номер принимаем только по порядку, чтобы случайное число в тексте не стало главой
    if (heading && heading.num === nextNum) {
      const num = nextNum++;
      const pad = String(num).padStart(2, '0');
      currentChapter = createChapter(`chapter-${num}`, pad, `Глава ${num}`, `Глава ${pad}`);
      chapters.push(currentChapter);
      continue;
    }

    if (heading && heading.epilogue) {
      currentChapter = createChapter('epilogue', 'ЭП', 'Эпилог', 'Завершение');
      chapters.push(currentChapter);
      continue;
    }

    if (!currentChapter) {
      currentChapter = createChapter('chapter-1', '01', 'Основной текст', 'Начало');
      chapters.push(currentChapter);
    }

    if (/^\*\s*\*\s*\*$/.test(trimmed)) {
      currentChapter.blocks.push({ type: 'break' });
      continue;
    }

    currentChapter.words += trimmed.split(/\s+/).length;
    if (!currentChapter.preview) {
      currentChapter.preview = trimmed;
    }

    currentChapter.blocks.push({
      type: 'p',
      text: trimmed,
      index: currentChapter.blocks.length,
    });
  }

  const totalWords = chapters.reduce((acc, ch) => acc + ch.words, 0);

  return {
    title,
    author,
    epigraph: epigraphLines.join(' '),
    chapters,
    totalWords,
  };
}

function applyTypographySettings() {
  const fontVal =
    state.fontFamily === 'sans' ? 'var(--font-sans)' : 'var(--font-serif)';
  document.documentElement.style.setProperty('--reader-font', fontVal);
  document.documentElement.style.setProperty('--reader-size', `${state.fontSize}px`);

  els.fontSizeValue.textContent = `${state.fontSize} px`;
  els.fontDecBtn.disabled = state.fontSize <= 15;
  els.fontIncBtn.disabled = state.fontSize >= 24;

  document.querySelectorAll('[data-font-family]').forEach((btn) => {
    const active = btn.dataset.fontFamily === state.fontFamily;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  });

  localStorage.setItem(STORAGE_KEYS.fontFamily, state.fontFamily);
  localStorage.setItem(STORAGE_KEYS.fontSize, String(state.fontSize));
}

function applyFocusMode() {
  els.archiveShell.classList.toggle('is-focus-mode', state.focusMode);
  els.focusModeBtn.setAttribute('aria-pressed', state.focusMode ? 'true' : 'false');
  els.focusModeBtn.textContent = state.focusMode ? 'Показать оглавление' : 'Режим чтения';
  localStorage.setItem(STORAGE_KEYS.focusMode, state.focusMode ? '1' : '0');
}

function applyViewModeButtons() {
  document.querySelectorAll('[data-view-mode]').forEach((btn) => {
    const active = btn.dataset.viewMode === state.viewMode;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
  localStorage.setItem(STORAGE_KEYS.viewMode, state.viewMode);
}

function renderDossier() {
  const { book } = state;
  els.bookTitle.textContent = book.title;
  els.bookAuthor.textContent = book.author;
  const numbered = book.chapters.filter((c) => c.slug !== 'epilogue').length;
  const hasEpilogue = numbered < book.chapters.length;
  els.metaChapters.textContent = `Глав: ${numbered}${hasEpilogue ? ' и эпилог' : ''}`;
  els.metaWords.textContent = `${formatNumber(book.totalWords)} слов`;
  els.metaReadTime.textContent = formatReadMinutes(book.totalWords);

  if (book.epigraph) {
    els.epigraphText.textContent = book.epigraph;
    els.epigraphBlock.hidden = false;
  }
}

function renderToc() {
  const { book, tocFilter, activeSlug, readSlugs } = state;
  const q = tocFilter.trim().toLowerCase();

  els.chapterList.textContent = '';

  const filtered = book.chapters.filter((ch) => {
    if (!q) return true;
    return (
      ch.title.toLowerCase().includes(q) ||
      ch.shortIndex.toLowerCase().includes(q) ||
      ch.preview.toLowerCase().includes(q)
    );
  });

  if (filtered.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'toc-empty';
    empty.textContent = 'Главы не найдены. Нажмите Enter для поиска по всему тексту.';
    els.chapterList.appendChild(empty);
    return;
  }

  const fragment = document.createDocumentFragment();

  filtered.forEach((ch) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'toc-item';
    btn.dataset.slug = ch.slug;
    if (ch.slug === activeSlug) btn.classList.add('is-active');
    if (readSlugs.has(ch.slug)) btn.classList.add('is-read');

    const idxSpan = document.createElement('span');
    idxSpan.className = 'toc-index';
    idxSpan.textContent = ch.shortIndex;

    const content = document.createElement('span');
    content.className = 'toc-content';

    const titleRow = document.createElement('span');
    titleRow.className = 'toc-title-row';

    const titleSpan = document.createElement('span');
    titleSpan.className = 'toc-title';
    titleSpan.textContent = ch.title;

    const metaSpan = document.createElement('span');
    metaSpan.className = 'toc-meta';
    metaSpan.textContent = formatReadMinutes(ch.words);

    titleRow.appendChild(titleSpan);
    titleRow.appendChild(metaSpan);

    const previewSpan = document.createElement('span');
    previewSpan.className = 'toc-preview';
    previewSpan.textContent = ch.preview;

    content.appendChild(titleRow);
    content.appendChild(previewSpan);

    btn.appendChild(idxSpan);
    btn.appendChild(content);

    btn.addEventListener('click', () => {
      navigateToChapter(ch.slug, { scrollToTop: true });
      closeMobileToc();
    });

    fragment.appendChild(btn);
  });

  els.chapterList.appendChild(fragment);
}

function createHighlightedTextFragment(text, query) {
  const fragment = document.createDocumentFragment();
  if (!query) {
    fragment.appendChild(document.createTextNode(text));
    return fragment;
  }

  const lower = text.toLowerCase();
  const qLower = query.toLowerCase();
  let cursor = 0;

  while (cursor < text.length) {
    const idx = lower.indexOf(qLower, cursor);
    if (idx === -1) {
      fragment.appendChild(document.createTextNode(text.slice(cursor)));
      break;
    }
    if (idx > cursor) {
      fragment.appendChild(document.createTextNode(text.slice(cursor, idx)));
    }
    const mark = document.createElement('mark');
    mark.className = 'search-hl';
    mark.textContent = text.slice(idx, idx + query.length);
    fragment.appendChild(mark);
    cursor = idx + query.length;
  }

  return fragment;
}

function buildChapterSectionElement(ch, highlightQuery = '') {
  const section = document.createElement('section');
  section.className = 'chapter-section';
  section.id = ch.slug;
  section.dataset.chapterSlug = ch.slug;

  const headingWrap = document.createElement('header');
  headingWrap.className = 'chapter-heading-wrap';

  const eyebrow = document.createElement('span');
  eyebrow.className = 'chapter-eyebrow';
  eyebrow.textContent = `${ch.eyebrow} · ${formatNumber(ch.words)} слов · ${formatReadMinutes(ch.words)}`;

  const h2 = document.createElement('h2');
  h2.className = 'chapter-title';
  h2.textContent = ch.title;

  headingWrap.appendChild(eyebrow);
  headingWrap.appendChild(h2);
  section.appendChild(headingWrap);

  let isFirstParagraph = true;

  ch.blocks.forEach((block) => {
    if (block.type === 'break') {
      const sep = document.createElement('div');
      sep.className = 'scene-break';
      sep.setAttribute('aria-hidden', 'true');
      sep.textContent = '* * *';
      section.appendChild(sep);
      return;
    }

    const p = document.createElement('p');
    p.className = 'prose-paragraph';
    p.dataset.blockIndex = String(block.index);

    const trimmed = block.text;
    const startsWithDialogue = trimmed.startsWith('—') || trimmed.startsWith('-');
    if (startsWithDialogue) {
      p.classList.add('is-dialogue');
    }

    if (isFirstParagraph) {
      isFirstParagraph = false;
      if (/^[А-ЯЁA-Z]/.test(trimmed)) {
        p.classList.add('has-dropcap');
      }
    }

    if (highlightQuery) {
      p.appendChild(createHighlightedTextFragment(trimmed, highlightQuery));
    } else {
      p.textContent = trimmed;
    }

    section.appendChild(p);
  });

  if (ch.slug === 'epilogue') {
    const endNote = document.createElement('p');
    endNote.className = 'source-note';
    endNote.textContent = 'Конец текста. Источник архивной публикации: glukhovsky.com.';
    section.appendChild(endNote);
  }

  return section;
}

function updateStatusAndPagination() {
  const { book, activeSlug, viewMode } = state;
  const idx = book.chapters.findIndex((c) => c.slug === activeSlug);
  const ch = book.chapters[idx] || book.chapters[0];

  els.currentCrumb.textContent =
    viewMode === 'all' ? `Весь текст · ${ch.title}` : `${ch.title} · ${idx + 1} / ${book.chapters.length}`;
  els.chapterStats.textContent = `${formatNumber(ch.words)} слов · ${formatReadMinutes(ch.words)}`;

  if (viewMode === 'chapter') {
    els.chapterPagination.hidden = false;
    const prev = idx > 0 ? book.chapters[idx - 1] : null;
    const next = idx < book.chapters.length - 1 ? book.chapters[idx + 1] : null;

    els.prevChapterBtn.disabled = !prev;
    els.prevChapterLabel.textContent = prev ? prev.title : 'Начало книги';
    els.prevChapterBtn.dataset.targetSlug = prev ? prev.slug : '';

    els.nextChapterBtn.disabled = !next;
    els.nextChapterLabel.textContent = next ? next.title : 'Конец книги';
    els.nextChapterBtn.dataset.targetSlug = next ? next.slug : '';
  } else {
    els.chapterPagination.hidden = true;
  }
}

function setupAllModeObserver() {
  if (state.observer) {
    state.observer.disconnect();
    state.observer = null;
  }

  if (state.viewMode !== 'all') return;

  state.observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((e) => e.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

      if (visible.length > 0) {
        const slug = visible[0].target.dataset.chapterSlug;
        if (slug && slug !== state.activeSlug) {
          state.activeSlug = slug;
          markChapterRead(slug);
          syncActiveTocHighlight();
          updateStatusAndPagination();
        }
      }
    },
    {
      rootMargin: '-80px 0px -65% 0px',
      threshold: 0,
    }
  );

  els.proseCanvas.querySelectorAll('.chapter-section').forEach((sec) => {
    state.observer.observe(sec);
  });
}

function syncActiveTocHighlight() {
  els.chapterList.querySelectorAll('.toc-item').forEach((item) => {
    const isActive = item.dataset.slug === state.activeSlug;
    item.classList.toggle('is-active', isActive);
    if (item.dataset.slug && state.readSlugs.has(item.dataset.slug)) {
      item.classList.add('is-read');
    }
    if (isActive) {
      item.scrollIntoView({ block: 'nearest' });
    }
  });
}

function markChapterRead(slug) {
  state.readSlugs.add(slug);
  saveReadSlugs();
  localStorage.setItem(STORAGE_KEYS.lastChapter, slug);
}

function renderProse() {
  const { book, activeSlug, viewMode, pendingTarget } = state;
  const highlightQuery = pendingTarget && pendingTarget.slug === activeSlug ? pendingTarget.query : '';

  if (state.observer) {
    state.observer.disconnect();
    state.observer = null;
  }

  els.proseCanvas.textContent = '';

  const showFullDossier = viewMode === 'all' || activeSlug === 'chapter-1';
  els.dossierHeader.hidden = !showFullDossier;

  if (viewMode === 'all') {
    const fragment = document.createDocumentFragment();
    book.chapters.forEach((ch) => {
      const q = pendingTarget && pendingTarget.slug === ch.slug ? pendingTarget.query : '';
      fragment.appendChild(buildChapterSectionElement(ch, q));
    });
    els.proseCanvas.appendChild(fragment);
    setupAllModeObserver();
  } else {
    const ch = book.chapters.find((c) => c.slug === activeSlug) || book.chapters[0];
    els.proseCanvas.appendChild(buildChapterSectionElement(ch, highlightQuery));
  }

  updateStatusAndPagination();
  syncActiveTocHighlight();
  updateScrollProgress();

  if (pendingTarget) {
    const targetSection = els.proseCanvas.querySelector(
      `[data-chapter-slug="${pendingTarget.slug}"]`
    );
    const targetP = targetSection
      ? targetSection.querySelector(`[data-block-index="${pendingTarget.blockIndex}"]`)
      : null;

    if (targetP) {
      requestAnimationFrame(() => {
        targetP.scrollIntoView({ behavior: 'smooth', block: 'center' });
        targetP.classList.add('paragraph-target-flash');
        setTimeout(() => targetP.classList.remove('paragraph-target-flash'), 1800);
      });
    }
    state.pendingTarget = null;
  }
}

function navigateToChapter(slug, options = {}) {
  const { scrollToTop = true, updateHash = true } = options;
  const exists = state.book.chapters.some((c) => c.slug === slug);
  if (!exists) return;

  state.activeSlug = slug;
  markChapterRead(slug);

  if (updateHash) {
    history.replaceState(null, '', `#${slug}`);
  }

  if (state.viewMode === 'all') {
    if (!els.proseCanvas.querySelector(`[data-chapter-slug="${slug}"]`)) {
      renderProse();
    }
    const targetEl = document.getElementById(slug);
    if (targetEl && scrollToTop) {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    updateStatusAndPagination();
    syncActiveTocHighlight();
  } else {
    renderProse();
    if (scrollToTop) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }
}

function updateScrollProgress() {
  const doc = document.documentElement;
  const scrollTop = window.scrollY || doc.scrollTop;
  const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);

  if (state.viewMode === 'all') {
    const pct = Math.min(100, Math.max(0, (scrollTop / maxScroll) * 100));
    els.progressBar.style.width = `${pct.toFixed(1)}%`;
  } else {
    const idx = state.book ? state.book.chapters.findIndex((c) => c.slug === state.activeSlug) : 0;
    const total = state.book ? state.book.chapters.length : 1;
    const chapterScrollFrac = Math.min(1, Math.max(0, scrollTop / maxScroll));
    const overallPct = ((Math.max(0, idx) + chapterScrollFrac) / total) * 100;
    els.progressBar.style.width = `${Math.min(100, overallPct).toFixed(1)}%`;
  }

  if (scrollTop > 120) {
    localStorage.setItem(STORAGE_KEYS.lastScrollY, String(Math.round(scrollTop)));
  }
}

function openMobileToc() {
  els.sidebarToc.classList.add('is-open');
  els.drawerBackdrop.hidden = false;
  els.mobileTocBtn.setAttribute('aria-expanded', 'true');
}

function closeMobileToc() {
  els.sidebarToc.classList.remove('is-open');
  els.drawerBackdrop.hidden = true;
  els.mobileTocBtn.setAttribute('aria-expanded', 'false');
}

function openSearchModal(initialQuery = '') {
  els.searchModal.hidden = false;
  els.fullSearchInput.value = initialQuery;
  els.fullSearchInput.focus();
  runFullTextSearch(initialQuery);
}

function closeSearchModal() {
  els.searchModal.hidden = true;
}

function buildSnippet(text, matchIdx, queryLen) {
  const padBefore = 55;
  const padAfter = 110;
  const start = Math.max(0, matchIdx - padBefore);
  const end = Math.min(text.length, matchIdx + queryLen + padAfter);
  const prefix = start > 0 ? '…' : '';
  const suffix = end < text.length ? '…' : '';
  return {
    snippet: prefix + text.slice(start, end) + suffix,
  };
}

function runFullTextSearch(rawQuery) {
  const q = rawQuery.trim();
  els.searchResultsList.textContent = '';

  if (q.length < 2) {
    els.searchMetaLine.textContent = 'Введите минимум 2 символа для поиска по всем главам.';
    return;
  }

  const qLower = q.toLowerCase();
  const matches = [];
  const limit = 60;

  for (const ch of state.book.chapters) {
    for (const block of ch.blocks) {
      if (block.type !== 'p') continue;
      const idx = block.text.toLowerCase().indexOf(qLower);
      if (idx !== -1) {
        matches.push({
          slug: ch.slug,
          chapterTitle: ch.title,
          blockIndex: block.index,
          text: block.text,
          matchIdx: idx,
        });
        if (matches.length >= limit) break;
      }
    }
    if (matches.length >= limit) break;
  }

  if (matches.length === 0) {
    els.searchMetaLine.textContent = `По запросу «${q}» ничего не найдено.`;
    return;
  }

  els.searchMetaLine.textContent =
    matches.length >= limit
      ? `Показаны первые ${limit} совпадений по запросу «${q}».`
      : `Найдено совпадений: ${matches.length}.`;

  const fragment = document.createDocumentFragment();

  matches.forEach((m) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'search-result-item';

    const chLabel = document.createElement('span');
    chLabel.className = 'search-result-chapter';
    chLabel.textContent = m.chapterTitle;

    const { snippet } = buildSnippet(m.text, m.matchIdx, q.length);
    const snippetEl = document.createElement('span');
    snippetEl.className = 'search-result-snippet';
    snippetEl.appendChild(createHighlightedTextFragment(snippet, q));

    btn.appendChild(chLabel);
    btn.appendChild(snippetEl);

    btn.addEventListener('click', () => {
      closeSearchModal();
      state.pendingTarget = {
        slug: m.slug,
        blockIndex: m.blockIndex,
        query: q,
      };
      navigateToChapter(m.slug, { scrollToTop: false });
    });

    fragment.appendChild(btn);
  });

  els.searchResultsList.appendChild(fragment);
}

function checkResumeBookmark() {
  const savedSlug = localStorage.getItem(STORAGE_KEYS.lastChapter);
  if (!savedSlug || savedSlug === 'chapter-1') return;

  const currentHash = window.location.hash.replace('#', '');
  if (currentHash && currentHash !== 'intro') return;

  const ch = state.book.chapters.find((c) => c.slug === savedSlug);
  if (!ch) return;

  els.resumeDetail.textContent = `Вы остановились на разделе «${ch.title}»`;
  els.resumeBanner.hidden = false;

  els.resumeGoBtn.addEventListener('click', () => {
    els.resumeBanner.hidden = true;
    navigateToChapter(savedSlug, { scrollToTop: true });
  });

  els.resumeDismissBtn.addEventListener('click', () => {
    els.resumeBanner.hidden = true;
  });
}

function handleHashChange() {
  if (!state.book) return;
  const hash = window.location.hash.replace('#', '');
  if (!hash || hash === 'intro') {
    if (state.viewMode === 'chapter') {
      state.activeSlug = 'chapter-1';
      renderProse();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }

  const matched = state.book.chapters.find((c) => c.slug === hash);
  if (matched) {
    navigateToChapter(matched.slug, { scrollToTop: true, updateHash: false });
  }
}

function bindEvents() {
  document.querySelectorAll('[data-nav-intro]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      if (state.viewMode === 'chapter') {
        state.activeSlug = 'chapter-1';
        renderProse();
      }
      history.replaceState(null, '', '#intro');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  document.querySelectorAll('[data-nav-chapter]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      const chNum = el.dataset.navChapter;
      navigateToChapter(`chapter-${chNum}`, { scrollToTop: true });
    });
  });

  els.scrollTopBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  els.jumpTopBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  els.focusModeBtn.addEventListener('click', () => {
    state.focusMode = !state.focusMode;
    applyFocusMode();
  });

  els.mobileTocBtn.addEventListener('click', openMobileToc);
  els.closeTocBtn.addEventListener('click', closeMobileToc);
  els.drawerBackdrop.addEventListener('click', closeMobileToc);

  els.tocFilterInput.addEventListener('input', (e) => {
    state.tocFilter = e.target.value;
    renderToc();
  });

  els.tocFilterInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && state.tocFilter.trim().length >= 2) {
      e.preventDefault();
      openSearchModal(state.tocFilter.trim());
    }
  });

  document.querySelectorAll('[data-view-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextMode = btn.dataset.viewMode;
      if (nextMode === state.viewMode) return;
      state.viewMode = nextMode;
      applyViewModeButtons();
      renderProse();
      if (nextMode === 'all') {
        const activeEl = document.getElementById(state.activeSlug);
        if (activeEl) {
          requestAnimationFrame(() => activeEl.scrollIntoView({ block: 'start' }));
        }
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  });

  document.querySelectorAll('[data-font-family]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.fontFamily = btn.dataset.fontFamily;
      applyTypographySettings();
    });
  });

  els.fontDecBtn.addEventListener('click', () => {
    state.fontSize = clampNumber(state.fontSize - 1, 15, 24);
    applyTypographySettings();
  });

  els.fontIncBtn.addEventListener('click', () => {
    state.fontSize = clampNumber(state.fontSize + 1, 15, 24);
    applyTypographySettings();
  });

  els.prevChapterBtn.addEventListener('click', () => {
    const slug = els.prevChapterBtn.dataset.targetSlug;
    if (slug) navigateToChapter(slug, { scrollToTop: true });
  });

  els.nextChapterBtn.addEventListener('click', () => {
    const slug = els.nextChapterBtn.dataset.targetSlug;
    if (slug) navigateToChapter(slug, { scrollToTop: true });
  });

  els.openSearchBtn.addEventListener('click', () => openSearchModal(''));
  els.closeSearchBtn.addEventListener('click', closeSearchModal);
  els.searchModal.addEventListener('click', (e) => {
    if (e.target === els.searchModal) closeSearchModal();
  });

  let searchTimer = null;
  els.fullSearchInput.addEventListener('input', (e) => {
    clearTimeout(searchTimer);
    const val = e.target.value;
    searchTimer = setTimeout(() => runFullTextSearch(val), 120);
  });

  window.addEventListener('scroll', updateScrollProgress, { passive: true });
  window.addEventListener('hashchange', handleHashChange);

  document.addEventListener('keydown', (e) => {
    const targetTag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
    const isTyping = targetTag === 'input' || targetTag === 'textarea';

    if (e.key === 'Escape') {
      if (!els.searchModal.hidden) {
        closeSearchModal();
      } else if (els.sidebarToc.classList.contains('is-open')) {
        closeMobileToc();
      }
      return;
    }

    if (e.key === '/' && !isTyping && els.searchModal.hidden) {
      e.preventDefault();
      openSearchModal('');
      return;
    }

    if (!isTyping && els.searchModal.hidden && state.viewMode === 'chapter') {
      if (e.key === 'ArrowLeft' && !els.prevChapterBtn.disabled) {
        const slug = els.prevChapterBtn.dataset.targetSlug;
        if (slug) navigateToChapter(slug, { scrollToTop: true });
      } else if (e.key === 'ArrowRight' && !els.nextChapterBtn.disabled) {
        const slug = els.nextChapterBtn.dataset.targetSlug;
        if (slug) navigateToChapter(slug, { scrollToTop: true });
      }
    }
  });
}

async function init() {
  applyTypographySettings();
  applyFocusMode();
  applyViewModeButtons();
  bindEvents();

  try {
    const response = await fetch(TEXT_URL);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const buffer = await response.arrayBuffer();
    const rawText = decodeBuffer(buffer);
    state.book = parseBookText(rawText);

    const hashSlug = window.location.hash.replace('#', '');
    if (hashSlug && state.book.chapters.some((c) => c.slug === hashSlug)) {
      state.activeSlug = hashSlug;
    } else {
      state.activeSlug = state.book.chapters[0]?.slug || 'chapter-1';
    }

    renderDossier();
    renderToc();
    renderProse();
    checkResumeBookmark();
  } catch (err) {
    els.proseCanvas.textContent = '';
    const errDiv = document.createElement('div');
    errDiv.className = 'error-state';
    errDiv.textContent = `Не удалось загрузить текст произведения (${err.message}).`;
    els.proseCanvas.appendChild(errDiv);
    els.currentCrumb.textContent = 'Ошибка загрузки';
  }
}

init();
