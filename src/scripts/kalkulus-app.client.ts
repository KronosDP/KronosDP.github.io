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
    parseUrlHash();
    renderContent();
  } catch {
    activeTitleEl.textContent = 'Latihan Kalkulus 1';
    activeSubtitleEl.textContent = 'Gagal memuat soal. Coba lagi atau buka arsip PDF.';
    retryBtn.hidden = false;
    return;
  }
  setupEventListeners();
  el('kalkulus-app').dataset.ready = '';
}

function showEmptyState(title: string, message: string) {
  const wrapper = document.createElement('div');
  wrapper.className = 'empty-state';
  const heading = document.createElement('h3');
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
    button.className = `kalkulus-pr-item ${pr.pr_number === state.activePR ? 'is-active' : ''}`;
    button.dataset.pr = String(pr.pr_number);
    button.innerHTML = `<span class="kalkulus-pr-item__num">PR ${pr.pr_number}</span><span class="kalkulus-pr-item__title">${pr.pr_title}</span>`;
    button.addEventListener('click', () => {
      state.activePR = pr.pr_number;
      pushListFragment();
      highlightActivePr();
      if (drawer.open) drawer.close();
      clearSearch();
      renderContent();
    });
    li.appendChild(button);
    prListEl.appendChild(li);
  }
}

function renderContent() {
  // Fade the swap rather than snapping straight to new content: hide,
  // rebuild synchronously, then let it fade back in on the next frame.
  // The timeout is a safety net if rAF never fires (e.g. a backgrounded
  // tab), so the content can't get stuck invisible.
  contentEl.classList.add('is-fading');
  renderContentInner();
  const reveal = () => contentEl.classList.remove('is-fading');
  requestAnimationFrame(reveal);
  setTimeout(reveal, 200);
}

function renderContentInner() {
  if (!state.data) return;
  const pr = state.data.prs.find((p) => p.pr_number === state.activePR);
  if (!pr) return;

  activeTitleEl.textContent = `PR ${pr.pr_number}: ${pr.pr_title}`;
  activeSubtitleEl.textContent = 'Materi latihan mahasiswa untuk persiapan ujian.';
  downloadProblemEl.href = pr.pdf_url;
  downloadSolutionEl.href = pr.sol_pdf_url;

  contentEl.innerHTML = '';

  const separate = state.mode === 'separate';
  modeInlineBtn.classList.toggle('is-active', !separate);
  modeSeparateBtn.classList.toggle('is-active', separate);
  separateTabsEl.style.display = separate ? 'flex' : 'none';
  tabProblemsBtn.classList.toggle('is-active', state.activeTab === 'problems');
  tabSolutionsBtn.classList.toggle('is-active', state.activeTab === 'solutions');
  if (pr.topics.length === 0) {
    showEmptyState('Soal belum tersedia', 'Materi untuk PR ini belum diunggah.');
    return;
  }

  let topics = pr.topics.map((topic, index) => ({ ...topic, number: index + 1 }));
  if (state.searchQuery) {
    const query = state.searchQuery.toLowerCase();
    topics = topics
      .map((topic) => ({
        ...topic,
        problems: topic.problems.filter(
          (p) =>
            p.problem_raw.toLowerCase().includes(query) ||
            p.solution_raw.toLowerCase().includes(query) ||
            topic.topic_name.toLowerCase().includes(query),
        ),
      }))
      .filter((t) => t.problems.length > 0 || t.topic_name.toLowerCase().includes(query));

    if (topics.length === 0) {
      showEmptyState('Pencarian tidak ditemukan', `Tidak ada soal atau solusi yang cocok dengan kata kunci "${state.searchQuery}".`);
      return;
    }
  }

  if (!separate) {
    for (const topic of topics) {
      const section = document.createElement('div');
      section.className = 'topic-section';
      section.innerHTML = `<header class="topic-header"><h3 class="topic-title">Topik ${topic.number}: ${topic.topic_name}</h3><span class="topic-points">${topic.points} Poin</span></header>`;
      const list = document.createElement('div');
      list.className = 'card-list';

      for (const prob of topic.problems) {
        const pId = `prob-pr${pr.pr_number}-t${topic.number}-p${prob.id}`;
        const sId = `sol-pr${pr.pr_number}-t${topic.number}-p${prob.id}`;
        const wrapper = document.createElement('div');
        wrapper.innerHTML = `
          <div class="problem-card" id="${pId}">
            <div class="card-header"><span class="card-label">Soal ${topic.number}.${prob.id}</span><button class="card-btn toggle-sol-btn" data-target="${sId}">Tampilkan Solusi</button></div>
            <div class="card-body">${wrapBareMathEnvironments(prob.problem_html)}</div>
          </div>
          <div class="solution-collapse" id="${sId}">
            <div class="solution-card">
              <div class="card-header"><span class="card-label">Solusi Soal ${topic.number}.${prob.id}</span><button class="card-btn card-btn-teal hide-sol-btn" data-target="${sId}">Sembunyikan</button></div>
              <div class="card-body">${wrapBareMathEnvironments(prob.solution_html)}</div>
            </div>
          </div>`;
        list.appendChild(wrapper);
      }
      section.appendChild(list);
      contentEl.appendChild(section);
    }
    setupInlineToggles();
  } else {
    for (const topic of topics) {
      const section = document.createElement('div');
      section.className = 'topic-section';
      section.innerHTML = `<header class="topic-header"><h3 class="topic-title">Topik ${topic.number}: ${topic.topic_name}</h3><span class="topic-points">${topic.points} Poin</span></header>`;
      const list = document.createElement('div');
      list.className = 'card-list';

      for (const prob of topic.problems) {
        const pId = `prob-pr${pr.pr_number}-t${topic.number}-p${prob.id}`;
        const sId = `sol-pr${pr.pr_number}-t${topic.number}-p${prob.id}`;
        const card = document.createElement('div');
        if (state.activeTab === 'problems') {
          card.innerHTML = `<div class="problem-card" id="${pId}"><div class="card-header"><span class="card-label">Soal ${topic.number}.${prob.id}</span><button class="card-btn jump-to-sol-btn" data-target-tab="solutions" data-target-id="${sId}">Lihat Solusi &rarr;</button></div><div class="card-body">${wrapBareMathEnvironments(prob.problem_html)}</div></div>`;
        } else {
          card.innerHTML = `<div class="solution-card" id="${sId}"><div class="card-header"><span class="card-label">Solusi Soal ${topic.number}.${prob.id}</span><button class="card-btn card-btn-teal jump-to-prob-btn" data-target-tab="problems" data-target-id="${pId}">&larr; Kembali ke Soal</button></div><div class="card-body">${wrapBareMathEnvironments(prob.solution_html)}</div></div>`;
        }
        list.appendChild(card);
      }
      section.appendChild(list);
      contentEl.appendChild(section);
    }
    setupSeparateJumpLinks();
  }

  renderMath();
}

function setupInlineToggles() {
  document.querySelectorAll<HTMLButtonElement>('.toggle-sol-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.target!);
      target?.classList.toggle('open');
      const isOpen = target?.classList.contains('open');
      btn.textContent = isOpen ? 'Sembunyikan' : 'Tampilkan Solusi';
      btn.classList.toggle('card-btn-teal', Boolean(isOpen));
    });
  });
  document.querySelectorAll<HTMLButtonElement>('.hide-sol-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.target!);
      target?.classList.remove('open');
      const toggleBtn = document.querySelector<HTMLButtonElement>(`.toggle-sol-btn[data-target="${btn.dataset.target}"]`);
      if (toggleBtn) {
        toggleBtn.textContent = 'Tampilkan Solusi';
        toggleBtn.classList.remove('card-btn-teal');
      }
    });
  });
}

function setupSeparateJumpLinks() {
  document.querySelectorAll<HTMLButtonElement>('.jump-to-sol-btn, .jump-to-prob-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeTab = btn.dataset.targetTab as Tab;
      pushFragment(btn.dataset.targetId!);
      renderContent();
      scrollToCard(btn.dataset.targetId!);
    });
  });
}

function pushFragment(id: string) {
  const hash = '#' + id;
  if (location.hash !== hash) history.pushState(null, '', hash);
}

function pushListFragment() {
  const tab = state.mode === 'separate' ? '-' + state.activeTab : '';
  pushFragment('pr' + state.activePR + tab);
}

function scrollToCard(cardId: string) {
  setTimeout(() => {
    const card = document.getElementById(cardId);
    if (!card) return;
    card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    card.classList.add('highlight-pulse');
    setTimeout(() => card.classList.remove('highlight-pulse'), 1600);
  }, 150);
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

  let searchTimeout: ReturnType<typeof setTimeout>;
  searchInputEl.addEventListener('input', (e) => {
    const value = (e.target as HTMLInputElement).value;
    state.searchQuery = value;
    clearSearchBtn.style.display = value ? 'block' : 'none';
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(renderContent, 300);
  });
  clearSearchBtn.addEventListener('click', () => {
    clearSearch();
    renderContent();
  });

  window.addEventListener('hashchange', () => {
    clearSearch();
    parseUrlHash();
    renderContent();
  });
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
    if (mobileLayout.matches) menuToggleEl.focus({ preventScroll: true });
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

function clearSearch() {
  searchInputEl.value = '';
  state.searchQuery = '';
  clearSearchBtn.style.display = 'none';
}

function parseUrlHash() {
  const hash = window.location.hash;
  const cardMatch = hash.match(/^#(prob|sol)-pr(\d+)-t([0-9]+)-p([0-9]+)$/);
  const prMatch = hash.match(/^#pr(\d+)(?:-(problems|solutions))?$/);

  const number = hash ? Number(cardMatch?.[2] ?? prMatch?.[1]) : 1;
  if (!state.data?.prs.some((pr) => pr.pr_number === number)) return;
  state.activePR = number;
  state.mode = cardMatch || prMatch?.[2] ? 'separate' : 'inline';
  state.activeTab = cardMatch?.[1] === 'sol' || prMatch?.[2] === 'solutions' ? 'solutions' : 'problems';
  highlightActivePr();
  if (cardMatch) {
    scrollToCard(hash.substring(1));
  }
}

function highlightActivePr() {
  document.querySelectorAll<HTMLButtonElement>('.kalkulus-pr-item').forEach((elem) => {
    elem.classList.toggle('is-active', Number(elem.dataset.pr) === state.activePR);
  });
}

retryBtn.addEventListener('click', init);
init();
