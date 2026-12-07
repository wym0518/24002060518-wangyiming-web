/**
 * 中国农业银行主题网站 - 网点查询脚本
 * 姓名：王一鸣    学号：24002060518    时间：2026-12-04
 * 功能：城市筛选、关键词搜索、分页、预约弹窗
 */
'use strict';

(function () {
  const ui = window.wangUi;
  const api = window.wangApi;
  const grid = document.getElementById('wangBranchGrid');
  const pager = document.getElementById('wangBranchPager');
  const cityWrap = document.getElementById('wangBranchCities');
  const searchEl = document.getElementById('wangBranchSearch');
  if (!grid) return;

  let state = { city: 'all', kw: '', page: 1, size: 6 };

  function renderCities(cities) {
    cityWrap.innerHTML = ['<button type="button" class="wang-branch__city" data-city="all">全部城市</button>']
      .concat((cities || []).map((c) => `<button type="button" class="wang-branch__city" data-city="${ui.escape(c)}">${ui.escape(c)}</button>`))
      .join('');
    paintCities();
  }

  function paintCities() {
    cityWrap.querySelectorAll('[data-city]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.city === state.city);
    });
  }

  function load() {
    grid.innerHTML = '<div class="wang-skeleton" style="grid-column:1/-1"><div class="wang-skeleton__body"><div class="wang-skeleton__line" style="width:40%"></div><div class="wang-skeleton__line" style="width:75%"></div></div></div>';
    api.branches({ page: state.page, size: state.size, city: state.city, kw: state.kw }).then((data) => {
      renderCities(data.cities);
      if (!data.list.length) {
        grid.innerHTML = '<div class="wang-empty" style="grid-column:1/-1"><i class="wang-icon icon-location"></i><p>没有找到符合条件的网点，请调整城市或关键词</p></div>';
        pager.innerHTML = '';
        return;
      }
      grid.innerHTML = data.list.map((b) => `
        <article class="wang-branch__card">
          <div class="wang-branch__top">
            <h3>${ui.escape(b.name)}</h3>
            <span class="wang-chip">${ui.escape(b.type)}</span>
          </div>
          <div class="wang-branch__info">
            <p><i class="wang-icon icon-location"></i><span>${ui.escape(b.city)} · ${ui.escape(b.district)} · ${ui.escape(b.address)}</span></p>
            <p><i class="wang-icon icon-phone"></i><span>${ui.escape(b.phone)}</span></p>
            <p><i class="wang-icon icon-clock"></i><span>${ui.escape(b.hours)}</span></p>
          </div>
          <div class="wang-branch__foot">
            <span>建议提前电话确认营业时间</span>
            <button type="button" class="wang-branch__book" data-book="${ui.escape(b.name)}">预约办理 <i class="wang-icon icon-arrow-right"></i></button>
          </div>
        </article>`).join('');
      ui.pagination(pager, data, (page) => {
        state.page = page;
        load();
        window.scrollTo({ top: 260, behavior: 'smooth' });
      });
    }).catch((err) => {
      grid.innerHTML = '<div class="wang-empty" style="grid-column:1/-1"><p>' + ui.escape(err.message) + '</p></div>';
    });
  }

  cityWrap.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-city]');
    if (!btn) return;
    state.city = btn.dataset.city;
    state.page = 1;
    paintCities();
    load();
  });

  searchEl.addEventListener('input', ui.debounce(() => {
    state.kw = searchEl.value.trim();
    state.page = 1;
    load();
  }, 350));

  grid.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-book]');
    if (!btn) return;
    ui.confirm({
      title: '预约办理',
      message: '将为您预约「' + btn.dataset.book + '」，请携带有效身份证件前往网点。本站为课程演示，预约不产生真实业务。',
      okText: '确认预约'
    }).then((ok) => {
      if (ok) ui.toast('预约成功，请留意网点来电');
    });
  });

  load();
})();
