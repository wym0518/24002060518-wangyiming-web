/**
 * 中国农业银行主题网站 - 智能客服脚本
 * 姓名：王一鸣    学号：24002060518    时间：2026-12-03
 * 功能：多轮对话、LLM 接口调用、打字等待动画、快捷提问、会话本地记忆
 */
'use strict';

(function () {
  const ui = window.wangUi;
  const api = window.wangApi;
  const HISTORY_KEY = 'wang_ai_history';

  const body = document.getElementById('wangChatBody');
  const form = document.getElementById('wangChatForm');
  const input = document.getElementById('wangChatInput');
  const sendBtn = document.getElementById('wangChatSend');
  const modeEl = document.getElementById('wangChatMode');
  const quick = document.getElementById('wangChatQuick');

  if (!body || !form) return;

  let history = [];
  let pending = false;

  function timeLabel(date) {
    const d = date || new Date();
    const p = (n) => String(n).padStart(2, '0');
    return `${p(d.getHours())}:${p(d.getMinutes())}`;
  }

  function scrollBottom() {
    body.scrollTop = body.scrollHeight;
  }

  function appendMessage(role, content, source, time) {
    const isUser = role === 'user';
    const el = document.createElement('div');
    el.className = 'wang-msg ' + (isUser ? 'wang-msg--user' : 'wang-msg--bot');
    el.innerHTML = `
      <div class="wang-msg__avatar">${isUser ? '我' : '<i class="wang-icon icon-message"></i>'}</div>
      <div>
        <div class="wang-msg__bubble">${ui.escape(content)}</div>
        <div class="wang-msg__meta"><span>${time || timeLabel()}</span>${isUser ? '' : `<span class="wang-msg__tag">${source === 'llm' ? '大模型' : '知识库'}</span>`}</div>
      </div>`;
    body.appendChild(el);
    scrollBottom();
    return el;
  }

  function showTyping() {
    const el = document.createElement('div');
    el.className = 'wang-msg wang-msg--bot';
    el.id = 'wangTyping';
    el.innerHTML = `
      <div class="wang-msg__avatar"><i class="wang-icon icon-message"></i></div>
      <div><div class="wang-msg__bubble"><span class="wang-typing"><i></i><i></i><i></i></span></div></div>`;
    body.appendChild(el);
    scrollBottom();
    return el;
  }

  function saveHistory() {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(-20)));
  }

  function restoreHistory() {
    try {
      const saved = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
      if (!saved.length) return;
      saved.forEach((item) => appendMessage(item.role, item.content, item.source, item.time));
      history = saved;
    } catch (e) {
      /* 忽略损坏的本地记录 */
    }
  }

  function send(question) {
    const text = String(question || '').trim();
    if (!text || pending) return;
    if (text.length > 500) {
      ui.toast('单次提问请控制在 500 字以内', 'error');
      return;
    }

    pending = true;
    sendBtn.disabled = true;

    history.push({ role: 'user', content: text, time: timeLabel() });
    appendMessage('user', text);
    input.value = '';
    input.style.height = '46px';
    saveHistory();

    const typing = showTyping();

    api.post('/api/ai/chat', {
      question: text,
      history: history.filter((item) => item.role && item.content).slice(-6).map((item) => ({ role: item.role, content: item.content }))
    }).then((data) => {
      typing.remove();
      modeEl.textContent = data.mode || (data.source === 'llm' ? '大模型在线' : '本地知识库');
      history.push({ role: 'assistant', content: data.answer, source: data.source, time: timeLabel() });
      appendMessage('assistant', data.answer, data.source);
      saveHistory();
    }).catch((err) => {
      typing.remove();
      appendMessage('assistant', '抱歉，本次服务暂时不可用：' + err.message + '。您也可以拨打 95599 咨询人工客服。', 'local');
    }).finally(() => {
      pending = false;
      sendBtn.disabled = false;
      input.focus();
    });
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    send(input.value);
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send(input.value);
    }
  });

  input.addEventListener('input', () => {
    input.style.height = '46px';
    input.style.height = Math.min(110, input.scrollHeight) + 'px';
  });

  quick.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-question]');
    if (btn) send(btn.dataset.question);
  });

  document.querySelectorAll('.wang-ai__examples [data-question]').forEach((btn) => {
    btn.addEventListener('click', () => send(btn.dataset.question));
  });

  api.get('/api/stats/public').then((data) => {
    if (data && data.llmMode === 'remote') {
      modeEl.textContent = '大模型在线';
      modeEl.title = data.llmModel || 'OpenAI 兼容大模型';
    } else {
      modeEl.textContent = '本地知识库';
    }
  }).catch(() => {});

  restoreHistory();
  input.focus();
})();
