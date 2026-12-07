/**
 * 中国农业银行主题网站 - 后台咨询记录脚本
 * 姓名：王一鸣    学号：24002060518    时间：2026-12-06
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
          <td><span class="wang-tag ${m.source === 'llm' ? 'wang-tag--admin' : ''}">${m.source === 'llm' ? '大模型' : '知识库'}</span></td>
          <td><div class="wang-table__ops">
            <button type="button" class="wang-table__op" data-view="${m.id}">查看</button>
            <button type="button" class="wang-table__op is-danger" data-del="${m.id}">删除</button>
          </div></td>
        </tr>`).join('');
      ui.pagination(document.getElementById('wangMessagePager'), data, (page) => { state.page = page; load(); });
    }).catch((err) => {
      body.innerHTML = '<tr><td colspan="6"><div class="wang-admin-empty">' + ui.escape(err.message) + '</div></td></tr>';
    });
  }

  body.addEventListener('click', (e) => {
    const viewBtn = e.target.closest('[data-view]');
    if (viewBtn) {
      const m = cache.get(viewBtn.dataset.view);
      if (!m) return;
      document.getElementById('wangMessageMeta').textContent = m.created_at + ' · ' + m.nickname + ' · ' + m.intent;
      document.getElementById('wangMessageQuestion').textContent = m.question;
      document.getElementById('wangMessageAnswer').textContent = m.answer;
      admin.openModal('wangMessageModal');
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

  load();
})();
