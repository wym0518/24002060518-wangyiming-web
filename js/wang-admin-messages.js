/**
 * 中国农业银行主题网站 - 后台咨询记录脚本
 * 姓名：王一鸣    学号：24002060518    时间：2026-12-06
 * 功能：咨询记录列表、搜索、分页、新增、编辑、删除
 */
'use strict';

(function () {
  const admin = window.wangAdmin;
  const api = window.wangApi;
  const ui = window.wangUi;
  const body = document.getElementById('wangMessageBody');
  if (!body) return;

  const state = { page: 1, size: 8, kw: '' };
  const cache = new Map();
  const kwEl = document.getElementById('wangMessageKw');
  const form = document.getElementById('wangMessageForm');
  const fields = {
    nickname: document.getElementById('mNickname'),
    intent: document.getElementById('mIntent'),
    question: document.getElementById('mQuestion'),
    answer: document.getElementById('mAnswer')
  };

  function sourceLabel(source) {
    if (source === 'llm') return '大模型';
    if (source === 'manual') return '人工补录';
    return '知识库';
  }

  function load() {
    const params = { page: state.page, size: state.size };
    if (state.kw) params.kw = state.kw;
    api.get('/api/admin/messages?' + new URLSearchParams(params)).then((data) => {
      cache.clear();
      data.list.forEach((m) => cache.set(String(m.id), m));
      document.getElementById('wangMessageTotal').textContent = data.total;
      if (!data.list.length) {
        body.innerHTML = '<tr><td colspan="6"><div class="wang-admin-empty"><i class="wang-icon icon-message"></i>暂无咨询记录</div></td></tr>';
        return;
      }
      body.innerHTML = data.list.map((m) => `
        <tr>
          <td style="color:var(--wang-muted-light);font-size:11.5px">${ui.escape(m.created_at)}</td>
          <td>${ui.escape(m.nickname || '访客')}</td>
          <td style="max-width:420px"><div class="wang-table__name" style="font-weight:400">${ui.escape(m.question)}</div></td>
          <td><span class="wang-tag">${ui.escape(m.intent)}</span></td>
          <td><span class="wang-tag ${m.source === 'llm' ? 'wang-tag--admin' : ''}">${sourceLabel(m.source)}</span></td>
          <td><div class="wang-table__ops">
            <button type="button" class="wang-table__op" data-edit="${m.id}">编辑</button>
            <button type="button" class="wang-table__op is-danger" data-del="${m.id}">删除</button>
          </div></td>
        </tr>`).join('');
      ui.pagination(document.getElementById('wangMessagePager'), data, (page) => { state.page = page; load(); });
    }).catch((err) => {
      body.innerHTML = '<tr><td colspan="6"><div class="wang-admin-empty">' + ui.escape(err.message) + '</div></td></tr>';
    });
  }

  function openForm(message) {
    form.reset();
    form.querySelectorAll('.wang-field').forEach((f) => f.classList.remove('is-error'));
    if (message) {
      document.getElementById('wangMessageModalTitle').textContent = '编辑咨询记录';
      document.getElementById('wangMessageMeta').textContent = message.created_at + ' · ' + (message.nickname || '访客');
      form.dataset.id = String(message.id);
      fields.nickname.value = message.nickname || '';
      fields.intent.value = message.intent || '';
      fields.question.value = message.question || '';
      fields.answer.value = message.answer || '';
    } else {
      document.getElementById('wangMessageModalTitle').textContent = '新增咨询记录';
      document.getElementById('wangMessageMeta').textContent = '用于补录线下咨询或人工客服记录';
      delete form.dataset.id;
      fields.nickname.value = '管理员补录';
      fields.intent.value = '综合咨询';
    }
    admin.openModal('wangMessageModal');
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const payload = {
      nickname: fields.nickname.value.trim(),
      intent: fields.intent.value.trim(),
      question: fields.question.value.trim(),
      answer: fields.answer.value.trim()
    };
    if (!payload.question || !payload.answer) {
      ui.toast('问题与回答不能为空', 'error');
      return;
    }
    const isEdit = !!form.dataset.id;
    const request = isEdit
      ? api.put('/api/admin/messages/' + form.dataset.id, payload)
      : api.post('/api/admin/messages', payload);
    request.then(() => {
      ui.toast(isEdit ? '记录已保存' : '记录已新增');
      admin.closeModal('wangMessageModal');
      load();
    }).catch((err) => ui.toast(err.message, 'error'));
  });

  body.addEventListener('click', (e) => {
    const editBtn = e.target.closest('[data-edit]');
    if (editBtn) {
      openForm(cache.get(editBtn.dataset.edit));
      return;
    }
    const delBtn = e.target.closest('[data-del]');
    if (delBtn) {
      ui.confirm({
        title: '删除咨询记录',
        message: '确定删除这条咨询记录吗？删除后不可恢复。',
        okText: '确认删除'
      }).then((ok) => {
        if (!ok) return;
        api.del('/api/admin/messages/' + delBtn.dataset.del).then(() => {
          ui.toast('记录已删除');
          load();
        }).catch((err) => ui.toast(err.message, 'error'));
      });
    }
  });

  kwEl.addEventListener('input', ui.debounce(() => { state.kw = kwEl.value.trim(); state.page = 1; load(); }, 350));
  document.getElementById('wangMessageAdd').addEventListener('click', () => openForm(null));

  load();
})();
