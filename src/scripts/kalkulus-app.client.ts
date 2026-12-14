import renderMathInElement from 'katex/contrib/auto-render';
import { mathMacros } from '../lib/math-macros.mjs';

interface Problem {
  id: number;
  problem_raw: string;
  problem_html: string;
  solution_raw: string;
  solution_html: string;
}
interface Topic {
  topic_name: string;
  points: string;
  instructions?: string;
  problems: Problem[];
}
interface PR {
  pr_number: number;
  pr_title: string;
  pdf_url: string;
  sol_pdf_url: string;
  topics: Topic[];
}
interface KalkulusData {
  course_code: string;
  course_name: string;
  prs: PR[];
}

type Mode = 'inline' | 'separate';
type Tab = 'problems' | 'solutions';

const state = {
  data: null as KalkulusData | null,
  activePR: 1,
  mode: 'inline' as Mode,
  activeTab: 'problems' as Tab,
  searchQuery: '',
};

const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

const prListEl = el<HTMLUListElement>('kalkulus-pr-list');
const contentEl = el('kalkulus-content');
const activeTitleEl = el('kalkulus-active-title');
const activeSubtitleEl = el('kalkulus-active-subtitle');
const downloadProblemEl = el<HTMLAnchorElement>('kalkulus-download-problem');
const downloadSolutionEl = el<HTMLAnchorElement>('kalkulus-download-solution');
const modeInlineBtn = el('kalkulus-mode-inline');
const modeSeparateBtn = el('kalkulus-mode-separate');
const separateTabsEl = el('kalkulus-separate-tabs');
const tabProblemsBtn = el('kalkulus-tab-problems');
const tabSolutionsBtn = el('kalkulus-tab-solutions');
const searchInputEl = el<HTMLInputElement>('kalkulus-search-input');
const clearSearchBtn = el('kalkulus-clear-search');
const menuToggleEl = el('kalkulus-menu-toggle');
const sidebarEl = el('kalkulus-sidebar');
const drawer = el<HTMLDialogElement>('kalkulus-drawer');
const closeDrawer = el<HTMLButtonElement>('kalkulus-drawer-close');
const mobileLayout = window.matchMedia('(max-width: 900px)');
const notice = el('kalkulus-notice');
const expanded = new Set<string>();
const overflowObserver = new ResizeObserver((entries) => {
  for (const { target } of entries) {
    if (target.scrollWidth > target.clientWidth && target.clientWidth > 0) {
      target.setAttribute('tabindex', '0');
      target.setAttribute('role', 'region');
      const label = target.previousElementSibling?.querySelector('.card-label')?.textContent;
      target.setAttribute('aria-label', label + ' · Geser untuk membaca rumus');
    } else {
      for (const key of ['tabindex', 'aria-label', 'role']) target.removeAttribute(key);
    }
  }
});

const retryBtn = el<HTMLButtonElement>('kalkulus-retry');

// The source data writes display-math environments (align*, gather*, ...)
// bare, without $$/\[ \] delimiters -- MathJax (the old renderer) detects
// those environments on its own, but KaTeX's auto-render only scans for
// configured delimiters and silently leaves undelimited LaTeX as text. Wrap
// them here so auto-render actually reaches them.
const BARE_DISPLAY_ENV = /\\begin\{(align\*?|gather\*?|alignat\*?|equation\*?)\}[\s\S]*?\\end\{\1\}/g;
function wrapBareMathEnvironments(html: string): string {
  return html.replace(BARE_DISPLAY_ENV, (match, _env, offset: number) => {
    const before = html.slice(Math.max(0, offset - 10), offset);
    const after = html.slice(offset + match.length, offset + match.length + 10);
    const alreadyWrapped = /(\$\$|\\\[)\s*$/.test(before) && /^\s*(\$\$|\\\])/.test(after);
    return alreadyWrapped ? match : `\\[${match}\\]`;
  });
}

async function init() {
  retryBtn.hidden = true;
  activeSubtitleEl.textContent = 'Memuat soal dan pembahasan…';
  try {
    const res = await fetch('/kalkulus/problems_data.json');
    if (!res.ok) throw new Error('Gagal mengambil data PR.');
    const data: KalkulusData = await res.json();
    if (!Array.isArray(data?.prs) || !data.prs.length) throw new Error('Data PR tidak tersedia.');
    state.data = data;
    renderSidebar();
    el('kalkulus-app').dataset.ready = '';
    restoreLocation();
  } catch {
    delete el('kalkulus-app').dataset.ready;
    activeTitleEl.textContent = 'Latihan Kalkulus 1';
    activeSubtitleEl.textContent = 'Gagal memuat soal. Coba lagi atau buka arsip PDF.';
    retryBtn.hidden = false;
    return;
  }
  setupEventListeners();
}

function showEmptyState(title: string, message: string) {
  const wrapper = document.createElement('div');
  wrapper.className = 'empty-state';
  const heading = document.createElement('h2');
  heading.textContent = title;
  const detail = document.createElement('p');
  detail.textContent = message;
  wrapper.append(heading, detail);
  contentEl.replaceChildren(wrapper);
}

function renderSidebar() {
  if (!state.data) return;
  prListEl.innerHTML = '';
  for (const pr of state.data.prs) {
    const li = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'kalkulus-pr-item';
    button.dataset.pr = String(pr.pr_number);
    button.innerHTML = `<span class="kalkulus-pr-item__num">PR ${pr.pr_number}</span><span class="kalkulus-pr-item__title">${pr.pr_title}</span>`;
    button.addEventListener('click', () => {
      if (drawer.open) drawer.close();
      if (state.activePR === pr.pr_number && notice.hidden) return;
      state.activePR = pr.pr_number;
      setSearch('');
      pushListFragment();
      renderContent();
      window.scrollTo({ top: 0, behavior: 'instant' });
    });
    li.appendChild(button);
    prListEl.appendChild(li);
  }
}

const symbols: Record<string, string> = {
  '√': '\\sqrt', '∫': '\\int', 'π': '\\pi', '∞': '\\infty', '≤': '\\le', '≥': '\\ge',
  '→': '\\to', 'δ': '\\delta', 'ε': '\\epsilon', 'θ': '\\theta', '−': '-', '∑': '\\sum',
};

function searchable(text: string) {
  return text.trim().toLowerCase().replace(/\s+/g, ' ').replace(/[√∫π∞≤≥→δεθ−∑]/g, (ch) => symbols[ch]);
}

let pendingFilter: number | undefined;
let renderedHash = '';

function renderContent() {
  window.clearTimeout(pendingFilter);
  overflowObserver.disconnect();
  // Fade the swap rather than snapping straight to new content: hide,
  // rebuild synchronously, then let it fade back in on the next frame.
  // The timeout is a safety net if rAF never fires (e.g. a backgrounded
  // tab), so the content can't get stuck invisible.
  contentEl.classList.add('is-fading');
  renderContentInner();
  renderedHash = location.hash;
  const reveal = () => contentEl.classList.remove('is-fading');
  requestAnimationFrame(reveal);
  setTimeout(reveal, 200);
}

function renderContentInner() {
  if (!state.data) return;
  const pr = state.data.prs.find((p) => p.pr_number === state.activePR);
  if (!pr) return;

  activeTitleEl.textContent = `PR ${pr.pr_number}: ${pr.pr_title}`;
  for (const button of prListEl.querySelectorAll('button')) {
    button.setAttribute('aria-current', String(Number(button.dataset.pr) === pr.pr_number));
  }
  activeSubtitleEl.textContent = pr.pr_number === 6
    ? 'Total bobot topik sesuai lembar soal asli adalah 105 poin.'
    : 'Materi latihan mahasiswa untuk persiapan ujian.';
  downloadProblemEl.href = pr.pdf_url;
  downloadSolutionEl.href = pr.sol_pdf_url;

  contentEl.innerHTML = '';

  const separate = state.mode === 'separate';
  modeInlineBtn.setAttribute('aria-pressed', String(!separate));
  modeSeparateBtn.setAttribute('aria-pressed', String(separate));
  separateTabsEl.style.display = separate ? 'flex' : 'none';
  tabProblemsBtn.setAttribute('aria-pressed', String(state.activeTab === 'problems'));
  tabSolutionsBtn.setAttribute('aria-pressed', String(state.activeTab === 'solutions'));
  if (pr.topics.length === 0) {
    showEmptyState('Soal belum tersedia', 'Materi untuk PR ini belum diunggah.');
    return;
  }

  let topics = pr.topics.map((topic, index) => ({ ...topic, number: index + 1 }));
  const query = searchable(state.searchQuery);
  if (query) {
    topics = topics
      .map((topic) => ({
        ...topic,
        problems: topic.problems.filter((p) =>
          [topic.topic_name, topic.instructions ?? '', p.problem_raw, p.solution_raw]
            .some((text) => searchable(text).includes(query)),
        ),
      }))
      .filter((t) => t.problems.length > 0);

    if (topics.length === 0) {
      showEmptyState('Pencarian tidak ditemukan', `Tidak ada soal atau solusi yang cocok dengan kata kunci "${state.searchQuery}".`);
      return;
    }
  }

  for (const topic of topics) {
    const section = document.createElement('div');
    section.className = 'topic-section';
    section.innerHTML = `<header class="topic-header"><h2 class="topic-title">Topik ${topic.number}: ${topic.topic_name}</h2><span class="topic-points">${topic.points} Poin</span></header>`;
    if (topic.instructions) {
      const instructions = document.createElement('p');
      instructions.textContent = topic.instructions;
      section.append(instructions);
    }
    const list = document.createElement('div');
    list.className = 'card-list';
    for (const prob of topic.problems) {
      const number = `${topic.number}.${prob.id}`;
      const suffix = `pr${pr.pr_number}-t${topic.number}-p${prob.id}`;
      const pId = 'prob-' + suffix;
      const sId = 'sol-' + suffix;
      const wrapper = document.createElement('div');
      const parts = prob.problem_html.includes('<ol') ? ' has-subparts' : '';
      const question = `
        <div class="problem-card" id="${pId}">
          <div class="card-header"><span class="card-label">Soal ${number}</span>
            ${separate
              ? `<button class="card-btn jump-to-sol-btn" aria-label="Lihat Solusi ${number}" data-target-tab="solutions" data-target-id="${sId}">Lihat Solusi &rarr;</button>`
              : `<button class="card-btn toggle-sol-btn" data-number="${number}" aria-expanded="false" aria-controls="${sId}">Tampilkan Solusi</button>`}
          </div>
          <div class="card-body${parts}">${wrapBareMathEnvironments(prob.problem_html)}</div>
        </div>`;
      const answer = `
        <div class="solution-card" ${separate ? `id="${sId}"` : ''}>
          <div class="card-header"><span class="card-label">Solusi Soal ${number}</span>
            ${separate
              ? `<button class="card-btn card-btn-teal jump-to-prob-btn" aria-label="Kembali ke Soal ${number}" data-target-tab="problems" data-target-id="${pId}">&larr; Kembali ke Soal</button>`
              : `<button class="card-btn card-btn-teal hide-sol-btn" aria-label="Sembunyikan dan kembali ke soal ${number}">Sembunyikan</button>`}
          </div>
          <div class="card-body${parts}">${wrapBareMathEnvironments(prob.solution_html)}</div>
        </div>`;
      wrapper.innerHTML = separate
        ? (state.activeTab === 'problems' ? question : answer)
        : question + `<div class="solution-collapse" id="${sId}">${answer}</div>`;
      list.append(wrapper);
    }
    section.append(list);
    contentEl.append(section);
  }
  if (separate) setupSeparateJumpLinks();
  else setupInlineToggles();
  renderMath();
  for (const body of contentEl.querySelectorAll('.card-body')) overflowObserver.observe(body);
}

function setupInlineToggles() {
  document.querySelectorAll<HTMLButtonElement>('.toggle-sol-btn').forEach((btn) => {
    const target = el(btn.getAttribute('aria-controls')!);
    function setOpen(isOpen: boolean) {
      if (isOpen) expanded.add(target.id);
      else expanded.delete(target.id);
      target.classList.toggle('open', isOpen);
      btn.setAttribute('aria-expanded', String(isOpen));
      btn.textContent = isOpen ? 'Sembunyikan' : 'Tampilkan Solusi';
      btn.setAttribute('aria-label', btn.textContent + ' ' + btn.dataset.number);
      btn.classList.toggle('card-btn-teal', isOpen);
    }
    setOpen(expanded.has(target.id));
    btn.addEventListener('click', () => setOpen(btn.getAttribute('aria-expanded') !== 'true'));
    target.querySelector('.hide-sol-btn')!.addEventListener('click', () => {
      setOpen(false);
      btn.focus();
    });
  });
}

function setupSeparateJumpLinks() {
  document.querySelectorAll<HTMLButtonElement>('.jump-to-sol-btn, .jump-to-prob-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const fromCard = btn.closest('.problem-card, .solution-card')!.id;
      history.replaceState({ query: state.searchQuery, fromCard }, '');
      state.activeTab = btn.dataset.targetTab as Tab;
      pushFragment(btn.dataset.targetId!);
      renderContent();
      scrollToCard(btn.dataset.targetId!);
    });
  });
}

function pushFragment(id: string) {
  notice.hidden = true;
  const hash = '#' + id;
  if (location.hash !== hash) history.pushState({ query: state.searchQuery }, '', hash);
}

function listFragment() {
  const tab = state.mode === 'separate' ? '-' + state.activeTab : '';
  return 'pr' + state.activePR + tab;
}

function pushListFragment() {
  pushFragment(listFragment());
}

async function scrollToCard(cardId: string) {
  const card = document.getElementById(cardId);
  if (!card) return;
  const button = card.querySelector('button');
  const align = () => card.scrollIntoView({ behavior: 'instant', block: 'start' });
  button?.focus({ preventScroll: true });
  align();
  // On a direct visit, native fragment navigation can reset focus at load.
  // Never take focus back from a control the visitor has moved to.
  if (document.readyState !== 'complete') {
    await new Promise<void>((resolve) => window.addEventListener('load', () => resolve(), { once: true }));
    await new Promise(requestAnimationFrame);
    if (!card.isConnected) return;
    if (document.activeElement === document.body || document.activeElement === card) {
      button?.focus({ preventScroll: true });
    }
  }
  // Typesetting and diagrams above the target can still change its position.
  const images = Array.from(contentEl.querySelectorAll('img'))
    .filter((img) => img.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING)
    .map((img) => img.decode().catch(() => {}));
  await Promise.all([document.fonts.ready, ...images]);
  if (!card.isConnected || !card.contains(document.activeElement)) return;
  align();
  card.classList.add('highlight-pulse');
  setTimeout(() => card.classList.remove('highlight-pulse'), 1600);
}

function renderMath() {
  renderMathInElement(contentEl, {
    delimiters: [
      { left: '$$', right: '$$', display: true },
      { left: '\\[', right: '\\]', display: true },
      { left: '$', right: '$', display: false },
      { left: '\\(', right: '\\)', display: false },
    ],
    macros: mathMacros,
    throwOnError: false,
  });
}

function setupEventListeners() {
  modeInlineBtn.addEventListener('click', () => setMode('inline'));
  modeSeparateBtn.addEventListener('click', () => setMode('separate'));
  tabProblemsBtn.addEventListener('click', () => setTab('problems'));
  tabSolutionsBtn.addEventListener('click', () => setTab('solutions'));

  function filter(value: string) {
    setSearch(value);
    history.replaceState({ query: value }, '');
    // Avoid typesetting every equation between rapid keystrokes.
    window.clearTimeout(pendingFilter);
    if (!value) {
      renderContent();
      return;
    }
    pendingFilter = window.setTimeout(() => {
      // Only a search can remove a valid deep link. Never replace a new
      // navigation while a previous filter is waiting to render.
      const hash = location.hash;
      if (hash !== renderedHash) return;
      renderContent();
      if (/^#(sol|prob)-/.test(hash) && !document.getElementById(hash.slice(1))) {
        renderedHash = '#' + listFragment();
        history.replaceState({ query: value }, '', renderedHash);
      }
    }, 150);
  }
  searchInputEl.addEventListener('input', () => filter(searchInputEl.value));
  clearSearchBtn.addEventListener('click', () => {
    filter('');
    searchInputEl.focus();
  });

  document.querySelector('.skip-link')?.addEventListener('click', (event) => {
    event.preventDefault();
    el('main').focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
  // Browsers can dispatch both events on a single history traversal.
  function followHistory() {
    if (location.hash !== renderedHash || (history.state?.query ?? '') !== state.searchQuery) {
      restoreLocation();
    }
  }
  window.addEventListener('popstate', followHistory);
  window.addEventListener('hashchange', followHistory);
  menuToggleEl.addEventListener('click', () => {
    drawer.append(sidebarEl);
    drawer.showModal();
    menuToggleEl.setAttribute('aria-expanded', 'true');
    closeDrawer.focus();
  });
  closeDrawer.addEventListener('click', () => drawer.close());
  drawer.addEventListener('click', (event) => {
    if (event.target === drawer && event.clientX >= drawer.getBoundingClientRect().right) drawer.close();
  });
  drawer.addEventListener('close', () => {
    drawer.before(sidebarEl);
    menuToggleEl.setAttribute('aria-expanded', 'false');
    if (mobileLayout.matches && !contentEl.contains(document.activeElement)) menuToggleEl.focus({ preventScroll: true });
  });
  mobileLayout.addEventListener('change', () => {
    if (!mobileLayout.matches && drawer.open) drawer.close();
  });
}

function setMode(mode: Mode) {
  if (state.mode === mode) return;
  state.mode = mode;
  pushListFragment();
  renderContent();
}

function setTab(tab: Tab) {
  if (state.activeTab === tab) return;
  state.activeTab = tab;
  pushListFragment();
  renderContent();
}

function setSearch(value: string) {
  if (searchInputEl.value !== value) searchInputEl.value = value;
  state.searchQuery = value;
  clearSearchBtn.style.display = value ? 'block' : 'none';
}

function restoreLocation() {
  if (!state.data) return;
  if (drawer.open) drawer.close();
  const hash = location.hash;
  const card = hash.match(/^#(prob|sol)-pr([1-9]\d*)-t([1-9]\d*)-p([1-9]\d*)$/);
  const list = hash.match(/^#pr([1-9]\d*)(?:-(problems|solutions))?$/);
  const number = hash && hash !== '#main' ? Number(card?.[2] ?? list?.[1]) : 1;
  const pr = state.data.prs.find((item) => item.pr_number === number);
  const valid = pr && (!card || pr.topics[Number(card[3]) - 1]?.problems.some((p) => p.id === Number(card[4])));
  state.activePR = pr?.pr_number ?? state.data.prs[0].pr_number;
  state.mode = card || list?.[2] ? 'separate' : 'inline';
  state.activeTab = card?.[1] === 'sol' || list?.[2] === 'solutions' ? 'solutions' : 'problems';
  notice.hidden = Boolean(valid);
  setSearch(valid ? history.state?.query ?? '' : '');
  if (!valid) history.replaceState(null, '', '#' + listFragment());
  renderContent();
  const target = history.state?.fromCard ?? (valid && card ? hash.slice(1) : '');
  if (target) scrollToCard(target);
}

retryBtn.addEventListener('click', init);
init();
