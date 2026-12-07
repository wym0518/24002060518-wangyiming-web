/**
 * 中国农业银行主题网站 - 利率工具脚本
 * 姓名：王一鸣    学号：24002060518    时间：2026-12-03
 * 功能：存贷款利率查询、收益计算器、Canvas 收益曲线绘制
 */
'use strict';

(function () {
  const ui = window.wangUi;
  const api = window.wangApi;
  const table = document.getElementById('wangRateTable');
  const tabs = document.getElementById('wangRateTabs');
  const updated = document.getElementById('wangRateUpdated');
  if (!table) return;

  let rateData = { deposit: [], loan: [] };
  let currentType = 'deposit';

  const noteMap = {
    deposit: '存款本息受《存款保险条例》保护，具体执行利率以网点公示为准。',
    loan: '贷款利率以实际审批结果为准，可能存在浮动，请以合同约定为准。'
  };

  function renderTable() {
    const rows = rateData[currentType] || [];
    if (!rows.length) {
      table.innerHTML = '<tr><td colspan="4">暂无数据</td></tr>';
      return;
    }
    table.innerHTML = rows.map((r) => `
      <tr>
        <td>${ui.escape(r.name)}</td>
        <td>${ui.escape(r.term)}</td>
        <td>${Number(r.rate).toFixed(2)}%</td>
        <td style="font-size:12px;color:var(--wang-muted-light)">${ui.escape(noteMap[currentType])}</td>
      </tr>`).join('');
  }

  api.rates().then((data) => {
    rateData = data;
    updated.textContent = data.updatedAt;
    renderTable();
    calculate();
  }).catch((err) => {
    table.innerHTML = '<tr><td colspan="4">' + ui.escape(err.message) + '</td></tr>';
  });

  tabs.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-type]');
    if (!btn) return;
    currentType = btn.dataset.type;
    tabs.querySelectorAll('[data-type]').forEach((b) => b.classList.toggle('is-active', b === btn));
    renderTable();
  });

  /* ------------------------------ 收益计算 ------------------------------ */
  const amountEl = document.getElementById('wangCalcAmount');
  const termEl = document.getElementById('wangCalcTerm');
  const typeEl = document.getElementById('wangCalcType');
  const modeEl = document.getElementById('wangCalcMode');
  const profitEl = document.getElementById('wangCalcProfit');
  const descEl = document.getElementById('wangCalcDesc');
  const totalEl = document.getElementById('wangCalcTotal');
  const monthEl = document.getElementById('wangCalcMonth');
  const chart = document.getElementById('wangCalcChart');

  function money(value) {
    return Number(value).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function drawChart(points) {
    if (!chart) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const rect = chart.getBoundingClientRect();
    const width = rect.width || 320;
    const height = rect.height || 160;
    chart.width = Math.round(width * dpr);
    chart.height = Math.round(height * dpr);
    const ctx = chart.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const padding = { left: 6, right: 8, top: 12, bottom: 22 };
    const innerW = width - padding.left - padding.right;
    const innerH = height - padding.top - padding.bottom;
    const max = Math.max(...points.map((p) => p.value));
    const min = Math.min(...points.map((p) => p.value));
    const span = max - min || 1;

    const xy = points.map((p, i) => ({
      x: padding.left + (innerW * i) / (points.length - 1),
      y: padding.top + innerH - ((p.value - min) / span) * innerH,
      label: p.label
    }));

    // 网格
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 3; i++) {
      const y = padding.top + (innerH / 3) * i;
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(width - padding.right, y);
      ctx.stroke();
    }

    // 面积
    const gradient = ctx.createLinearGradient(0, padding.top, 0, height);
    gradient.addColorStop(0, 'rgba(198,164,94,0.34)');
    gradient.addColorStop(1, 'rgba(198,164,94,0)');
    ctx.beginPath();
    ctx.moveTo(xy[0].x, height - padding.bottom);
    xy.forEach((p) => ctx.lineTo(p.x, p.y));
    ctx.lineTo(xy[xy.length - 1].x, height - padding.bottom);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();

    // 折线
    ctx.beginPath();
    xy.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.strokeStyle = '#E8D6AD';
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // 节点与标签
    xy.forEach((p, i) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      ctx.fillStyle = '#C6A45E';
      ctx.fill();
      if (i === 0 || i === xy.length - 1 || i === Math.floor(xy.length / 2)) {
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.font = '10px "Microsoft YaHei", sans-serif';
        ctx.textAlign = i === xy.length - 1 ? 'right' : (i === 0 ? 'left' : 'center');
        ctx.fillText(p.label, p.x, height - 6);
      }
    });
  }

  function calculate() {
    const amount = Math.max(0, Number(amountEl.value) || 0);
    const term = Number(termEl.value) || 365;
    const rate = Number(typeEl.value) || 0;
    const typeName = typeEl.options[typeEl.selectedIndex].dataset.name || '演示产品';
    const mode = modeEl.value;

    let total = amount;
    if (mode === 'compound') {
      const years = term / 365;
      total = amount * Math.pow(1 + rate / 100, years);
    } else {
      total = amount * (1 + (rate / 100) * (term / 365));
    }
    const profit = Math.max(0, total - amount);

    profitEl.innerHTML = money(profit) + '<small>元</small>';
    descEl.textContent = typeName + ' · 年化 ' + rate.toFixed(2) + '% · 期限 ' + term + ' 天';
    totalEl.textContent = money(total) + ' 元';
    monthEl.textContent = money(profit / (term / 30)) + ' 元';

    const steps = 6;
    const points = [];
    for (let i = 0; i <= steps; i++) {
      const days = (term * i) / steps;
      let value = amount;
      if (mode === 'compound') value = amount * Math.pow(1 + rate / 100, days / 365);
      else value = amount * (1 + (rate / 100) * (days / 365));
      points.push({ label: Math.round(days) + '天', value });
    }
    drawChart(points);
  }

  document.getElementById('wangCalcBtn').addEventListener('click', calculate);
  [amountEl, termEl, typeEl, modeEl].forEach((el) => el.addEventListener('change', calculate));
  window.addEventListener('resize', ui.debounce(calculate, 200));
  calculate();
})();
