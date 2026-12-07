/**
 * 中国农业银行主题网站 - 个人中心脚本
 * 姓名：王一鸣    学号：24002060518    时间：2026-12-02
 * 功能：登录拦截、账户概览、收藏列表、咨询记录、资料与密码修改
 */
'use strict';

(function () {
  const ui = window.wangUi;
  const api = window.wangApi;

  if (!window.wangStore.token) {
    ui.toast('请先登录后访问个人中心', 'error');
    setTimeout(() => {
      window.location.href = 'login.html?redirect=' + encodeURIComponent('profile.html');
    }, 600);
    return;
  }

  const avatarEl = document.getElementById('wangProfileAvatar');
  const nameEl = document.getElementById('wangProfileName');
  const levelEl = document.getElementById('wangProfileLevel');
  const infoEl = document.getElementById('wangProfileInfo');
  const assetsEl = document.getElementById('wangProfileAssets');
  const favWrap = document.getElementById('wangProfileFavs');
  const msgWrap = document.getElementById('wangProfileMessages');
  const form = document.getElementById('wangProfileForm');
  const passForm = document.getElementById('wangPasswordForm');

  function maskPhone(phone) {
    return String(phone || '').replace(/^(\d{3})\d{4}(\d{4})$/, '$1****$2');
  }

  function fillUser(user) {
    nameEl.textContent = user.real_name || user.username;
    avatarEl.textContent = ui.initial(user.real_name || user.username);
    levelEl.textContent = user.role === 'admin' ? '管理员账号' : '金穗成长客户';
    document.getElementById('wangProfileRealName').value = user.real_name || '';
    document.getElementById('wangProfilePhone').value = user.phone || '';
    document.getElementById('wangProfileEmail').value = user.email || '';
    infoEl.innerHTML = `
      <div><span>登录账号</span><strong>${ui.escape(user.username)}</strong></div>
      <div><span>账号角色</span><strong>${user.role === 'admin' ? '管理员' : '个人客户'}</strong></div>
      <div><span>手机号码</span><strong>${ui.escape(maskPhone(user.phone))}</strong></div>
      <div><span>绑定邮箱</span><strong>${ui.escape(user.email || '未绑定')}</strong></div>
      <div><span>注册时间</span><strong>${ui.escape((user.created_at || '').slice(0, 10))}</strong></div>
      <div><span>收藏 / 咨询</span><strong>${user.favoriteCount || 0} 款 / ${user.messageCount || 0} 条</strong></div>`;
  }

  api.get('/api/user/me').then((user) => {
    window.wangStore.user = user;
    ui.refreshHeader();
    fillUser(user);
  }).catch((err) => {
    ui.toast(err.message, 'error');
  });

  api.get('/api/user/overview').then((data) => {
    assetsEl.innerHTML = `
      <div class="wang-asset"><span>存款余额（元）</span><strong>${ui.formatMoney(data.deposit)}<small>元</small></strong></div>
      <div class="wang-asset"><span>理财持仓（元）</span><strong>${ui.formatMoney(data.wealth)}<small>元</small></strong></div>
      <div class="wang-asset"><span>累计收益（元）</span><strong>${ui.formatMoney(data.profit)}<small>元</small></strong></div>`;
  }).catch(() => {});

  /* ------------------------------ 最近风险测评 ------------------------------ */
  const riskRow = document.getElementById('wangProfileRisk');
  if (riskRow) {
    api.get('/api/risk/latest').then((data) => {
      if (data) {
        riskRow.innerHTML = `<div><span>最近风险测评</span><strong>${ui.escape(data.risk_label)} · ${ui.escape((data.created_at || '').slice(0, 10))}</strong></div>`;
      } else {
        riskRow.innerHTML = '<div><span>风险测评</span><strong>尚未测评 · <a href="risk.html" style="color:var(--wang-green-700)">去测评</a></strong></div>';
      }
    }).catch(() => {});
  }

  /* ------------------------------ 收藏 ------------------------------ */
  api.get('/api/user/favorites').then((list) => {
    if (!list || !list.length) {
      favWrap.innerHTML = '<div class="wang-empty" style="grid-column:1/-1"><i class="wang-icon icon-star"></i><p>还没有收藏产品，去产品中心看看吧</p><p style="margin-top:12px"><a class="wang-btn wang-btn--ghost wang-btn--sm" href="list.html">浏览产品</a></p></div>';
      return;
    }
    favWrap.innerHTML = list.map((p) => `
      <div class="wang-fav">
        <a href="detail.html?id=${p.id}"><img src="${ui.escape(p.image)}" alt="${ui.escape(p.name)}"></a>
        <div style="min-width:0">
          <a href="detail.html?id=${p.id}"><h4>${ui.escape(p.name)}</h4></a>
          <p>${ui.escape(p.category_name)} · ${ui.escape(p.risk_label)}</p>
          <strong>${ui.escape(p.benchmark || '--')}</strong>
        </div>
        <button type="button" class="wang-fav__del" data-del="${p.id}" aria-label="取消收藏">取消</button>
      </div>`).join('');
  }).catch(() => {});

  favWrap.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-del]');
    if (!btn) return;
    ui.confirm({ title: '取消收藏', message: '确定要取消收藏该产品吗？', okText: '取消收藏', cancelText: '再想想' }).then((ok) => {
      if (!ok) return;
      api.del('/api/user/favorites/' + btn.dataset.del).then(() => {
        ui.toast('已取消收藏');
        setTimeout(() => window.location.reload(), 500);
      }).catch((err) => ui.toast(err.message, 'error'));
    });
  });

  /* ------------------------------ 咨询记录 ------------------------------ */
  api.get('/api/user/messages').then((list) => {
    if (!list || !list.length) {
      msgWrap.innerHTML = '<div class="wang-empty" style="border:0"><i class="wang-icon icon-message"></i><p>暂无咨询记录，去问问智能客服吧</p><p style="margin-top:12px"><a class="wang-btn wang-btn--ghost wang-btn--sm" href="ai.html">进入智能客服</a></p></div>';
      return;
    }
    msgWrap.innerHTML = list.map((m) => `
      <div style="padding:16px 0;border-bottom:1px dashed var(--wang-line)">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:14px;margin-bottom:8px">
          <strong style="font-size:13.5px">${ui.escape(m.question)}</strong>
          <span class="wang-chip">${ui.escape(m.intent)}</span>
        </div>
        <p style="font-size:12.5px;line-height:1.9;color:var(--wang-muted);white-space:pre-wrap">${ui.escape(m.answer)}</p>
        <p style="font-size:11px;color:var(--wang-muted-light);margin-top:8px">${ui.escape(m.created_at)} · ${m.source === 'llm' ? '大模型回答' : '本地知识库'}</p>
      </div>`).join('');
  }).catch(() => {});

  /* ------------------------------ 资料保存 ------------------------------ */
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const realName = document.getElementById('wangProfileRealName').value.trim();
    const phone = document.getElementById('wangProfilePhone').value.trim();
    const email = document.getElementById('wangProfileEmail').value.trim();
    let valid = true;
    form.querySelectorAll('.wang-field').forEach((f) => f.classList.remove('is-error'));
    if (!realName) { form.querySelector('[data-field="real_name"]').classList.add('is-error'); valid = false; }
    if (!/^1[3-9]\d{9}$/.test(phone)) { form.querySelector('[data-field="phone"]').classList.add('is-error'); valid = false; }
    if (email && !/^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(email)) { form.querySelector('[data-field="email"]').classList.add('is-error'); valid = false; }
    if (!valid) return;

    api.put('/api/user/profile', { real_name: realName, phone, email }).then((user) => {
      window.wangStore.user = user;
      ui.refreshHeader();
      fillUser(user);
      ui.toast('资料已更新');
    }).catch((err) => ui.toast(err.message, 'error'));
  });

  /* ------------------------------ 修改密码 ------------------------------ */
  passForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const oldPassword = document.getElementById('wangOldPass').value;
    const newPassword = document.getElementById('wangNewPass').value;
    passForm.querySelectorAll('.wang-field').forEach((f) => f.classList.remove('is-error'));
    if (!oldPassword) { passForm.querySelector('[data-field="oldPassword"]').classList.add('is-error'); return; }
    if (!/^(?=.*[A-Za-z])(?=.*\d)\S{8,20}$/.test(newPassword)) {
      passForm.querySelector('[data-field="newPassword"]').classList.add('is-error');
      return;
    }
    api.put('/api/user/password', { oldPassword, newPassword }).then(() => {
      ui.toast('密码修改成功，请重新登录');
      window.wangStore.clear();
      setTimeout(() => { window.location.href = 'login.html'; }, 900);
    }).catch((err) => ui.toast(err.message, 'error'));
  });

  /* ------------------------------ 菜单与退出 ------------------------------ */
  document.querySelectorAll('.wang-account__menu a[data-panel]').forEach((link) => {
    link.addEventListener('click', () => {
      document.querySelectorAll('.wang-account__menu a[data-panel]').forEach((a) => a.classList.toggle('is-active', a === link));
    });
  });

  document.getElementById('wangProfileLogout').addEventListener('click', (e) => {
    e.preventDefault();
    ui.confirm({ title: '退出登录', message: '确定要退出当前账号吗？', okText: '退出' }).then((ok) => {
      if (ok) ui.logout('index.html');
    });
  });
})();
