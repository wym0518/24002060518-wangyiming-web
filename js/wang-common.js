/**
 * 中国农业银行主题网站 - 公共脚本（接口请求、登录态、通用交互）
 * 姓名：王一鸣    学号：24002060518    时间：2026-11-24
 */
'use strict';

(function (window, document) {
  const WANG_TOKEN_KEY = 'wang_token';
  const WANG_USER_KEY = 'wang_user';

  /* ------------------------------ 本地存储与登录态 ------------------------------ */
  const wangStore = {
    get token() {
      return window.localStorage.getItem(WANG_TOKEN_KEY) || '';
    },
    set token(value) {
      if (value) window.localStorage.setItem(WANG_TOKEN_KEY, value);
      else window.localStorage.removeItem(WANG_TOKEN_KEY);
    },
    get user() {
      try {
        return JSON.parse(window.localStorage.getItem(WANG_USER_KEY) || 'null');
      } catch (e) {
        return null;
      }
    },
    set user(value) {
      if (value) window.localStorage.setItem(WANG_USER_KEY, JSON.stringify(value));
      else window.localStorage.removeItem(WANG_USER_KEY);
    },
    clear() {
      window.localStorage.removeItem(WANG_TOKEN_KEY);
      window.localStorage.removeItem(WANG_USER_KEY);
    }
  };

  /* ------------------------------ 网络请求 ------------------------------ */
  async function wangRequest(path, options) {
    const opts = Object.assign({ method: 'GET', headers: {} }, options || {});
    if (opts.body && typeof opts.body !== 'string') {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(opts.body);
    }
    const token = wangStore.token;
    if (token) opts.headers.Authorization = `Bearer ${token}`;

    let resp;
    try {
      resp = await fetch(path, opts);
    } catch (e) {
      throw new Error('网络连接失败，请确认已启动本地服务');
    }
    let json;
    try {
      json = await resp.json();
    } catch (e) {
      throw new Error('接口返回格式异常');
    }
    if (json.code === 401) {
      wangStore.clear();
      if (window.location.pathname.indexOf('/admin/') === 0) {
        window.location.href = 'login.html?redirect=' + encodeURIComponent(window.location.pathname);
      }
    }
    if (json.code !== 0) {
      const err = new Error(json.message || '请求失败');
      err.code = json.code;
      err.status = resp.status;
      throw err;
    }
    return json.data;
  }

  const wangApi = {
    request: wangRequest,
    get(path) { return wangRequest(path); },
    post(path, body) { return wangRequest(path, { method: 'POST', body }); },
    put(path, body) { return wangRequest(path, { method: 'PUT', body }); },
    del(path) { return wangRequest(path, { method: 'DELETE' }); },
    products(params) { return wangRequest('/api/products?' + new URLSearchParams(params)); },
    product(id) { return wangRequest('/api/products/' + id); },
    categories() { return wangRequest('/api/categories'); },
    news(params) { return wangRequest('/api/news?' + new URLSearchParams(params || {})); },
    rates() { return wangRequest('/api/rates'); },
    branches(params) { return wangRequest('/api/branches?' + new URLSearchParams(params || {})); },
    search(params) { return wangRequest('/api/search?' + new URLSearchParams(params)); },
    stats() { return wangRequest('/api/stats/public'); },
    captcha() { return wangRequest('/api/captcha'); }
  };

  /* ------------------------------ 通用工具 ------------------------------ */
  function wangEscape(text) {
    const div = document.createElement('div');
    div.textContent = String(text === undefined || text === null ? '' : text);
    return div.innerHTML;
  }

  function wangQuery(name, search) {
    return new URLSearchParams(search || window.location.search).get(name) || '';
  }

  function wangDebounce(fn, delay) {
    let timer = null;
    return function (...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), delay || 300);
    };
  }

  function wangThrottle(fn, delay) {
    let last = 0;
    return function (...args) {
      const now = Date.now();
      if (now - last < (delay || 200)) return;
      last = now;
      fn.apply(this, args);
    };
  }

  function wangFormatNumber(num) {
    return Number(num || 0).toLocaleString('zh-CN');
  }

  function wangFormatMoney(num) {
    return Number(num || 0).toLocaleString('zh-CN', { maximumFractionDigits: 0 });
  }

  function wangInitial(name) {
    return String(name || '农').trim().slice(0, 1);
  }

  /* ------------------------------ 产品卡片模板 ------------------------------ */
  function wangProductCard(product) {
    const p = product || {};
    const url = 'detail.html?id=' + encodeURIComponent(p.id);
    return `<article class="wang-product">
      <a class="wang-product__media" href="${url}">
        <img src="${wangEscape(p.image || 'images/product-wealth.jpg')}" alt="${wangEscape(p.name)}" loading="lazy">
        <span class="wang-product__cat">${wangEscape(p.category_name || '金融产品')}</span>
        <span class="wang-product__risk">${wangEscape(p.risk_label || '')}</span>
      </a>
      <div class="wang-product__body">
        <a href="${url}"><h3 class="wang-product__title">${wangEscape(p.name)}</h3></a>
        <p class="wang-product__sub">${wangEscape(p.subtitle || p.summary)}</p>
        <dl class="wang-product__meta">
          <div><dt>业绩基准</dt><dd class="is-gold">${wangEscape(p.benchmark || '--')}</dd></div>
          <div><dt>产品期限</dt><dd>${wangEscape(p.term_label || '--')}</dd></div>
          <div><dt>起购金额</dt><dd>${wangEscape(p.min_amount_label || '--')}</dd></div>
        </dl>
        <div class="wang-product__foot">
          <a class="wang-product__link" href="${url}">查看详情 <i class="wang-icon icon-arrow-right"></i></a>
          <span class="wang-product__sales">${wangFormatNumber(p.sales || 0)} 人关注</span>
        </div>
      </div>
    </article>`;
  }

  /* ------------------------------ 轻提示 ------------------------------ */
  let wangToastTimer = null;
  function wangToast(message, type) {
    let el = document.getElementById('wangToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'wangToast';
      el.className = 'wang-toast';
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.className = 'wang-toast' + (type === 'error' ? ' is-error' : '');
    void el.offsetWidth;
    el.classList.add('is-show');
    clearTimeout(wangToastTimer);
    wangToastTimer = setTimeout(() => el.classList.remove('is-show'), 2600);
  }

  /* ------------------------------ 确认弹窗 ------------------------------ */
  function wangConfirm(options) {
    return new Promise((resolve) => {
      const opt = Object.assign({ title: '操作确认', message: '确定要执行该操作吗？', okText: '确定', cancelText: '取消' }, options || {});
      const modal = document.createElement('div');
      modal.className = 'wang-modal';
      modal.innerHTML = `
        <div class="wang-modal__mask"></div>
        <div class="wang-modal__box">
          <button type="button" class="wang-modal__close" aria-label="关闭"><i class="wang-icon icon-close"></i></button>
          <h3>${wangEscape(opt.title)}</h3>
          <p>${wangEscape(opt.message)}</p>
          <div class="wang-modal__actions">
            <button type="button" class="wang-btn wang-btn--sm wang-btn--ghost" data-role="cancel">${wangEscape(opt.cancelText)}</button>
            <button type="button" class="wang-btn wang-btn--sm wang-btn--primary" data-role="ok">${wangEscape(opt.okText)}</button>
          </div>
        </div>`;
      document.body.appendChild(modal);
      void modal.offsetWidth;
      modal.classList.add('is-open');

      const close = (result) => {
        modal.classList.remove('is-open');
        setTimeout(() => modal.remove(), 280);
        resolve(result);
      };
      modal.querySelector('.wang-modal__mask').addEventListener('click', () => close(false));
      modal.querySelector('.wang-modal__close').addEventListener('click', () => close(false));
      modal.querySelector('[data-role="cancel"]').addEventListener('click', () => close(false));
      modal.querySelector('[data-role="ok"]').addEventListener('click', () => close(true));
    });
  }

  /* ------------------------------ 分页渲染 ------------------------------ */
  function wangRenderPagination(container, info, onChange) {
    if (!container) return;
    const totalPages = Math.max(1, info.totalPages || Math.ceil(info.total / info.size) || 1);
    const page = Math.max(1, info.page || 1);
    const pages = [];
    const push = (n) => { if (!pages.includes(n)) pages.push(n); };
    push(1);
    for (let i = page - 1; i <= page + 1; i++) {
      if (i > 1 && i < totalPages) push(i);
    }
    if (totalPages > 1) push(totalPages);
    pages.sort((a, b) => a - b);

    let html = `<button type="button" class="wang-page-btn" data-page="${page - 1}" ${page <= 1 ? 'disabled' : ''} aria-label="上一页"><i class="wang-icon icon-chevron-left"></i></button>`;
    let prev = 0;
    pages.forEach((n) => {
      if (prev && n - prev > 1) html += '<span class="wang-page-btn" style="border:0;background:none;pointer-events:none">…</span>';
      html += `<button type="button" class="wang-page-btn ${n === page ? 'is-active' : ''}" data-page="${n}">${n}</button>`;
      prev = n;
    });
    html += `<button type="button" class="wang-page-btn" data-page="${page + 1}" ${page >= totalPages ? 'disabled' : ''} aria-label="下一页"><i class="wang-icon icon-chevron-right"></i></button>`;
    html += `<span class="wang-pagination__info">${page} / ${totalPages}</span>`;
    container.innerHTML = html;
    container.querySelectorAll('[data-page]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = Number(btn.dataset.page);
        if (target >= 1 && target <= totalPages && target !== page) onChange(target);
      });
    });
  }

  /* ------------------------------ 页头 / 登录态 ------------------------------ */
  function wangRefreshHeader() {
    const user = wangStore.user;
    const loginEl = document.querySelector('.wang-header__login');
    const userEl = document.querySelector('.wang-header__user');
    if (!loginEl || !userEl) return;
    if (user) {
      loginEl.style.display = 'none';
      userEl.classList.add('is-visible');
      userEl.querySelector('i').textContent = wangInitial(user.real_name || user.username);
      userEl.querySelector('span').textContent = user.real_name || user.username;
    } else {
      loginEl.style.display = '';
      userEl.classList.remove('is-visible');
    }
  }

  function wangLogout(redirect) {
    const done = () => {
      wangStore.clear();
      wangRefreshHeader();
      wangToast('已安全退出');
      setTimeout(() => { window.location.href = redirect || 'index.html'; }, 500);
    };
    if (wangStore.token) {
      wangApi.post('/api/user/logout', {}).then(done).catch(done);
    } else {
      done();
    }
  }

  /* ------------------------------ 通用初始化 ------------------------------ */
  function wangInitCommon() {
    wangRefreshHeader();

    // 页头滚动阴影
    const header = document.querySelector('.wang-header');
    const backtop = document.getElementById('wangBacktop');
    const onScroll = wangThrottle(() => {
      if (header) header.classList.toggle('is-scrolled', window.scrollY > 12);
      if (backtop) backtop.classList.toggle('is-show', window.scrollY > 480);
    }, 120);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    if (backtop) {
      backtop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
    }

    // 滚动进场
    const revealItems = document.querySelectorAll('.wang-reveal');
    if (revealItems.length) {
      if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              io.unobserve(entry.target);
            }
          });
        }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
        revealItems.forEach((el) => io.observe(el));
      } else {
        revealItems.forEach((el) => el.classList.add('is-visible'));
      }
    }

    // 页脚年份
    document.querySelectorAll('[data-wang-year]').forEach((el) => {
      el.textContent = new Date().getFullYear();
    });
  }

  window.wangStore = wangStore;
  window.wangApi = wangApi;
  window.wangUi = {
    escape: wangEscape,
    query: wangQuery,
    debounce: wangDebounce,
    throttle: wangThrottle,
    formatNumber: wangFormatNumber,
    formatMoney: wangFormatMoney,
    initial: wangInitial,
    productCard: wangProductCard,
    toast: wangToast,
    confirm: wangConfirm,
    pagination: wangRenderPagination,
    refreshHeader: wangRefreshHeader,
    logout: wangLogout
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wangInitCommon);
  } else {
    wangInitCommon();
  }
})(window, document);
