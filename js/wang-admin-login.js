/**
 * 中国农业银行主题网站 - 后台登录脚本
 * 姓名：王一鸣    学号：24002060518    时间：2026-12-05
 * 功能：管理员登录、角色校验、图形验证码
 */
'use strict';

(function () {
  const ui = window.wangUi;
  const api = window.wangApi;
  const form = document.getElementById('wangAdminLoginForm');
  if (!form) return;

  const userEl = document.getElementById('wangAdminUser');
  const passEl = document.getElementById('wangAdminPass');
  const captchaEl = document.getElementById('wangAdminCaptcha');
  const captchaImg = document.getElementById('wangAdminCaptchaImg');
  const submit = document.getElementById('wangAdminSubmit');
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

  form.querySelectorAll('input').forEach((input) => {
    input.addEventListener('input', () => input.closest('.wang-field').classList.remove('is-error'));
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    let valid = true;
    const fields = form.querySelectorAll('.wang-field');
    fields.forEach((f) => f.classList.remove('is-error'));
    if (!userEl.value.trim()) { form.querySelector('[data-field="username"]').classList.add('is-error'); valid = false; }
    if (!passEl.value) { form.querySelector('[data-field="password"]').classList.add('is-error'); valid = false; }
    if (!/^\d{1,3}$/.test(captchaEl.value.trim())) { form.querySelector('[data-field="captcha"]').classList.add('is-error'); valid = false; }
    if (!valid) return;

    submit.disabled = true;
    submit.textContent = '登录中…';
    api.post('/api/user/login', {
      username: userEl.value.trim(),
      password: passEl.value,
      captchaId,
      captcha: captchaEl.value.trim()
    }).then((data) => {
      if (data.user.role !== 'admin') {
        window.wangStore.clear();
        ui.toast('该账号不是管理员，无法进入后台', 'error');
        loadCaptcha();
        captchaEl.value = '';
        return;
      }
      window.wangStore.token = data.token;
      window.wangStore.user = data.user;
      ui.toast('登录成功，正在进入后台');
      const redirect = ui.query('redirect');
      setTimeout(() => { window.location.href = redirect || 'index.html'; }, 500);
    }).catch((err) => {
      ui.toast(err.message, 'error');
      loadCaptcha();
      captchaEl.value = '';
    }).finally(() => {
      submit.disabled = false;
      submit.textContent = '进入后台';
    });
  });
})();
