/**
 * 中国农业银行主题网站 - 风险测评与智能产品匹配算法
 * 姓名：王一鸣    学号：24002060518    时间：2026-12-08
 *
 * 算法说明：
 * 1. 6 道题：前 5 题每题 1-4 分，总分 5-20，映射为 R1/R2/R3 三档风险等级；第 6 题为计划投资金额；
 * 2. 从投资类产品中筛选“风险等级不高于用户等级且起购金额不超过预算”的候选集（适当性 + 预算约束）；
 * 3. 对每个候选产品计算四维得分：
 *    风险契合度（权重 0.42）、期限匹配度（0.25）、收益相对水平（0.20）、关注热度（0.13）；
 * 4. 加权求和得到 0-100 匹配度，排序后返回最多 6 款，并给出可解释的匹配理由；
 * 5. 同时输出五维能力画像，用于雷达图展示。
 */
'use strict';

const { wangDb } = require('./db');

const WANG_RISK_LEVELS = {
  1: {
    label: 'R1 保守型',
    short: '保守型',
    desc: '以本金安全和流动性为首要目标，能够接受较低但相对确定的收益，适合存款与低风险理财作为主要配置。',
    allocation: [
      { name: '存款类', value: 62 },
      { name: '稳健理财', value: 33 },
      { name: '其他', value: 5 }
    ],
    tip: '建议优先关注存款、现金管理与 R1 低风险产品，保留 3-6 个月生活备用金。'
  },
  2: {
    label: 'R2 稳健型',
    short: '稳健型',
    desc: '在控制回撤的前提下追求稳中有进的收益，能够承受小幅净值波动，适合以固收类产品为底仓。',
    allocation: [
      { name: '存款类', value: 40 },
      { name: '稳健理财', value: 45 },
      { name: '其他', value: 15 }
    ],
    tip: '建议以固收增强、短持有期理财为主，适度配置乡村振兴等主题产品分散风险。'
  },
  3: {
    label: 'R3 进取型',
    short: '进取型',
    desc: '追求中长期资本增值，能够接受一定幅度的净值波动，愿意用时间换取更高的收益空间。',
    allocation: [
      { name: '存款类', value: 25 },
      { name: '稳健理财', value: 50 },
      { name: '其他', value: 25 }
    ],
    tip: '可适度提高混合类与权益增强型产品比例，但仍需保留流动性仓位，避免短期频繁申赎。'
  }
};

const WANG_TERM_PREF = [0, 90, 365, 1095];
const WANG_BUDGETS = [10000, 100000, 500000, 1000000];
const WANG_BUDGET_LABELS = ['1 万元以下', '1 - 10 万元', '10 - 50 万元', '50 万元以上'];
const WANG_DIMENSIONS = ['投资经验', '风险承受', '投资期限', '资产占比', '收益预期'];

function wangRiskMeta(level) {
  return WANG_RISK_LEVELS[level] || WANG_RISK_LEVELS[2];
}

function wangTermScore(productDays, preferDays) {
  if (productDays === 0 && preferDays === 0) return 100;
  if (productDays === 0) return preferDays <= 90 ? 86 : 68;
  if (preferDays === 0) return productDays <= 90 ? 86 : 50;
  const ratio = Math.min(productDays, preferDays) / Math.max(productDays, preferDays);
  return Math.round(40 + ratio * 60);
}

function wangLabelProduct(row) {
  const riskText = row.risk_level === 1 ? 'R1 低风险' : (row.risk_level === 2 ? 'R2 中低风险' : (row.risk_level === 3 ? 'R3 中风险' : 'R4 及以上'));
  return {
    id: row.id,
    name: row.name,
    category_name: row.category_name,
    image: row.image,
    benchmark: row.benchmark,
    annual_rate: row.annual_rate,
    risk_level: row.risk_level,
    risk_label: riskText,
    term_days: row.term_days,
    term_label: row.term_days === 0 ? '灵活期限' : `${row.term_days} 天`,
    min_amount: row.min_amount,
    min_amount_label: row.min_amount >= 10000 ? `${(row.min_amount / 10000).toFixed(0)} 万元起` : `${row.min_amount} 元起`,
    sales: row.sales,
    summary: row.summary
  };
}

/**
 * 执行测评与产品匹配
 * @param {number[]} answers 5 道题答案，每题 1-4
 * @returns {object} 测评结果与推荐列表
 */
function wangRiskAssess(answers) {
  const score = answers.slice(0, 5).reduce((sum, n) => sum + Number(n), 0);
  let level = 1;
  if (score >= 15) level = 3;
  else if (score >= 10) level = 2;

  const preferDays = WANG_TERM_PREF[Math.min(3, Math.max(0, Number(answers[2]) - 1))];
  const budgetIndex = Math.min(3, Math.max(0, Number(answers[5] || 2) - 1));
  const budget = WANG_BUDGETS[budgetIndex];
  const budgetLabel = WANG_BUDGET_LABELS[budgetIndex];

  const rows = wangDb.prepare(`
    SELECT p.*, c.name AS category_name, c.slug AS category_slug
    FROM wang_products p
    JOIN wang_categories c ON c.id = p.category_id
    WHERE p.status = 1 AND c.slug IN ('savings', 'wealth', 'rural')
  `).all().map(wangLabelProduct);

  // 适当性优先：不高于用户风险等级；预算内优先，候选不足时逐级放宽
  let candidates = rows.filter((p) => p.risk_level <= level && p.min_amount <= budget);
  if (candidates.length < 3) candidates = rows.filter((p) => p.risk_level <= level);
  if (candidates.length < 3) candidates = rows;

  const maxSales = Math.max(1, ...candidates.map((p) => p.sales || 0));
  const rates = candidates.map((p) => Number(p.annual_rate) || 0);
  const minRate = Math.min(...rates);
  const maxRate = Math.max(...rates);
  const rateSpan = maxRate - minRate;

  const recommendations = candidates.map((p) => {
    const riskDiff = Math.abs(p.risk_level - level);
    const riskScore = Math.max(0, 100 - riskDiff * 35);
    const termScore = wangTermScore(p.term_days, preferDays);
    const yieldScore = rateSpan <= 0.001 ? 60 : Math.round(((Number(p.annual_rate) - minRate) / rateSpan) * 100);
    const heatScore = Math.round((Math.log10((p.sales || 0) + 1) / Math.log10(maxSales + 1)) * 100);

    const match = Math.round(riskScore * 0.42 + termScore * 0.25 + yieldScore * 0.20 + heatScore * 0.13);
    const reasons = [];
    if (riskDiff === 0) reasons.push('风险等级契合');
    if (termScore >= 75) reasons.push('期限匹配');
    if (yieldScore >= 72) reasons.push('收益表现较优');
    if (heatScore >= 65) reasons.push('关注度较高');
    if (p.min_amount <= 1000) reasons.push('低门槛');
    if (p.min_amount <= budget) reasons.push('预算范围内');
    if (!reasons.length) reasons.push('综合评分较优');

    return {
      ...p,
      match: Math.max(35, Math.min(98, match)),
      reasons: reasons.slice(0, 3),
      detail: { riskScore, termScore, yieldScore, heatScore }
    };
  }).sort((a, b) => b.match - a.match).slice(0, 6);

  const meta = wangRiskMeta(level);
  return {
    score,
    risk_level: level,
    risk_label: meta.label,
    risk_short: meta.short,
    risk_desc: meta.desc,
    tip: meta.tip,
    allocation: meta.allocation,
    answers,
    prefer_days: preferDays,
    budget,
    budget_label: budgetLabel,
    dimensions: WANG_DIMENSIONS.map((name, i) => ({ name, value: Math.min(100, Math.max(0, Number(answers[i]) * 25)) })),
    recommendations
  };
}

module.exports = { wangRiskAssess, WANG_RISK_LEVELS };
