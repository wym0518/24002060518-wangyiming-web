/**
 * 中国农业银行主题网站 - 后台仪表盘脚本
 * 姓名：王一鸣    学号：24002060518    时间：2026-12-06
 * 功能：KPI 渲染、Canvas 环形图 / 折线图 / 柱状图 / 条形图，数据来自统计接口
 */
'use strict';

(function () {
  const admin = window.wangAdmin;
  const api = window.wangApi;
  const ui = window.wangUi;
  if (!document.getElementById('wangChartCategory')) return;

  const COLORS = ['#0E5340', '#17845F', '#C6A45E', '#7FA38C', '#A9843F', '#4B7A63', '#D8C08A'];
  let stats = null;

  function canvasCtx(id) {
    const canvas = document.getElementById(id);
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const width = rect.width || 480;
    const height = rect.height || 250;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    return { ctx, width, height, canvas };
  }

  function drawDonut(id, data, legendId) {
    const { ctx, width, height } = canvasCtx(id);
    const total = data.reduce((sum, item) => sum + item.value, 0) || 1;
    const cx = width / 2;
    const cy = height / 2;
    const radius = Math.min(width, height) * 0.33;
    const lineWidth = Math.min(30, radius * 0.46);

    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.strokeStyle = '#F0F3EE';
    ctx.lineWidth = lineWidth;
    ctx.stroke();

    let start = -Math.PI / 2;
    data.forEach((item, i) => {
      const angle = (item.value / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, start + 0.02, start + angle - 0.02);
      ctx.strokeStyle = COLORS[i % COLORS.length];
      ctx.lineWidth = lineWidth;
      ctx.lineCap = 'butt';
      ctx.stroke();
      start += angle;
    });

    ctx.fillStyle = '#10231B';
    ctx.textAlign = 'center';
    ctx.font = '600 26px Georgia, serif';
    ctx.fillText(String(total), cx, cy + 4);
    ctx.fillStyle = '#8A968F';
    ctx.font = '11px "Microsoft YaHei", sans-serif';
    ctx.fillText('在售产品总数', cx, cy + 24);

    const legend = document.getElementById(legendId);
    if (legend) {
      legend.innerHTML = data.map((item, i) =>
        `<span><i style="background:${COLORS[i % COLORS.length]}"></i>${ui.escape(item.name)} · ${item.value}</span>`
      ).join('');
    }
  }

  function drawTrend(id, data) {
    const { ctx, width, height } = canvasCtx(id);
    const pad = { left: 32, right: 16, top: 20, bottom: 28 };
    const innerW = width - pad.left - pad.right;
    const innerH = height - pad.top - pad.bottom;
    const max = Math.max(1, ...data.map((d) => d.value));
    const step = innerW / Math.max(1, data.length - 1);

    ctx.strokeStyle = '#EDF1EB';
    ctx.lineWidth = 1;
    ctx.font = '10px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#9AA69E';
    ctx.textAlign = 'right';
    for (let i = 0; i <= 3; i++) {
      const y = pad.top + (innerH / 3) * i;
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(width - pad.right, y);
      ctx.stroke();
      ctx.fillText(String(Math.round((max / 3) * (3 - i))), pad.left - 8, y + 3);
    }

    const points = data.map((d, i) => ({
      x: pad.left + step * i,
      y: pad.top + innerH - (d.value / max) * innerH,
      label: d.date,
      value: d.value
    }));

    const gradient = ctx.createLinearGradient(0, pad.top, 0, height - pad.bottom);
    gradient.addColorStop(0, 'rgba(23,132,95,0.24)');
    gradient.addColorStop(1, 'rgba(23,132,95,0)');
    ctx.beginPath();
    ctx.moveTo(points[0].x, height - pad.bottom);
    points.forEach((p) => ctx.lineTo(p.x, p.y));
    ctx.lineTo(points[points.length - 1].x, height - pad.bottom);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();

    ctx.beginPath();
    points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.strokeStyle = '#17845F';
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.stroke();

    points.forEach((p) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.4, 0, Math.PI * 2);
      ctx.fillStyle = '#fff';
      ctx.fill();
      ctx.strokeStyle = '#17845F';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#8A968F';
      ctx.font = '10px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(p.label, p.x, height - 10);
      ctx.fillStyle = '#0E5340';
      ctx.font = '600 11px Georgia, serif';
      ctx.fillText(String(p.value), p.x, p.y - 10);
    });
  }

  function drawBars(id, data) {
    const { ctx, width, height } = canvasCtx(id);
    const pad = { left: 20, right: 20, top: 24, bottom: 34 };
    const innerW = width - pad.left - pad.right;
    const innerH = height - pad.top - pad.bottom;
    const max = Math.max(1, ...data.map((d) => d.value));
    const slot = innerW / data.length;
    const barW = Math.min(52, slot * 0.44);

    ctx.strokeStyle = '#EDF1EB';
    for (let i = 0; i <= 3; i++) {
      const y = pad.top + (innerH / 3) * i;
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(width - pad.right, y);
      ctx.stroke();
    }

    data.forEach((item, i) => {
      const x = pad.left + slot * i + slot / 2;
      const h = (item.value / max) * innerH;
      const y = pad.top + innerH - h;
      const gradient = ctx.createLinearGradient(0, y, 0, y + h);
      gradient.addColorStop(0, COLORS[i % COLORS.length]);
      gradient.addColorStop(1, 'rgba(14,83,64,0.55)');
      ctx.beginPath();
      ctx.roundRect(x - barW / 2, y, barW, Math.max(2, h), [4, 4, 0, 0]);
      ctx.fillStyle = gradient;
      ctx.fill();

      ctx.fillStyle = '#0E5340';
      ctx.font = '600 12px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(item.value), x, y - 8);

      ctx.fillStyle = '#7C8A82';
      ctx.font = '11px "Microsoft YaHei", sans-serif';
      ctx.fillText(item.name, x, height - 12);
    });
  }

  function drawHorizontal(id, data) {
    const { ctx, width, height } = canvasCtx(id);
    const pad = { left: 118, right: 54, top: 12, bottom: 10 };
    const innerW = width - pad.left - pad.right;
    const rowH = (height - pad.top - pad.bottom) / data.length;
    const max = Math.max(1, ...data.map((d) => d.value));

    data.forEach((item, i) => {
      const y = pad.top + rowH * i + rowH / 2;
      const barH = Math.min(16, rowH * 0.4);
      const barW = (item.value / max) * innerW;

      ctx.fillStyle = '#F0F3EE';
      ctx.beginPath();
      ctx.roundRect(pad.left, y - barH / 2, innerW, barH, barH / 2);
      ctx.fill();

      const gradient = ctx.createLinearGradient(pad.left, 0, pad.left + barW, 0);
      gradient.addColorStop(0, '#0E5340');
      gradient.addColorStop(1, '#C6A45E');
      ctx.beginPath();
      ctx.roundRect(pad.left, y - barH / 2, Math.max(4, barW), barH, barH / 2);
      ctx.fillStyle = gradient;
      ctx.fill();

      ctx.fillStyle = '#3A4A42';
      ctx.font = '11.5px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'right';
      const label = item.name.length > 10 ? item.name.slice(0, 10) + '…' : item.name;
      ctx.fillText(label, pad.left - 10, y + 4);

      ctx.fillStyle = '#8A968F';
      ctx.font = '11px Georgia, serif';
      ctx.textAlign = 'left';
      ctx.fillText(ui.formatNumber(item.value), pad.left + barW + 8, y + 4);
    });
  }

  function render() {
    if (!stats) return;
    document.getElementById('wangKpiProducts').textContent = stats.cards.productCount;
    document.getElementById('wangKpiUsers').textContent = stats.cards.userCount;
    document.getElementById('wangKpiMessages').textContent = stats.cards.messageCount;
    document.getElementById('wangKpiFavorites').textContent = stats.cards.favoriteCount;
    document.getElementById('wangKpiCategories').textContent = stats.cards.categoryCount;

    const modeEl = document.getElementById('wangAdminLlmMode');
    if (modeEl) {
      modeEl.innerHTML = '<i></i>' + (stats.llmMode === 'remote' ? '大模型在线' : '本地知识库模式');
    }

    drawDonut('wangChartCategory', stats.categoryDist, 'wangLegendCategory');
    drawTrend('wangChartTrend', stats.registerTrend);
    drawBars('wangChartRisk', stats.riskDist);
    drawHorizontal('wangChartTop', stats.topProducts);

    const assessData = (stats.assessmentDist && stats.assessmentDist.length)
      ? stats.assessmentDist
      : [{ name: '暂无测评', value: 0 }];
    drawHorizontal('wangChartRiskAssess', assessData);
    const assessCount = document.getElementById('wangAssessCount');
    if (assessCount) {
      assessCount.innerHTML = '<i></i>共 ' + ((stats.cards && stats.cards.assessmentCount) || 0) + ' 次';
    }
    const assessLegend = document.getElementById('wangLegendRiskAssess');
    if (assessLegend) {
      assessLegend.innerHTML = assessData.map((item, i) =>
        `<span><i style="background:${COLORS[i % COLORS.length]}"></i>${ui.escape(item.name)} · ${item.value} 次</span>`
      ).join('');
    }

    drawHorizontal('wangChartIntent', stats.intentDist.length ? stats.intentDist : [{ name: '暂无咨询', value: 0 }]);
    const legend = document.getElementById('wangLegendIntent');
    if (legend) {
      legend.innerHTML = stats.intentDist.map((item, i) =>
        `<span><i style="background:${COLORS[i % COLORS.length]}"></i>${ui.escape(item.name)} · ${item.value} 条</span>`
      ).join('');
    }
  }

  api.get('/api/admin/stats/overview').then((data) => {
    stats = data;
    render();
  }).catch((err) => {
    admin.toast(err.message, 'error');
  });

  window.addEventListener('resize', ui.debounce(render, 220));
})();
