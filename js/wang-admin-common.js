/**
 * 中国农业银行主题网站 - 后台公共脚本
 * 姓名：王一鸣    学号：24002060518    时间：2026-12-05
 * 功能：后台鉴权拦截、顶栏用户信息、弹窗与分页工具
 */
'use strict';

(function () {
  const store = window.wangStore;
  const api = window.wangApi;
  const ui = window.wangUi;

  const pagePath = window.location.pathname.split('/').pop() || 'index.html';

  function redirectLogin() {
    window.location.href = 'login.html?redirect=' + encodeURIComponent(pagePath);
  }

  // 后台页面统一鉴权：无 token 直接跳转，非管理员清除登录态
  if (!store.token) {
    redirectLogin();
    return;
  }

  let adminUser = null;

  api.get('/api/user/me').then((user) => {
    if (!user || user.role !== 'admin') {
      store.clear();
      ui.toast('当前账号无后台管理权限', 'error');
      setTimeout(redirectLogin, 600);
      return;
    }
    adminUser = user;
    store.user = user;
    const nameEl = document.getElementById('wangAdminName');
    const avatarEl = document.getElementById('wangAdminAvatar');
    if (nameEl) nameEl.textContent = user.real_name || user.username;
    if (avatarEl) avatarEl.textContent = ui.initial(user.real_name || user.username);
  }).catch(() => {
    store.clear();
    setTimeout(redirectLogin, 500);
  });

  function bindLogout(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('click', (e) => {
      e.preventDefault();
      ui.confirm({ title: '退出后台', message: '确定要退出当前管理员账号吗？', okText: '退出' }).then((ok) => {
        if (ok) ui.logout('login.html');
      });
    });
  }
  bindLogout('wangAdminLogout');
  bindLogout('wangAdminLogoutTop');

  /* ------------------------------ 弹窗工具 ------------------------------ */
  function openModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    modal.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  function closeModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    modal.classList.remove('is-open');
    document.body.style.overflow = '';
  }

  document.querySelectorAll('.wang-admin-modal').forEach((modal) => {
    modal.querySelectorAll('[data-close]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(modal.id));
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.wang-admin-modal.is-open').forEach((m) => closeModal(m.id));
    }
  });

  window.wangAdmin = {
    openModal,
    closeModal,
    toast: ui.toast,
    escape: ui.escape,
    confirm: ui.confirm,
    pagination: ui.pagination,
    getUser() { return adminUser; }
  };
})();
