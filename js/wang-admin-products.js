/**
 * 中国农业银行主题网站 - 后台产品管理脚本
 * 姓名：王一鸣    学号：24002060518    时间：2026-12-06
 * 功能：产品列表、搜索、分类 / 状态筛选、分页、新增、编辑、删除
 */
'use strict';

(function () {
  const admin = window.wangAdmin;
  const api = window.wangApi;
  const ui = window.wangUi;
  const body = document.getElementById('wangProductBody');
  if (!body) return;

  const state = { page: 1, size: 8, kw: '', category: '', status: '' };
  const cache = new Map();
  let categories = [];

  const IMAGES = [
    'images/product-wealth.jpg',
    'images/product-loan.jpg',
    'images/product-card.jpg',
    'images/hero-digital.jpg',
    'images/hero-city.jpg',
    'images/hero-rural.jpg',
    'images/news-rural.jpg',
    'images/news-green.jpg',
    'images/news-service.jpg',
    'images/about-hall.jpg'
  ];

  const kwEl = document.getElementById('wangProductKw');
  const catEl = document.getElementById('wangProductCat');
  const statusEl = document.getElementById('wangProductStatus');
  const totalEl = document.getElementById('wangProductTotal');
  const pagerEl = document.getElementById('wangProductPager');
  const modal = document.getElementById('wangProductModal');
  const form = document.getElementById('wangProductForm');
  const titleEl = document.getElementById('wangProductModalTitle');

  const fields = {
    name: document.getElementById('pName'),
    code: document.getElementById('pCode'),
    category_id: document.getElementById('pCategory'),
    subtitle: document.getElementById('pSubtitle'),
    image: document.getElementById('pImage'),
    tags: document.getElementById('pTags'),
    benchmark: document.getElementById('pBenchmark'),
    term_days: document.getElementById('pTerm'),
    min_amount: document.getElementById('pMin'),
    risk_level: document.getElementById('pRisk'),
    annual_rate: document.getElementById('pRate'),
    status: document.getElementById('pStatus'),
    featured: document.getElementById('pFeatured'),
    sales: document.getElementById('pSales'),
    summary: document.getElementById('pSummary'),
    description: document.getElementById('pDescription'),
    features: document.getElementById('pFeatures')
  };

  fields.image.innerHTML = IMAGES.map((src) => `<option value="${src}">${src.replace('images/', '')}</option>`).join('');

  api.categories().then((list) => {
    categories = list;
    catEl.innerHTML = '<option value="">全部分类</option>' + list.map((c) => `<option value="${c.id}">${ui.escape(c.name)}</option>`).join('');
    fields.category_id.innerHTML = list.map((c) => `<option value="${c.id}">${ui.escape(c.name)}</option>`).join('');
  }).catch(() => {});

  function load() {
    body.innerHTML = '<tr><td colspan="9"><div class="wang-admin-empty">数据加载中…</div></td></tr>';
    const params = { page: state.page, size: state.size };
    if (state.kw) params.kw = state.kw;
    if (state.category) params.category = state.category;
    if (state.status !== '') params.status = state.status;

    api.get('/api/admin/products?' + new URLSearchParams(params)).then((data) => {
      cache.clear();
      data.list.forEach((p) => cache.set(String(p.id), p));
      totalEl.textContent = data.total;
      if (!data.list.length) {
        body.innerHTML = '<tr><td colspan="9"><div class="wang-admin-empty"><i class="wang-icon icon-vault"></i>暂无符合条件的商品</div></td></tr>';
        pagerEl.innerHTML = '';
        return;
      }
      body.innerHTML = data.list.map((p) => `
        <tr>
          <td><img class="wang-table__thumb" src="../${ui.escape(p.image)}" alt="${ui.escape(p.name)}"></td>
          <td><div class="wang-table__name">${ui.escape(p.name)}</div><div class="wang-table__sub">${ui.escape(p.code)} · ${ui.formatNumber(p.sales)} 人关注</div></td>
          <td>${ui.escape(p.category_name)}</td>
          <td style="font-family:var(--wang-font-number);color:var(--wang-gold-700)">${ui.escape(p.benchmark || '--')}</td>
          <td>${ui.escape(p.term_label)}</td>
          <td>${ui.escape(p.min_amount_label)}</td>
          <td>${ui.escape(p.risk_label)}</td>
          <td><span class="wang-tag ${p.status ? '' : 'wang-tag--off'}">${p.status ? '在售' : '下架'}</span></td>
          <td><div class="wang-table__ops"><button type="button" class="wang-table__op" data-edit="${p.id}">编辑</button><button type="button" class="wang-table__op is-danger" data-del="${p.id}">删除</button></div></td>
        </tr>`).join('');
      ui.pagination(pagerEl, data, (page) => { state.page = page; load(); });
    }).catch((err) => {
      body.innerHTML = '<tr><td colspan="9"><div class="wang-admin-empty">' + ui.escape(err.message) + '</div></td></tr>';
    });
  }

  function openForm(product) {
    form.reset();
    fields.category_id.value = categories[0] ? String(categories[0].id) : '';
    fields.image.value = 'images/product-wealth.jpg';
    fields.term_days.value = '90';
    fields.min_amount.value = '1000';
    fields.risk_level.value = '2';
    fields.annual_rate.value = '2.50';
    fields.sales.value = '0';
    fields.status.value = '1';
    fields.featured.value = '0';

    if (product) {
      titleEl.textContent = '编辑产品 · ' + product.name;
      fields.name.value = product.name;
      fields.code.value = product.code;
      fields.category_id.value = String(product.category_id);
      fields.subtitle.value = product.subtitle || '';
      fields.image.value = product.image || 'images/product-wealth.jpg';
      fields.tags.value = (product.tags || []).join(',');
      fields.benchmark.value = product.benchmark || '';
      fields.term_days.value = product.term_days;
      fields.min_amount.value = product.min_amount;
      fields.risk_level.value = String(product.risk_level);
      fields.annual_rate.value = product.annual_rate;
      fields.status.value = String(product.status);
      fields.featured.value = String(product.featured);
      fields.sales.value = product.sales;
      fields.summary.value = product.summary || '';
      fields.description.value = product.description || '';
      fields.features.value = (product.features || []).join('\n');
      form.dataset.id = String(product.id);
    } else {
      titleEl.textContent = '新增产品';
      delete form.dataset.id;
    }
    admin.openModal('wangProductModal');
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const payload = {
      name: fields.name.value.trim(),
      code: fields.code.value.trim(),
      category_id: Number(fields.category_id.value),
      subtitle: fields.subtitle.value.trim(),
      image: fields.image.value,
      tags: fields.tags.value.trim(),
      benchmark: fields.benchmark.value.trim(),
      term_days: Number(fields.term_days.value) || 0,
      min_amount: Number(fields.min_amount.value) || 0,
      risk_level: Number(fields.risk_level.value),
      annual_rate: Number(fields.annual_rate.value) || 0,
      status: Number(fields.status.value),
      featured: Number(fields.featured.value),
      sales: Number(fields.sales.value) || 0,
      summary: fields.summary.value.trim(),
      description: fields.description.value.trim(),
      features: fields.features.value.split('\n').map((s) => s.trim()).filter(Boolean)
    };
    if (!payload.name || !payload.code || !payload.summary || !payload.category_id) {
      ui.toast('请完整填写产品名称、编号、分类与摘要', 'error');
      return;
    }
    const submit = document.getElementById('wangProductSubmit');
    submit.disabled = true;
    const request = form.dataset.id
      ? api.put('/api/admin/products/' + form.dataset.id, payload)
      : api.post('/api/admin/products', payload);
    request.then(() => {
      ui.toast(form.dataset.id ? '产品已更新' : '产品已新增');
      admin.closeModal('wangProductModal');
      load();
    }).catch((err) => ui.toast(err.message, 'error')).finally(() => { submit.disabled = false; });
  });

  body.addEventListener('click', (e) => {
    const editBtn = e.target.closest('[data-edit]');
    if (editBtn) {
      openForm(cache.get(editBtn.dataset.edit));
      return;
    }
    const delBtn = e.target.closest('[data-del]');
    if (delBtn) {
      const product = cache.get(delBtn.dataset.del);
      ui.confirm({
        title: '删除产品',
        message: '确定删除“' + (product ? product.name : '') + '”吗？删除后前台将不再展示，且不可恢复。',
        okText: '确认删除'
      }).then((ok) => {
        if (!ok) return;
        api.del('/api/admin/products/' + delBtn.dataset.del).then(() => {
          ui.toast('产品已删除');
          load();
        }).catch((err) => ui.toast(err.message, 'error'));
      });
    }
  });

  document.getElementById('wangProductAdd').addEventListener('click', () => openForm(null));
  kwEl.addEventListener('input', ui.debounce(() => { state.kw = kwEl.value.trim(); state.page = 1; load(); }, 350));
  catEl.addEventListener('change', () => { state.category = catEl.value; state.page = 1; load(); });
  statusEl.addEventListener('change', () => { state.status = statusEl.value; state.page = 1; load(); });

  load();
})();
