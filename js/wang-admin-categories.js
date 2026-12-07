/**
 * 中国农业银行主题网站 - 后台分类管理脚本
 * 姓名：王一鸣    学号：24002060518    时间：2026-12-06
 */
'use strict';

(function () {
  const admin = window.wangAdmin;
  const api = window.wangApi;
  const ui = window.wangUi;
  const body = document.getElementById('wangCategoryBody');
  if (!body) return;

  const state = { page: 1, size: 8, kw: '' };
  const cache = new Map();
  const modal = document.getElementById('wangCategoryModal');
  const form = document.getElementById('wangCategoryForm');
  const titleEl = document.getElementById('wangCategoryModalTitle');
  const kwEl = document.getElementById('wangCategoryKw');

  const fields = {
    name: document.getElementById('cName'),
    slug: document.getElementById('cSlug'),
    icon: document.getElementById('cIcon'),
    sort: document.getElementById('cSort'),
    description: document.getElementById('cDesc')
  };

  function load() {
    const params = { page: state.page, size: state.size };
    if (state.kw) params.kw = state.kw;
    api.get('/api/admin/categories?' + new URLSearchParams(params)).then((data) => {
      cache.clear();
      data.list.forEach((c) => cache.set(String(c.id), c));
      document.getElementById('wangCategoryTotal').textContent = data.total;
      if (!data.list.length) {
        body.innerHTML = '<tr><td colspan="8"><div class="wang-admin-empty"><i class="wang-icon icon-menu"></i>暂无分类</div></td></tr>';
        return;
      }
      body.innerHTML = data.list.map((c) => `
        <tr>
          <td>${c.id}</td>
          <td><div class="wang-table__name">${ui.escape(c.name)}</div></td>
          <td><code style="font-size:11.5px;color:var(--wang-green-700)">${ui.escape(c.slug)}</code></td>
          <td><i class="wang-icon ${ui.escape(c.icon)}" style="font-size:16px;color:var(--wang-gold-600)"></i></td>
          <td style="max-width:260px;color:var(--wang-muted)">${ui.escape(c.description || '—')}</td>
          <td>${c.product_count} 个</td>
          <td>${c.sort}</td>
          <td><div class="wang-table__ops"><button type="button" class="wang-table__op" data-edit="${c.id}">编辑</button><button type="button" class="wang-table__op is-danger" data-del="${c.id}">删除</button></div></td>
        </tr>`).join('');
      ui.pagination(document.getElementById('wangCategoryPager'), data, (page) => { state.page = page; load(); });
    }).catch((err) => {
      body.innerHTML = '<tr><td colspan="8"><div class="wang-admin-empty">' + ui.escape(err.message) + '</div></td></tr>';
    });
  }

  function openForm(category) {
    form.reset();
    fields.icon.value = 'icon-chart';
    fields.sort.value = '99';
    if (category) {
      titleEl.textContent = '编辑分类 · ' + category.name;
      fields.name.value = category.name;
      fields.slug.value = category.slug;
      fields.icon.value = category.icon || 'icon-chart';
      fields.sort.value = category.sort;
      fields.description.value = category.description || '';
      form.dataset.id = String(category.id);
    } else {
      titleEl.textContent = '新增分类';
      delete form.dataset.id;
    }
    admin.openModal('wangCategoryModal');
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const payload = {
      name: fields.name.value.trim(),
      slug: fields.slug.value.trim(),
      icon: fields.icon.value,
      sort: Number(fields.sort.value) || 99,
      description: fields.description.value.trim()
    };
    if (!payload.name || !/^[a-z][a-z0-9-]{2,19}$/.test(payload.slug)) {
      ui.toast('请填写名称，分类标识需为小写字母开头的 3-20 位英文', 'error');
      return;
    }
    const request = form.dataset.id
      ? api.put('/api/admin/categories/' + form.dataset.id, payload)
      : api.post('/api/admin/categories', payload);
    request.then(() => {
      ui.toast('分类已保存');
      admin.closeModal('wangCategoryModal');
      load();
    }).catch((err) => ui.toast(err.message, 'error'));
  });

  body.addEventListener('click', (e) => {
    const editBtn = e.target.closest('[data-edit]');
    if (editBtn) { openForm(cache.get(editBtn.dataset.edit)); return; }
    const delBtn = e.target.closest('[data-del]');
    if (delBtn) {
      const category = cache.get(delBtn.dataset.del);
      ui.confirm({
        title: '删除分类',
        message: '确定删除“' + (category ? category.name : '') + '”吗？若分类下仍有产品将无法删除。',
        okText: '确认删除'
      }).then((ok) => {
        if (!ok) return;
        api.del('/api/admin/categories/' + delBtn.dataset.del).then(() => {
          ui.toast('分类已删除');
          load();
        }).catch((err) => ui.toast(err.message, 'error'));
      });
    }
  });

  document.getElementById('wangCategoryAdd').addEventListener('click', () => openForm(null));
  kwEl.addEventListener('input', ui.debounce(() => { state.kw = kwEl.value.trim(); state.page = 1; load(); }, 350));

  load();
})();
