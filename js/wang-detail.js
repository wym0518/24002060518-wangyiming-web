/**
 * 中国农业银行主题网站 - 详情页脚本
 * 姓名：王一鸣    学号：24002060518    时间：2026-11-30
 * 功能：URL 传参按 id 加载详情、选项卡切换、收藏、购买预约、相关推荐
 */
'use strict';

(function () {
  const ui = window.wangUi;
  const api = window.wangApi;
  const root = document.getElementById('wangDetailRoot');
  const id = Number(ui.query('id'));
  if (!root) return;

  if (!id) {
    root.innerHTML = '<div class="wang-empty" style="margin:30px 0"><i class="wang-icon icon-search"></i><p>缺少产品编号，请从产品列表进入详情页</p><p style="margin-top:14px"><a class="wang-btn wang-btn--ghost wang-btn--sm" href="list.html">返回产品中心</a></p></div>';
    return;
  }

  const riskNotice = {
    1: '本产品为低风险产品，适合谨慎型及以上风险承受能力客户。',
    2: '本产品为中低风险产品，适合稳健型及以上风险承受能力客户，净值可能因市场波动出现小幅回撤。',
    3: '本产品为中风险产品，适合平衡型及以上风险承受能力客户，可能出现一定幅度的净值波动。',
    4: '本产品为中高风险产品，适合成长型及以上风险承受能力客户，请充分评估自身风险承受能力。',
    5: '本产品为高风险产品，适合进取型风险承受能力客户，可能发生较大本金损失。'
  };

  function render(product) {
    document.title = product.name + ' - 中国农业银行（课程演示）';
    document.getElementById('wangDetailCrumb').textContent = product.name;

    const tags = (product.tags || []).map((t) => `<span class="wang-chip">${ui.escape(t)}</span>`).join('');
    const features = (product.features || []).map((f) => `<li><i class="wang-icon icon-check"></i>${ui.escape(f)}</li>`).join('');
    const rate = Number(product.annual_rate) || 0;
    const yearProfit = Math.round(100000 * rate / 100);

    const panels = {
      desc: `
        <h3>产品简介</h3>
        <p>${ui.escape(product.description || product.summary)}</p>
        <h3>产品特色</h3>
        <ul class="wang-detail__features">${features || '<li><i class="wang-icon icon-check"></i>产品详情以营业网点公示为准</li>'}</ul>
        <div class="wang-detail__notice">本页面内容为课程演示数据，不构成投资建议。购买前请仔细阅读产品说明书与风险揭示书。</div>`,
      income: `
        <h3>收益说明</h3>
        <p>本产品业绩比较基准为 <strong>${ui.escape(product.benchmark || '--')}</strong>，以下测算仅用于说明计算方式，不代表实际收益。</p>
        <table class="wang-ratetable" style="border:1px solid var(--wang-line);border-radius:6px;overflow:hidden;margin-top:16px">
          <thead><tr><th>投资金额</th><th>测算期限</th><th>参考年化</th><th>测算收益</th></tr></thead>
          <tbody>
            <tr><td>10,000 元</td><td>${ui.escape(product.term_label)}</td><td>${rate.toFixed(2)}%</td><td>${Math.round(10000 * rate / 100 * (product.term_days || 365) / 365).toLocaleString('zh-CN')} 元</td></tr>
            <tr><td>100,000 元</td><td>${ui.escape(product.term_label)}</td><td>${rate.toFixed(2)}%</td><td>${Math.round(100000 * rate / 100 * (product.term_days || 365) / 365).toLocaleString('zh-CN')} 元</td></tr>
            <tr><td>500,000 元</td><td>${ui.escape(product.term_label)}</td><td>${rate.toFixed(2)}%</td><td>${Math.round(500000 * rate / 100 * (product.term_days || 365) / 365).toLocaleString('zh-CN')} 元</td></tr>
          </tbody>
        </table>
        <p style="margin-top:14px">示例：投入 10 万元，按参考年化 ${rate.toFixed(2)}% 测算，一年参考收益约 <strong>${yearProfit.toLocaleString('zh-CN')} 元</strong>。</p>`,
      risk: `
        <h3>风险提示</h3>
        <p>${ui.escape(riskNotice[product.risk_level] || riskNotice[2])}</p>
        <p>理财非存款，产品有风险，投资须谨慎。业绩比较基准不是预期收益率，不等于实际收益率，不构成对产品收益的承诺。</p>
        <h3>风险等级说明</h3>
        <p>R1 低风险：本金损失可能性极低；R2 中低风险：净值波动较小；R3 中风险：可能出现一定回撤；R4 中高风险 / R5 高风险：波动与本金损失可能性较高。</p>
        <div class="wang-detail__notice">请根据自身风险承受能力、投资期限与资金用途审慎决策。如需帮助，可咨询网点理财经理或拨打 95599。</div>`,
      buy: `
        <h3>购买须知</h3>
        <p>1. 本页面为课程演示站点，不提供真实交易功能，点击“立即预约”仅展示预约交互效果。</p>
        <p>2. 真实业务办理需通过中国农业银行官方手机银行、网上银行或营业网点完成，并进行风险承受能力评估。</p>
        <p>3. 首次购买理财产品前，需在营业网点或线上渠道完成风险测评并签署相关协议。</p>
        <h3>办理渠道</h3>
        <ul class="wang-detail__features">
          <li><i class="wang-icon icon-check"></i>手机银行：登录后进入“理财”频道</li>
          <li><i class="wang-icon icon-check"></i>营业网点：携带有效身份证件与银行卡</li>
          <li><i class="wang-icon icon-check"></i>客服热线：95599 人工咨询</li>
          <li><i class="wang-icon icon-check"></i>线上预约：本页“立即预约”按钮</li>
        </ul>`
    };

    root.innerHTML = `
      <div class="wang-detail__grid">
        <div class="wang-detail__main">
          <div class="wang-detail__hero">
            <div class="wang-detail__intro">
              <div class="wang-detail__badges">
                <span class="wang-chip">${ui.escape(product.category_name)}</span>
                <span class="wang-chip">${ui.escape(product.risk_label)}</span>
                ${product.featured ? '<span class="wang-chip" style="background:var(--wang-gold-100);border-color:var(--wang-gold-300);color:var(--wang-gold-700)">精选推荐</span>' : ''}
              </div>
              <h1 class="wang-detail__title">${ui.escape(product.name)}</h1>
              <p class="wang-detail__sub">${ui.escape(product.subtitle || product.summary)}</p>
              <div class="wang-detail__tags">${tags}</div>
            </div>
            <div class="wang-detail__visual">
              <img src="${ui.escape(product.image || 'images/product-wealth.jpg')}" alt="${ui.escape(product.name)}">
            </div>
          </div>
          <div class="wang-detail__metrics">
            <div class="wang-detail__metric"><span>业绩比较基准</span><strong class="is-gold">${ui.escape(product.benchmark || '--')}</strong></div>
            <div class="wang-detail__metric"><span>产品期限</span><strong>${ui.escape(product.term_label)}</strong></div>
            <div class="wang-detail__metric"><span>起购金额</span><strong>${ui.escape(product.min_amount_label)}</strong></div>
            <div class="wang-detail__metric"><span>风险等级</span><strong style="font-family:var(--wang-font-body);font-size:19px">${ui.escape(product.risk_label)}</strong></div>
          </div>
          <div class="wang-detail__tabs" id="wangDetailTabs">
            <button type="button" class="wang-detail__tab is-active" data-tab="desc">产品详情</button>
            <button type="button" class="wang-detail__tab" data-tab="income">收益说明</button>
            <button type="button" class="wang-detail__tab" data-tab="risk">风险提示</button>
            <button type="button" class="wang-detail__tab" data-tab="buy">购买须知</button>
          </div>
          ${Object.keys(panels).map((key) => `<div class="wang-detail__panel" data-panel="${key}" ${key === 'desc' ? '' : 'hidden'}>${panels[key]}</div>`).join('')}
        </div>
        <aside class="wang-buycard">
          <p class="wang-buycard__label">业绩比较基准</p>
          <p class="wang-buycard__rate">${ui.escape(product.benchmark || '--')}</p>
          <p class="wang-buycard__note">业绩比较基准不代表实际收益</p>
          <div class="wang-buycard__rows">
            <div class="wang-buycard__row"><span>产品编号</span><strong>${ui.escape(product.code)}</strong></div>
            <div class="wang-buycard__row"><span>产品期限</span><strong>${ui.escape(product.term_label)}</strong></div>
            <div class="wang-buycard__row"><span>起购金额</span><strong>${ui.escape(product.min_amount_label)}</strong></div>
            <div class="wang-buycard__row"><span>风险等级</span><strong>${ui.escape(product.risk_label)}</strong></div>
            <div class="wang-buycard__row"><span>关注人数</span><strong>${ui.formatNumber(product.sales)} 人</strong></div>
          </div>
          <div class="wang-buycard__actions">
            <button type="button" class="wang-btn wang-btn--primary wang-btn--block" id="wangBuyBtn">立即预约</button>
            <button type="button" class="wang-buycard__fav" id="wangFavBtn"><i class="wang-icon icon-star"></i><span>收藏产品</span></button>
          </div>
          <p class="wang-buycard__hotline"><i class="wang-icon icon-phone"></i>咨询热线 <strong>95599</strong></p>
        </aside>
      </div>`;

    // 选项卡
    const tabsEl = document.getElementById('wangDetailTabs');
    tabsEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-tab]');
      if (!btn) return;
      tabsEl.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('is-active', b === btn));
      root.querySelectorAll('[data-panel]').forEach((panel) => {
        panel.hidden = panel.dataset.panel !== btn.dataset.tab;
      });
    });

    // 收藏
    const favBtn = document.getElementById('wangFavBtn');
    let favorited = false;
    function paintFav() {
      favBtn.classList.toggle('is-active', favorited);
      favBtn.querySelector('span').textContent = favorited ? '已收藏（点击取消）' : '收藏产品';
    }
    if (window.wangStore.token) {
      api.get('/api/user/favorites').then((list) => {
        favorited = (list || []).some((item) => item.id === product.id);
        paintFav();
      }).catch(() => {});
    }
    favBtn.addEventListener('click', () => {
      if (!window.wangStore.token) {
        ui.toast('请先登录后再收藏产品', 'error');
        setTimeout(() => {
          window.location.href = 'login.html?redirect=' + encodeURIComponent('detail.html?id=' + product.id);
        }, 700);
        return;
      }
      api.post('/api/user/favorites', { productId: product.id }).then((res) => {
        favorited = !!res.favorited;
        paintFav();
        ui.toast(res.favorited ? '收藏成功' : '已取消收藏');
      }).catch((err) => ui.toast(err.message, 'error'));
    });

    // 预约
    document.getElementById('wangBuyBtn').addEventListener('click', () => {
      if (!window.wangStore.token) {
        ui.toast('预约需先登录账号', 'error');
        setTimeout(() => {
          window.location.href = 'login.html?redirect=' + encodeURIComponent('detail.html?id=' + product.id);
        }, 700);
        return;
      }
      ui.confirm({
        title: '预约购买确认',
        message: '将为您预约“' + product.name + '”，稍后网点客户经理将与您联系。本站为课程演示，预约不会产生真实交易。',
        okText: '确认预约'
      }).then((ok) => {
        if (ok) ui.toast('预约成功，感谢您的信任');
      });
    });
  }

  api.product(id).then((product) => {
    render(product);
    api.get('/api/products/' + id + '/related').then((list) => {
      if (!list.length) return;
      const relate = document.getElementById('wangRelate');
      const gridEl = document.getElementById('wangRelateGrid');
      relate.hidden = false;
      gridEl.innerHTML = list.map((item) => `
        <a class="wang-relate__item" href="detail.html?id=${item.id}">
          <span class="wang-relate__thumb"><img src="${ui.escape(item.image)}" alt="${ui.escape(item.name)}"></span>
          <div>
            <h4>${ui.escape(item.name)}</h4>
            <p>${ui.escape(item.category_name)} · ${ui.escape(item.risk_label)}</p>
            <strong>${ui.escape(item.benchmark || '--')}</strong>
          </div>
        </a>`).join('');
    }).catch(() => {});
  }).catch((err) => {
    root.innerHTML = '<div class="wang-empty" style="margin:30px 0"><i class="wang-icon icon-search"></i><p>' + ui.escape(err.message) + '</p><p style="margin-top:14px"><a class="wang-btn wang-btn--ghost wang-btn--sm" href="list.html">返回产品中心</a></p></div>';
  });
})();
