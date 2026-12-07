/**
 * 中国农业银行主题网站 - 列表页脚本
 * 姓名：王一鸣    学号：24002060518    时间：2026-11-29
 * 功能：分类 / 风险 / 期限筛选、关键词过滤、排序、分页（数据全部来自接口）
 */
'use strict';

(function () {
  const ui = window.wangUi;
  const api = window.wangApi;

  const state = {
    page: 1,
    size: 6,
    category: ui.query('category') || 'all',
    risk: '',
    term: '',
    kw: ui.query('kw') || '',
    sort: ''
  };

  const catWrap = document.getElementById('wangFilterCats');
  const riskWrap = document.getElementById('wangFilterRisk');
  const termWrap = document.getElementById('wangFilterTerm');
  const grid = document.getElementById('wangListGrid');
  const pager = document.getElementById('wangListPager');
  const totalEl = document.getElementById('wangListTotal');
  const searchEl = document.getElementById('wangListSearch');
  const sortEl = document.getElementById('wangListSort');

  if (!grid) return;

  searchEl.value = state.kw;

  function skeleton() {
    grid.innerHTML = Array.from({ length: 4 }, () => (
      '<div class="wang-skeleton"><div class="wang-skeleton__media"></div><div class="wang-skeleton__body">' +
      '<div class="wang-skeleton__line" style="width:62%"></div>' +
      '<div class="wang-skeleton__line" style="width:88%"></div>' +
      '<div class="wang-skeleton__line" style="width:46%"></div></div></div>'
    )).join('');
  }

  function syncFilterButtons() {
    catWrap.querySelectorAll('[data-cat]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.cat === state.category);
    });
    riskWrap.querySelectorAll('[data-risk]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.risk === state.risk);
    });
    termWrap.querySelectorAll('[data-term]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.term === state.term);
    });
  }

  function syncUrl() {
    const params = new URLSearchParams();
    if (state.category !== 'all') params.set('category', state.category);
    if (state.kw) params.set('kw', state.kw);
    if (state.risk) params.set('risk', state.risk);
    if (state.term) params.set('term', state.term);
    if (state.sort) params.set('sort', state.sort);
    const query = params.toString();
    window.history.replaceState(null, '', 'list.html' + (query ? '?' + query : ''));
  }

  function load() {
    skeleton();
    pager.innerHTML = '';
    const params = { page: state.page, size: state.size };
    if (state.category !== 'all') params.category = state.category;
    if (state.risk) params.risk = state.risk;
    if (state.term) params.term = state.term;
    if (state.kw) params.kw = state.kw;
    if (state.sort) params.sort = state.sort;

    api.products(params).then((data) => {
      totalEl.textContent = data.total;
      if (!data.list.length) {
        grid.innerHTML = '<div class="wang-empty" style="grid-column:1/-1"><i class="wang-icon icon-search"></i><p>没有找到符合条件的产品，请调整筛选条件</p></div>';
        return;
      }
      grid.innerHTML = data.list.map(ui.productCard).join('');
      ui.pagination(pager, data, (page) => {
        state.page = page;
        load();
        window.scrollTo({ top: 320, behavior: 'smooth' });
      });
    }).catch((err) => {
      grid.innerHTML = '<div class="wang-empty" style="grid-column:1/-1"><p>' + ui.escape(err.message) + '</p></div>';
    });
  }

  // 分类数据由接口加载
  api.categories().then((list) => {
    const html = ['<button type="button" class="wang-filter__opt" data-cat="all">全部产品</button>']
      .concat(list.map((c) => `<button type="button" class="wang-filter__opt" data-cat="${ui.escape(c.slug)}">${ui.escape(c.name)}</button>`))
      .join('');
    catWrap.innerHTML = html;
    syncFilterButtons();
  }).catch(() => {});

  catWrap.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-cat]');
    if (!btn) return;
    state.category = btn.dataset.cat;
    state.page = 1;
    syncFilterButtons();
    syncUrl();
    load();
  });

  riskWrap.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-risk]');
    if (!btn) return;
    state.risk = btn.dataset.risk;
    state.page = 1;
    syncFilterButtons();
    syncUrl();
    load();
  });

  termWrap.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-term]');
    if (!btn) return;
    state.term = btn.dataset.term;
    state.page = 1;
    syncFilterButtons();
    syncUrl();
    load();
  });

  searchEl.addEventListener('input', ui.debounce(() => {
    state.kw = searchEl.value.trim();
    state.page = 1;
    syncUrl();
    load();
  }, 380));

  searchEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      state.kw = searchEl.value.trim();
      state.page = 1;
      syncUrl();
      load();
    }
  });

  sortEl.addEventListener('change', () => {
    state.sort = sortEl.value;
    state.page = 1;
    syncUrl();
    load();
  });

  document.getElementById('wangFilterReset').addEventListener('click', () => {
    state.category = 'all';
    state.risk = '';
    state.term = '';
    state.kw = '';
    state.sort = '';
    state.page = 1;
    searchEl.value = '';
    sortEl.value = '';
    syncFilterButtons();
    syncUrl();
    load();
    ui.toast('筛选条件已重置');
  });

  syncFilterButtons();
  load();
})();
