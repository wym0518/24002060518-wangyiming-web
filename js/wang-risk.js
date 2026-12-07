/**
 * 中国农业银行主题网站 - 风险测评与智能产品匹配脚本
 * 姓名：王一鸣    学号：24002060518    时间：2026-12-08
 * 功能：6 题测评、进度反馈、接口提交、Canvas 仪表盘与能力雷达、匹配度推荐、历次对比、结果本地记忆
 */
'use strict';

(function () {
  const ui = window.wangUi;
  const api = window.wangApi;
  const QUESTIONS = [
    {
      title: '您的投资经验有多久？',
      hint: '包括存款、理财、基金等各类投资经历',
      options: ['几乎没有投资经验', '1 年以内', '1 - 3 年', '3 年以上']
    },
    {
      title: '如果投资出现短期亏损，您最多能接受？',
      hint: '请结合真实心理承受能力选择',
      options: ['不能接受本金亏损', '5% 以内', '10% 左右', '20% 以上']
    },
    {
      title: '这笔资金预计多久不用？',
      hint: '期限越短，越需要关注流动性',
      options: ['随时可能使用', '3 个月以内', '半年到 1 年', '1 年以上']
    },
    {
      title: '可用于投资的资金占家庭金融资产的比例？',
      hint: '仅统计闲置资金，不包括应急备用金',
      options: ['10% 以下', '10% - 30%', '30% - 50%', '50% 以上']
    },
    {
      title: '您更希望获得哪种收益？',
      hint: '收益预期越高，通常需要承受更大波动',
      options: ['稳健保本，略高于活期', '跑赢存款，波动较小', '中等增值，能接受小幅波动', '较高收益，能承受较大波动']
    },
    {
      title: '您计划投入的资金大概是多少？',
      hint: '仅用于过滤起购金额，不计入风险评分',
      options: ['1 万元以下', '1 万 - 10 万元', '10 万 - 50 万元', '50 万元以上']
    }
  ];

  const form = document.getElementById('wangRiskForm');
  const questionsEl = document.getElementById('wangRiskQuestions');
  const submitBtn = document.getElementById('wangRiskSubmit');
  const progressEl = document.getElementById('wangQuizProgress');
  const barEl = document.getElementById('wangQuizBar');
  const resultEl = document.getElementById('wangRiskResult');
  if (!form || !questionsEl) return;

  const STORAGE_KEY = 'wang_risk_answers';
  let answers = QUESTIONS.map(() => 0);

  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (Array.isArray(saved) && saved.length === QUESTIONS.length && saved.every((n) => n >= 1 && n <= 4)) answers = saved;
  } catch (e) {
    answers = QUESTIONS.map(() => 0);
  }

  function renderQuestions() {
    questionsEl.innerHTML = QUESTIONS.map((q, qi) => `
      <div class="wang-quiz__item" data-question="${qi}">
        <div class="wang-quiz__title">
          <span class="wang-quiz__no">${qi + 1}</span>
          <div><h3>${ui.escape(q.title)}</h3><p>${ui.escape(q.hint)}</p></div>
        </div>
        <div class="wang-quiz__opts">
          ${q.options.map((opt, oi) => `
            <label class="wang-quiz__opt ${answers[qi] === oi + 1 ? 'is-selected' : ''}">
              <input type="radio" name="q${qi}" value="${oi + 1}" ${answers[qi] === oi + 1 ? 'checked' : ''}>
              <i></i><span>${ui.escape(opt)}</span>
            </label>`).join('')}
        </div>
      </div>`).join('');
  }

  function updateProgress() {
    const count = answers.filter((n) => n >= 1).length;
    progressEl.textContent = count + ' / ' + QUESTIONS.length;
    barEl.style.width = (count / QUESTIONS.length) * 100 + '%';
    submitBtn.disabled = count < QUESTIONS.length;
  }

  function saveAnswers() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(answers));
  }

  questionsEl.addEventListener('change', (e) => {
    const input = e.target.closest('input[type="radio"]');
    if (!input) return;
    const item = input.closest('.wang-quiz__item');
    const qi = Number(item.dataset.question);
    answers[qi] = Number(input.value);
    item.querySelectorAll('.wang-quiz__opt').forEach((label) => {
      label.classList.toggle('is-selected', label.contains(input));
    });
    updateProgress();
    saveAnswers();
  });

  function formatTerm(days) {
    if (!days) return '灵活期限';
    if (days <= 90) return '3 个月内';
    if (days <= 365) return '1 年内';
    return '1 年以上';
  }

  function drawGauge(score) {
    const canvas = document.getElementById('wangRiskGauge');
    if (!canvas) return;
    const size = 176;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cx = size / 2;
    const cy = size / 2;
    const radius = 70;
    const lineWidth = 11;
    const ratio = Math.max(0, Math.min(1, score / 20));

    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = lineWidth;
    ctx.stroke();

    const gradient = ctx.createLinearGradient(0, 0, size, size);
    gradient.addColorStop(0, '#C6A45E');
    gradient.addColorStop(1, '#E8D6AD');

    const start = -Math.PI / 2;
    const duration = 900;
    const begin = performance.now();
    const tick = (now) => {
      const progress = Math.min(1, (now - begin) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      ctx.clearRect(0, 0, size, size);
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = lineWidth;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, start, start + Math.PI * 2 * ratio * eased);
      ctx.strokeStyle = gradient;
      ctx.lineWidth = lineWidth;
      ctx.lineCap = 'round';
      ctx.stroke();
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  function renderRecs(list) {
    return list.map((p) => `
      <a class="wang-rec" href="detail.html?id=${p.id}">
        <div class="wang-rec__media">
          <img src="${ui.escape(p.image)}" alt="${ui.escape(p.name)}">
          <span class="wang-rec__match">匹配度 <b>${p.match}%</b></span>
        </div>
        <div class="wang-rec__body">
          <h4>${ui.escape(p.name)}</h4>
          <p>${ui.escape(p.category_name)} · ${ui.escape(p.risk_label)} · ${ui.escape(p.term_label)}</p>
          <div class="wang-rec__reasons">${p.reasons.map((r) => `<span>${ui.escape(r)}</span>`).join('')}</div>
          <div class="wang-rec__foot"><strong>${ui.escape(p.benchmark || '--')}</strong><span>查看详情 <i class="wang-icon icon-arrow-right"></i></span></div>
        </div>
      </a>`).join('');
  }

  function drawRadar(dims) {
    const canvas = document.getElementById('wangRiskRadar');
    if (!canvas || !dims.length) return;
    const rect = canvas.getBoundingClientRect();
    const width = rect.width || 300;
    const height = rect.height || 240;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const cx = width / 2;
    const cy = height / 2 + 4;
    const radius = Math.min(width, height) / 2 - 38;
    const count = dims.length;
    const pointsAt = (ratio) => dims.map((d, i) => {
      const angle = -Math.PI / 2 + (Math.PI * 2 * i) / count;
      const r = radius * ratio * (d.value / 100);
      return { x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r };
    });

    // 网格
    for (let level = 1; level <= 4; level++) {
      ctx.beginPath();
      dims.forEach((d, i) => {
        const angle = -Math.PI / 2 + (Math.PI * 2 * i) / count;
        const r = radius * (level / 4);
        const x = cx + Math.cos(angle) * r;
        const y = cy + Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.closePath();
      ctx.strokeStyle = 'rgba(14, 83, 64, 0.12)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // 轴线
    dims.forEach((d, i) => {
      const angle = -Math.PI / 2 + (Math.PI * 2 * i) / count;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
      ctx.strokeStyle = 'rgba(14, 83, 64, 0.14)';
      ctx.stroke();
    });

    // 数据多边形
    const pts = pointsAt(1);
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    ctx.fillStyle = 'rgba(23, 132, 95, 0.18)';
    ctx.fill();
    ctx.strokeStyle = '#17845F';
    ctx.lineWidth = 2;
    ctx.stroke();
    pts.forEach((p) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.4, 0, Math.PI * 2);
      ctx.fillStyle = '#C6A45E';
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });

    // 标签
    ctx.font = '11px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#5E6D65';
    dims.forEach((d, i) => {
      const angle = -Math.PI / 2 + (Math.PI * 2 * i) / count;
      const x = cx + Math.cos(angle) * (radius + 20);
      const y = cy + Math.sin(angle) * (radius + 20);
      ctx.textAlign = Math.abs(Math.cos(angle)) < 0.25 ? 'center' : (Math.cos(angle) > 0 ? 'left' : 'right');
      ctx.textBaseline = 'middle';
      ctx.fillText(d.name, x, y);
    });
  }

  function drawHistory(list) {
    const canvas = document.getElementById('wangRiskHistoryChart');
    if (!canvas || list.length === 0) return;
    const rect = canvas.getBoundingClientRect();
    const width = rect.width || 780;
    const height = rect.height || 170;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const pad = { left: 42, right: 24, top: 22, bottom: 30 };
    const innerW = width - pad.left - pad.right;
    const innerH = height - pad.top - pad.bottom;
    const maxScore = 20;
    const minScore = 5;
    const step = list.length > 1 ? innerW / (list.length - 1) : 0;

    ctx.strokeStyle = '#EDF1EB';
    ctx.font = '10px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#9AA69E';
    ctx.textAlign = 'right';
    [5, 10, 15, 20].forEach((value) => {
      const y = pad.top + innerH - ((value - minScore) / (maxScore - minScore)) * innerH;
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(width - pad.right, y);
      ctx.stroke();
      ctx.fillText(String(value), pad.left - 8, y + 3);
    });

    const colors = { 1: '#17845F', 2: '#C6A45E', 3: '#0E5340' };
    const points = list.map((item, i) => ({
      x: pad.left + step * i,
      y: pad.top + innerH - ((item.score - minScore) / (maxScore - minScore)) * innerH,
      item
    }));

    ctx.beginPath();
    points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.strokeStyle = '#17845F';
    ctx.lineWidth = 2;
    ctx.stroke();

    points.forEach((p, i) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = colors[p.item.risk_level] || '#17845F';
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#0E5340';
      ctx.font = '600 11px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(p.item.score), p.x, p.y - 11);

      if (list.length <= 6 || i === 0 || i === list.length - 1) {
        ctx.fillStyle = '#8A968F';
        ctx.font = '10px "Microsoft YaHei", sans-serif';
        ctx.fillText((p.item.created_at || '').slice(5, 10), p.x, height - 10);
      }
    });
  }

  function loadHistory() {
    const wrap = document.getElementById('wangRiskHistory');
    if (!wrap) return;
    if (!window.wangStore || !window.wangStore.token) {
      wrap.innerHTML = '<p class="wang-history__hint">登录后可查看历次测评对比与变化趋势。 <a href="login.html?redirect=' +
        encodeURIComponent('risk.html') + '">去登录</a></p>';
      return;
    }
    api.get('/api/risk/history').then((list) => {
      if (!list || !list.length) {
        wrap.innerHTML = '<p class="wang-history__hint">暂无历史测评记录</p>';
        return;
      }
      wrap.innerHTML = `
        <canvas class="wang-history__chart" id="wangRiskHistoryChart" aria-label="历次测评得分趋势"></canvas>
        <div class="wang-history__list">
          ${list.map((item) => `<span class="wang-history__chip"><b>${item.score}</b>${ui.escape(item.risk_label)}<em>${ui.escape((item.created_at || '').slice(0, 10))}</em></span>`).join('')}
        </div>`;
      drawHistory(list);
    }).catch((err) => {
      wrap.innerHTML = '<p class="wang-history__hint">' + ui.escape(err.message) + '</p>';
    });
  }

  function renderResult(data) {
    const alloc = data.allocation.map((a) => `
      <div class="wang-alloc">
        <div class="wang-alloc__row"><span>${ui.escape(a.name)}</span><strong>${a.value}%</strong></div>
        <div class="wang-alloc__bar"><i style="width:${a.value}%"></i></div>
      </div>`).join('');

    const topMatch = data.recommendations[0] ? data.recommendations[0].match : 0;
    const savedHtml = data.saved
      ? '<span class="wang-result__saved"><i class="wang-icon icon-check"></i>测评结果已保存到个人中心</span>'
      : '<span class="wang-result__saved">登录后可保存结果到个人中心 <a href="login.html?redirect=' + encodeURIComponent('risk.html') + '">去登录</a></span>';

    resultEl.hidden = false;
    resultEl.innerHTML = `
      <div class="wang-result__hero">
        <div class="wang-gauge">
          <canvas id="wangRiskGauge" aria-label="风险测评得分"></canvas>
          <div class="wang-gauge__center"><strong>${data.score}</strong><span>/ 20 分</span></div>
        </div>
        <div class="wang-result__intro">
          <p class="wang-section-head__eyebrow" style="color:var(--wang-gold-300)">YOUR RISK PROFILE</p>
          <h2>${ui.escape(data.risk_label)}</h2>
          <p>${ui.escape(data.risk_desc)}</p>
          <div class="wang-result__chips">
            <span>期限偏好：${ui.escape(formatTerm(data.prefer_days))}</span>
            <span>计划金额：${ui.escape(data.budget_label || '未填写')}</span>
            <span>最高匹配：${topMatch}%</span>
            <span>${ui.escape(data.tip.split('，')[0])}</span>
          </div>
        </div>
        <div class="wang-result__alloc">
          <h3>建议资产配置（演示）</h3>
          ${alloc}
        </div>
      </div>
      <div class="wang-result__body">
        <div class="wang-result__insight">
          <div class="wang-radar">
            <h4>五维能力画像</h4>
            <canvas id="wangRiskRadar" aria-label="五维能力雷达图"></canvas>
            <p>维度分值由前 5 题得分换算，满分 100</p>
          </div>
          <div class="wang-dims">
            ${(data.dimensions || []).map((d) => `
              <div class="wang-dim">
                <div class="wang-dim__top"><span>${ui.escape(d.name)}</span><strong>${d.value}</strong></div>
                <div class="wang-dim__bar"><i style="width:${d.value}%"></i></div>
              </div>`).join('')}
          </div>
        </div>
        <div class="wang-result__head">
          <div><h3>为您匹配的产品</h3><p>仅展示不高于您风险等级且起购金额在预算内的产品，按风险 42%、期限 25%、收益 20%、热度 13% 加权排序</p></div>
          <a class="wang-textlink" href="list.html">全部产品 <i class="wang-icon icon-arrow-right"></i></a>
        </div>
        <div class="wang-recgrid">${renderRecs(data.recommendations)}</div>
        <div class="wang-result__actions">
          <div>
            <button type="button" class="wang-btn wang-btn--ghost wang-btn--sm" id="wangRiskAgain">重新测评</button>
            <a class="wang-btn wang-btn--primary wang-btn--sm" href="list.html">浏览全部产品</a>
          </div>
          <div>${savedHtml}</div>
        </div>
        <div class="wang-result__history">
          <div class="wang-result__history-head"><h4>历次测评对比</h4><span>最近 8 次</span></div>
          <div id="wangRiskHistory"><p class="wang-history__hint">正在读取测评历史…</p></div>
        </div>
      </div>`;

    drawGauge(data.score);
    drawRadar(data.dimensions || []);
    loadHistory();
    document.getElementById('wangRiskAgain').addEventListener('click', reset);
    resultEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function reset() {
    answers = QUESTIONS.map(() => 0);
    localStorage.removeItem(STORAGE_KEY);
    renderQuestions();
    updateProgress();
    resultEl.hidden = true;
    resultEl.innerHTML = '';
    document.querySelector('.wang-quiz').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const count = answers.filter((n) => n >= 1).length;
    if (count < QUESTIONS.length) {
      ui.toast('请先完成全部 6 道测评题', 'error');
      return;
    }
    submitBtn.disabled = true;
    submitBtn.textContent = '匹配计算中…';
    resultEl.hidden = false;
    resultEl.innerHTML = '<div class="wang-risk__loading"><i></i><p>正在根据您的风险偏好匹配产品…</p></div>';
    resultEl.scrollIntoView({ behavior: 'smooth', block: 'start' });

    api.post('/api/risk/assess', { answers }).then((data) => {
      renderResult(data);
      saveAnswers();
    }).catch((err) => {
      resultEl.hidden = true;
      resultEl.innerHTML = '';
      ui.toast(err.message, 'error');
    }).finally(() => {
      submitBtn.disabled = false;
      submitBtn.textContent = '生成测评结果';
    });
  });

  renderQuestions();
  updateProgress();
})();
