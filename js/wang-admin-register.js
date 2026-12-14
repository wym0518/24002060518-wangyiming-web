/**
 * 中国农业银行主题网站 - 后台管理员注册脚本
 * 姓名：王一鸣    学号：24002060518    时间：2026-12-14
 * 功能：邀请码校验、字段校验、图形验证码、注册成功后自动登录
 */
'use strict';

(function () {
  const ui = window.wangUi;
  const api = window.wangApi;
  const store = window.wangStore;
  const form = document.getElementById('wangAdminRegisterForm');
  if (!form) return;

  const inviteEl = document.getElementById('wangRegInvite');
  const userEl = document.getElementById('wangRegUser');
  const nameEl = document.getElementById('wangRegName');
  const phoneEl = document.getElementById('wangRegPhone');
  const passEl = document.getElementById('wangRegPass');
  const confirmEl = document.getElementById('wangRegConfirm');
  const captchaEl = document.getElementById('wangRegCaptcha');
  const captchaImg = document.getElementById('wangRegCaptchaImg');
  const submitBtn = document.getElementById('wangAdminRegisterSubmit');
  let captchaId = '';

  function loadCaptcha() {
    captchaImg.textContent = '加载中';
    api.captcha().then((data) => {
      captchaId = data.id;
      captchaImg.innerHTML = data.svg;
    }).catch(() => { captchaImg.textContent = '点击重试'; });
  }
  loadCaptcha();
  captchaImg.addEventListener('click', loadCaptcha);

  document.querySelectorAll('[data-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const input = document.getElementById(btn.dataset.toggle);
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.querySelector('i').className = 'wang-icon ' + (show ? 'icon-eye' : 'icon-shield');
    });
  });

  function setError(field, on) {
    const wrap = form.querySelector(`[data-field="${field}"]`);
    if (wrap) wrap.classList.toggle('is-error', on);
  }

  form.querySelectorAll('input').forEach((input) => {
    input.addEventListener('input', () => {
      const field = input.closest('.wang-field');
      if (field) field.classList.remove('is-error');
    });
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    form.querySelectorAll('.wang-field').forEach((f) => f.classList.remove('is-error'));

    const inviteCode = inviteEl.value.trim();
    const username = userEl.value.trim();
    const realName = nameEl.value.trim();
    const phone = phoneEl.value.trim();
    const password = passEl.value;
    const confirm = confirmEl.value;
    const captcha = captchaEl.value.trim();

    let valid = true;
    if (!inviteCode) { setError('inviteCode', true); valid = false; }
    if (!/^[A-Za-z][A-Za-z0-9_]{3,19}$/.test(username)) { setError('username', true); valid = false; }
    if (!realName) { setError('realName', true); valid = false; }
    if (!/^1[3-9]\d{9}$/.test(phone)) { setError('phone', true); valid = false; }
    if (!/^(?=.*[A-Za-z])(?=.*\d)\S{8,20}$/.test(password)) { setError('password', true); valid = false; }
    if (password !== confirm || !confirm) { setError('confirm', true); valid = false; }
    if (!/^\d{1,3}$/.test(captcha)) { setError('captcha', true); valid = false; }
    if (!valid) {
      ui.toast('请检查标红的字段', 'error');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = '创建中…';
    api.post('/api/admin/register', {
      inviteCode, username, password, realName, phone, captchaId, captcha
    }).then((data) => {
      store.token = data.token;
      store.user = data.user;
      ui.toast('管理员注册成功，正在进入后台');
      setTimeout(() => { window.location.href = 'index.html'; }, 600);
    }).catch((err) => {
      ui.toast(err.message, 'error');
      if (err.message && err.message.indexOf('邀请码') >= 0) setError('inviteCode', true);
      loadCaptcha();
      captchaEl.value = '';
    }).finally(() => {
      submitBtn.disabled = false;
      submitBtn.textContent = '创建管理员账号';
    });
  });
})();
