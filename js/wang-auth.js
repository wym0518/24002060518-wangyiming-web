/**
 * 中国农业银行主题网站 - 登录 / 注册脚本
 * 姓名：王一鸣    学号：24002060518    时间：2026-12-01
 * 功能：表单正则校验、图形验证码、密码强度提示、登录态保存、注册后自动登录
 */
'use strict';

(function () {
  const ui = window.wangUi;
  const api = window.wangApi;
  const loginForm = document.getElementById('wangLoginForm');
  const registerForm = document.getElementById('wangRegisterForm');

  const captchaState = {};

  function loadCaptcha(imgId, key) {
    const box = document.getElementById(imgId);
    if (!box) return;
    box.textContent = '加载中';
    api.captcha().then((data) => {
      captchaState[key] = data.id;
      box.innerHTML = data.svg;
    }).catch(() => {
      box.textContent = '点击重试';
    });
  }

  function setError(fieldName, message) {
    const field = document.querySelector('[data-field="' + fieldName + '"]');
    if (!field) return;
    field.classList.add('is-error');
    if (message) field.querySelector('.wang-field__error').textContent = message;
  }

  function clearError(field) {
    field.classList.remove('is-error');
  }

  // 密码显示 / 隐藏
  document.querySelectorAll('[data-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const input = document.getElementById(btn.dataset.toggle);
      if (!input) return;
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.querySelector('i').className = 'wang-icon ' + (show ? 'icon-eye' : 'icon-shield');
    });
  });

  /* ------------------------------ 登录 ------------------------------ */
  if (loginForm) {
    const userEl = document.getElementById('wangLoginUser');
    const passEl = document.getElementById('wangLoginPass');
    const captchaEl = document.getElementById('wangLoginCaptcha');
    const captchaImg = document.getElementById('wangLoginCaptchaImg');
    const submit = document.getElementById('wangLoginSubmit');

    loadCaptcha('wangLoginCaptchaImg', 'login');
    captchaImg.addEventListener('click', () => loadCaptcha('wangLoginCaptchaImg', 'login'));

    [userEl, passEl, captchaEl].forEach((el) => {
      el.addEventListener('input', () => clearError(el.closest('.wang-field')));
    });

    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      let valid = true;
      if (!/^[A-Za-z][A-Za-z0-9_]{3,19}$/.test(userEl.value.trim())) {
        setError('username', '用户名需以字母开头，4-20 位字母、数字或下划线');
        valid = false;
      }
      if (!/^(?=.*[A-Za-z])(?=.*\d)\S{8,20}$/.test(passEl.value)) {
        setError('password', '密码需为 8-20 位，且同时包含字母与数字');
        valid = false;
      }
      if (!/^\d{1,3}$/.test(captchaEl.value.trim())) {
        setError('captcha', '请输入计算结果');
        valid = false;
      }
      if (!valid) return;

      submit.disabled = true;
      submit.textContent = '登录中…';
      api.post('/api/user/login', {
        username: userEl.value.trim(),
        password: passEl.value,
        captchaId: captchaState.login,
        captcha: captchaEl.value.trim()
      }).then((data) => {
        window.wangStore.token = data.token;
        window.wangStore.user = data.user;
        ui.toast('登录成功，正在进入个人中心');
        const redirect = ui.query('redirect');
        setTimeout(() => {
          window.location.href = redirect || (data.user.role === 'admin' ? 'admin/index.html' : 'profile.html');
        }, 500);
      }).catch((err) => {
        ui.toast(err.message, 'error');
        setError('captcha', err.message);
        loadCaptcha('wangLoginCaptchaImg', 'login');
        captchaEl.value = '';
      }).finally(() => {
        submit.disabled = false;
        submit.textContent = '登录';
      });
    });
  }

  /* ------------------------------ 注册 ------------------------------ */
  if (registerForm) {
    const userEl = document.getElementById('wangRegUser');
    const nameEl = document.getElementById('wangRegName');
    const phoneEl = document.getElementById('wangRegPhone');
    const emailEl = document.getElementById('wangRegEmail');
    const passEl = document.getElementById('wangRegPass');
    const confirmEl = document.getElementById('wangRegConfirm');
    const captchaEl = document.getElementById('wangRegCaptcha');
    const captchaImg = document.getElementById('wangRegCaptchaImg');
    const agreeEl = document.getElementById('wangRegAgree');
    const strengthEl = document.getElementById('wangRegStrength');
    const strengthText = document.getElementById('wangRegStrengthText');
    const submit = document.getElementById('wangRegSubmit');

    loadCaptcha('wangRegCaptchaImg', 'register');
    captchaImg.addEventListener('click', () => loadCaptcha('wangRegCaptchaImg', 'register'));

    registerForm.querySelectorAll('input').forEach((el) => {
      el.addEventListener('input', () => clearError(el.closest('.wang-field')));
    });

    passEl.addEventListener('input', () => {
      const value = passEl.value;
      let level = 0;
      if (value.length >= 8) level = 1;
      if (value.length >= 8 && /[A-Za-z]/.test(value) && /\d/.test(value)) level = 2;
      if (value.length >= 10 && /[A-Za-z]/.test(value) && /\d/.test(value) && /[^A-Za-z0-9]/.test(value)) level = 3;
      strengthEl.dataset.level = String(level);
      strengthText.textContent = '密码强度：' + ['待输入', '较弱', '中等', '较强'][level];
    });

    registerForm.addEventListener('submit', (e) => {
      e.preventDefault();
      let valid = true;
      if (!/^[A-Za-z][A-Za-z0-9_]{3,19}$/.test(userEl.value.trim())) { setError('username'); valid = false; }
      if (!/^[\u4e00-\u9fa5·]{2,10}$/.test(nameEl.value.trim())) { setError('realName'); valid = false; }
      if (!/^1[3-9]\d{9}$/.test(phoneEl.value.trim())) { setError('phone'); valid = false; }
      if (emailEl.value.trim() && !/^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(emailEl.value.trim())) { setError('email'); valid = false; }
      if (!/^(?=.*[A-Za-z])(?=.*\d)\S{8,20}$/.test(passEl.value)) { setError('password'); valid = false; }
      if (confirmEl.value !== passEl.value || !confirmEl.value) { setError('confirm'); valid = false; }
      if (!/^\d{1,3}$/.test(captchaEl.value.trim())) { setError('captcha', '请输入计算结果'); valid = false; }
      if (!agreeEl.checked) {
        ui.toast('请先阅读并同意用户协议与隐私政策', 'error');
        valid = false;
      }
      if (!valid) return;

      submit.disabled = true;
      submit.textContent = '注册中…';
      api.post('/api/user/register', {
        username: userEl.value.trim(),
        realName: nameEl.value.trim(),
        phone: phoneEl.value.trim(),
        email: emailEl.value.trim(),
        password: passEl.value,
        captchaId: captchaState.register,
        captcha: captchaEl.value.trim()
      }).then((data) => {
        window.wangStore.token = data.token;
        window.wangStore.user = data.user;
        ui.toast('注册成功，已为您自动登录');
        setTimeout(() => { window.location.href = 'profile.html'; }, 600);
      }).catch((err) => {
        ui.toast(err.message, 'error');
        loadCaptcha('wangRegCaptchaImg', 'register');
        captchaEl.value = '';
      }).finally(() => {
        submit.disabled = false;
        submit.textContent = '注册并登录';
      });
    });
  }
})();
