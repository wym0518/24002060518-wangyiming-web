/**
 * 中国农业银行主题网站 - 后台用户管理脚本
 * 姓名：王一鸣    学号：24002060518    时间：2026-12-06
 */
'use strict';

(function () {
  const admin = window.wangAdmin;
  const api = window.wangApi;
  const ui = window.wangUi;
  const body = document.getElementById('wangUserBody');
  if (!body) return;

  const state = { page: 1, size: 8, kw: '' };
  const cache = new Map();
  const modal = document.getElementById('wangUserModal');
  const form = document.getElementById('wangUserForm');
  const kwEl = document.getElementById('wangUserKw');

  const fields = {
    username: document.getElementById('uUsername'),
    password: document.getElementById('uPassword'),
    real_name: document.getElementById('uRealName'),
    phone: document.getElementById('uPhone'),
    email: document.getElementById('uEmail'),
    role: document.getElementById('uRole'),
    status: document.getElementById('uStatus')
  };

  function load() {
    const params = { page: state.page, size: state.size };
    if (state.kw) params.kw = state.kw;
    api.get('/api/admin/users?' + new URLSearchParams(params)).then((data) => {
      cache.clear();
      data.list.forEach((u) => cache.set(String(u.id), u));
      document.getElementById('wangUserTotal').textContent = data.total;
      if (!data.list.length) {
        body.innerHTML = '<tr><td colspan="9"><div class="wang-admin-empty"><i class="wang-icon icon-user"></i>没有符合条件的用户</div></td></tr>';
        return;
      }
      const me = window.wangStore.user || {};
      body.innerHTML = data.list.map((u) => `
        <tr>
          <td>${u.id}</td>
          <td><div class="wang-table__name">${ui.escape(u.username)}</div></td>
          <td>${ui.escape(u.real_name || '—')}</td>
          <td>${ui.escape(u.phone || '—')}</td>
          <td style="color:var(--wang-muted)">${ui.escape(u.email || '—')}</td>
          <td><span class="wang-tag ${u.role === 'admin' ? 'wang-tag--admin' : ''}">${u.role === 'admin' ? '管理员' : '普通用户'}</span></td>
          <td><span class="wang-tag ${u.status ? '' : 'wang-tag--danger'}">${u.status ? '正常' : '已禁用'}</span></td>
          <td style="color:var(--wang-muted-light);font-size:11.5px">${ui.escape((u.created_at || '').slice(0, 10))}</td>
          <td><div class="wang-table__ops">
            <button type="button" class="wang-table__op" data-edit="${u.id}">编辑</button>
            ${u.role === 'admin' ? '' : `<button type="button" class="wang-table__op is-danger" data-del="${u.id}">删除</button>`}
          </div></td>
        </tr>`).join('');
      ui.pagination(document.getElementById('wangUserPager'), data, (page) => { state.page = page; load(); });
    }).catch((err) => {
      body.innerHTML = '<tr><td colspan="9"><div class="wang-admin-empty">' + ui.escape(err.message) + '</div></td></tr>';
    });
  }

  function openForm(user) {
    form.reset();
    form.querySelectorAll('.wang-field').forEach((f) => f.classList.remove('is-error'));
    document.getElementById('uUsernameField').style.display = '';
    document.getElementById('uPasswordField').style.display = '';
    if (user) {
      document.getElementById('wangUserModalTitle').textContent = '编辑用户 · ' + user.username;
      document.getElementById('uUsernameField').style.display = 'none';
      document.getElementById('uPasswordField').style.display = 'none';
      form.dataset.id = String(user.id);
      fields.real_name.value = user.real_name || '';
      fields.phone.value = user.phone || '';
      fields.email.value = user.email || '';
      fields.role.value = user.role;
      fields.status.value = String(user.status);
    } else {
      document.getElementById('wangUserModalTitle').textContent = '新增用户';
      delete form.dataset.id;
      fields.role.value = 'user';
      fields.status.value = '1';
    }
    admin.openModal('wangUserModal');
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const isEdit = !!form.dataset.id;
    const payload = {
      real_name: fields.real_name.value.trim(),
      phone: fields.phone.value.trim(),
      email: fields.email.value.trim(),
      role: fields.role.value,
      status: Number(fields.status.value)
    };
    if (!isEdit) {
      payload.username = fields.username.value.trim();
      payload.password = fields.password.value;
      if (!/^[A-Za-z][A-Za-z0-9_]{3,19}$/.test(payload.username)) { ui.toast('用户名需以字母开头，4-20 位字母、数字或下划线', 'error'); return; }
      if (!/^(?=.*[A-Za-z])(?=.*\d)\S{8,20}$/.test(payload.password)) { ui.toast('初始密码需为 8-20 位，且同时包含字母与数字', 'error'); return; }
    }
    if (!payload.real_name) { ui.toast('姓名不能为空', 'error'); return; }
    if (!/^1[3-9]\d{9}$/.test(payload.phone)) { ui.toast('手机号格式不正确', 'error'); return; }
    if (payload.email && !/^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(payload.email)) { ui.toast('邮箱格式不正确', 'error'); return; }

    const request = isEdit
      ? api.put('/api/admin/users/' + form.dataset.id, payload)
      : api.post('/api/admin/users', payload);
    request.then(() => {
      ui.toast(isEdit ? '用户信息已保存' : '用户已新增');
      admin.closeModal('wangUserModal');
      load();
    }).catch((err) => ui.toast(err.message, 'error'));
  });

  body.addEventListener('click', (e) => {
    const editBtn = e.target.closest('[data-edit]');
    if (editBtn) { openForm(cache.get(editBtn.dataset.edit)); return; }
    const delBtn = e.target.closest('[data-del]');
    if (delBtn) {
      const user = cache.get(delBtn.dataset.del);
      ui.confirm({
        title: '删除用户',
        message: '确定删除用户“' + (user ? user.username : '') + '”吗？该用户的收藏与咨询记录将一并删除。',
        okText: '确认删除'
      }).then((ok) => {
        if (!ok) return;
        api.del('/api/admin/users/' + delBtn.dataset.del).then(() => {
          ui.toast('用户已删除');
          load();
        }).catch((err) => ui.toast(err.message, 'error'));
      });
    }
  });

  kwEl.addEventListener('input', ui.debounce(() => { state.kw = kwEl.value.trim(); state.page = 1; load(); }, 350));
  document.getElementById('wangUserAdd').addEventListener('click', () => openForm(null));

  load();
})();
