/**
 * 中国农业银行主题网站 - 搜索页脚本
 * 姓名：王一鸣    学号：24002060518    时间：2026-11-30
 * 功能：关键词搜索接口调用、产品 / 资讯结果切换、搜索历史本地存储、分页
 */
'use strict';

(function () {
  const ui = window.wangUi;
  const api = window.wangApi;
  const HISTORY_KEY = 'wang_search_history';

  const form = document.getElementById('wangSearchForm');
  const input = document.getElementById('wangSearchInput');
  const listEl = document.getElementById('wangSearchList');
  const pager = document.getElementById('wangSearchPager');
  const kwEl = document.getElementById('wangSearchKw');
  const tabs = document.getElementById('wangSearchTabs');
  const productCount = document.getElementById('wangSearchProductCount');
  const newsCount = document.getElementById('wangSearchNewsCount');
  const historyWrap = document.getElementById('wangSearchHistoryWrap');
  const historyEl = document.getElementById('wangSearchHistory');

  let keyword = ui.query('kw').trim();
  let type = 'product';
  let page = 1;
  let result = { productTotal: 0, productList: [], newsList: [] };

  function readHistory() {
    try {
      return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
    } catch (e) {
      return [];
    }
  }

  function saveHistory(word) {
    if (!word) return;
    const list = readHistory().filter((item) => item !== word);
    list.unshift(word);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, 8)));
    renderHistory();
  }

  function renderHistory() {
    const list = readHistory();
    historyWrap.hidden = list.length === 0;
    historyEl.innerHTML = list.map((word) => `<button type="button" class="wang-filter__opt" data-word="${ui.escape(word)}">${ui.escape(word)}</button>`).join('');
  }

  function emptyState(text) {
    return `<div class="wang-empty" style="border:0"><i class="wang-icon icon-search"></i><p>${ui.escape(text)}</p></div>`;
  }

  function renderProducts() {
    if (!result.productList.length) {
      listEl.innerHTML = emptyState(keyword ? '没有找到与“' + keyword + '”相关的产品，换个关键词试试' : '请输入关键词开始搜索');
      pager.innerHTML = '';
      return;
    }
    listEl.innerHTML = result.productList.map((p) => `
      <article class="wang-searchitem">
        <img src="${ui.escape(p.image)}" alt="${ui.escape(p.name)}">
        <div class="wang-searchitem__body">
          <a href="detail.html?id=${p.id}"><h3>${ui.escape(p.name)}</h3></a>
          <p>${ui.escape(p.summary)}</p>
          <div class="wang-searchitem__meta">
            <span>${ui.escape(p.category_name)}</span>
            <span>${ui.escape(p.risk_label)}</span>
            <span>${ui.escape(p.term_label)}</span>
            <span>${ui.escape(p.min_amount_label)}</span>
          </div>
        </div>
        <div class="wang-searchitem__rate"><strong>${ui.escape(p.benchmark || '--')}</strong><span>业绩比较基准</span></div>
      </article>`).join('');
    ui.pagination(pager, { total: result.productTotal, page, size: 6 }, (next) => {
      page = next;
      load();
    });
  }

  function renderNews() {
    if (!result.newsList.length) {
      listEl.innerHTML = emptyState(keyword ? '没有找到相关资讯' : '请输入关键词开始搜索');
      pager.innerHTML = '';
      return;
    }
    listEl.innerHTML = result.newsList.map((n) => `
      <article class="wang-searchitem" data-news="${n.id}" style="cursor:pointer">
        <img src="${ui.escape(n.image)}" alt="${ui.escape(n.title)}">
        <div class="wang-searchitem__body">
          <h3>${ui.escape(n.title)}</h3>
          <p>${ui.escape(n.summary)}</p>
          <div class="wang-searchitem__meta"><span>${ui.escape(n.category)}</span><span>${ui.escape(n.published_at)}</span><span>阅读 ${ui.formatNumber(n.views)}</span></div>
        </div>
        <span class="wang-textlink">阅读全文 <i class="wang-icon icon-arrow-right"></i></span>
      </article>`).join('');
    pager.innerHTML = '';
  }

  function render() {
    kwEl.textContent = keyword ? '“' + keyword + '”' : '';
    productCount.textContent = result.productTotal;
    newsCount.textContent = result.newsList.length;
    tabs.querySelectorAll('[data-type]').forEach((btn) => btn.classList.toggle('is-active', btn.dataset.type === type));
    if (type === 'product') renderProducts();
    else renderNews();
  }

  function load() {
    if (!keyword) {
      result = { productTotal: 0, productList: [], newsList: [] };
      render();
      return;
    }
    listEl.innerHTML = '<div class="wang-skeleton" style="margin:0"><div class="wang-skeleton__body"><div class="wang-skeleton__line" style="width:70%"></div><div class="wang-skeleton__line" style="width:90%"></div><div class="wang-skeleton__line" style="width:40%"></div></div></div>';
    api.search({ kw: keyword, page, size: 6 }).then((data) => {
      result = data;
      render();
      saveHistory(keyword);
    }).catch((err) => {
      listEl.innerHTML = emptyState(err.message);
    });
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const word = input.value.trim();
    if (!word) {
      ui.toast('请输入搜索关键词', 'error');
      input.focus();
      return;
    }
    keyword = word;
    page = 1;
    type = 'product';
    window.history.replaceState(null, '', 'search.html?kw=' + encodeURIComponent(keyword));
    load();
  });

  tabs.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-type]');
    if (!btn || btn.dataset.type === type) return;
    type = btn.dataset.type;
    render();
  });

  historyEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-word]');
    if (!btn) return;
    input.value = btn.dataset.word;
    keyword = btn.dataset.word;
    page = 1;
    window.history.replaceState(null, '', 'search.html?kw=' + encodeURIComponent(keyword));
    load();
  });

  document.getElementById('wangClearHistory').addEventListener('click', () => {
    localStorage.removeItem(HISTORY_KEY);
    renderHistory();
    ui.toast('搜索历史已清空');
  });

  // 资讯全文弹窗
  listEl.addEventListener('click', (e) => {
    const item = e.target.closest('[data-news]');
    if (!item) return;
    api.get('/api/news/' + item.dataset.news).then((news) => {
      const modal = document.createElement('div');
      modal.className = 'wang-modal is-open';
      modal.innerHTML = `
        <div class="wang-modal__mask"></div>
        <div class="wang-modal__box" style="max-width:640px">
          <button type="button" class="wang-modal__close" aria-label="关闭"><i class="wang-icon icon-close"></i></button>
          <p class="wang-news__cat">${ui.escape(news.category)} · ${ui.escape(news.published_at)}</p>
          <h3 style="margin:10px 0 16px;line-height:1.5">${ui.escape(news.title)}</h3>
          <img src="${ui.escape(news.image)}" alt="${ui.escape(news.title)}" style="width:100%;height:240px;object-fit:cover;border-radius:6px;margin-bottom:16px">
          <p style="font-size:13.5px;line-height:2;color:#3A4A42">${ui.escape(news.content)}</p>
          <div class="wang-modal__actions" style="margin-top:22px"><button type="button" class="wang-btn wang-btn--sm wang-btn--primary" data-close>关闭</button></div>
        </div>`;
      document.body.appendChild(modal);
      const close = () => modal.remove();
      modal.querySelector('.wang-modal__mask').addEventListener('click', close);
      modal.querySelector('.wang-modal__close').addEventListener('click', close);
      modal.querySelector('[data-close]').addEventListener('click', close);
    }).catch((err) => ui.toast(err.message, 'error'));
  });

  input.value = keyword;
  renderHistory();
  load();
})();
