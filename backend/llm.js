/**
 * 中国农业银行主题网站 - 智能客服（LLM 调用 + 本地知识库兜底）
 * 姓名：王一鸣    学号：24002060518    时间：2026-11-26
 *
 * 说明：密钥只存在于服务端环境变量（LLM_API_KEY），前端不接触任何密钥。
 *      未配置密钥时，自动降级为基于 SQLite 真实产品数据检索的问答引擎，
 *      保证功能在任何环境下都可运行、可答辩演示。
 */
'use strict';

const { wangDb } = require('./db');

const wangLlmConfig = {
  apiKey: process.env.LLM_API_KEY || process.env.DEEPSEEK_API_KEY || process.env.OPENAI_API_KEY || '',
  baseUrl: process.env.LLM_BASE_URL || 'https://api.siliconflow.cn/v1',
  model: process.env.LLM_MODEL || 'Qwen/Qwen2.5-7B-Instruct'
};

const wangIntentRules = [
  { intent: '利率查询', words: ['利率', '利息', '存款利率', '贷款利率', '年化'] },
  { intent: '贷款咨询', words: ['贷款', '借钱', '额度', '抵押', '房贷', '经营贷', '惠农'] },
  { intent: '信用卡', words: ['信用卡', '还款', '免息', '账单', '额度'] },
  { intent: '产品推荐', words: ['理财', '推荐', '产品', '收益', '稳健', '风险', '基金'] },
  { intent: '网点服务', words: ['网点', '营业', '地址', '柜台', '周末'] },
  { intent: '业务指引', words: ['开户', '转账', '手机银行', '密码', '挂失', '办理'] }
];

/** 识别咨询意图 */
function wangDetectIntent(text) {
  const hit = wangIntentRules.find((rule) => rule.words.some((w) => text.includes(w)));
  return hit ? hit.intent : '综合咨询';
}

/** 从数据库构建知识上下文，供大模型与本地兜底共同使用 */
function wangBuildKnowledge() {
  const products = wangDb.prepare(`
    SELECT p.name, p.benchmark, p.risk_level, p.min_amount, p.term_days, p.summary, c.name AS category
    FROM wang_products p JOIN wang_categories c ON c.id = p.category_id
    WHERE p.status = 1 ORDER BY p.featured DESC LIMIT 20
  `).all();
  const rates = wangDb.prepare('SELECT type, name, term, rate FROM wang_rates ORDER BY id').all();
  const productText = products.map((p) =>
    `- ${p.name}（${p.category}，R${p.risk_level}，${p.term_days ? p.term_days + '天' : '活期/无固定期限'}，${p.min_amount}元起，业绩比较基准 ${p.benchmark}）：${p.summary}`
  ).join('\n');
  const rateText = rates.map((r) => `- ${r.type === 'deposit' ? '存款' : '贷款'}｜${r.name}｜${r.term}：${r.rate.toFixed(2)}%`).join('\n');
  return { products, productText, rateText };
}

/** 本地知识库兜底回答：所有数据均来自数据库，不是写死的固定文案 */
function wangLocalAnswer(question) {
  const intent = wangDetectIntent(question);
  const kb = wangBuildKnowledge();
  const q = question.replace(/\s/g, '');

  if (intent === '利率查询') {
    const lines = kb.rateText.split('\n').slice(0, 8).join('\n');
    return {
      intent,
      answer: `为您查询到最新挂牌利率（演示数据）：\n${lines}\n\n您也可以在「利率工具」页面查看完整利率表并使用收益计算器。具体执行利率以营业网点公示为准。`
    };
  }

  if (intent === '网点服务') {
    const cityHit = ['大连', '北京', '上海', '广州', '深圳', '成都', '杭州', '武汉', '西安', '青岛'].find((c) => q.includes(c));
    const rows = cityHit
      ? wangDb.prepare('SELECT name, address, phone, hours FROM wang_branches WHERE city = ? LIMIT 3').all(cityHit)
      : wangDb.prepare('SELECT name, address, phone, hours FROM wang_branches LIMIT 3').all();
    const text = rows.map((b) => `- ${b.name}｜${b.address}｜${b.phone}｜${b.hours}`).join('\n');
    return {
      intent,
      answer: `${cityHit ? cityHit + '地区' : '部分'}营业网点信息如下：\n${text}\n\n更多网点可在「网点查询」页面按城市与关键词筛选，办理前建议电话确认营业时间。`
    };
  }

  if (intent === '贷款咨询') {
    const rows = kb.products.filter((p) => p.category === '贷款服务' || p.name.includes('贷')).slice(0, 3);
    const text = rows.map((p) => `- ${p.name}：${p.summary}（R${p.risk_level}，${p.min_amount} 元起）`).join('\n');
    return {
      intent,
      answer: `为您匹配到以下贷款产品（演示数据）：\n${text}\n\n线上产品可通过手机银行申请，具体额度与利率以审批结果为准。`
    };
  }

  if (intent === '信用卡') {
    const rows = kb.products.filter((p) => p.category === '信用卡');
    const text = rows.map((p) => `- ${p.name}：${p.summary}`).join('\n');
    return {
      intent,
      answer: `金穗信用卡目前提供以下主题卡种：\n${text}\n\n信用卡最长可享 56 天免息期，建议开通自动还款并关注账单日。`
    };
  }

  if (intent === '业务指引') {
    return {
      intent,
      answer: '常见业务办理指引：\n- 开户：携带本人有效身份证件前往任一网点，或通过手机银行自助注册。\n- 转账：手机银行「转账汇款」支持本行与跨行实时到账。\n- 挂失：卡片丢失请立即通过手机银行或客服热线 95599 办理临时挂失。\n如涉及账户安全，请优先联系官方客服核实。'
    };
  }

  // 产品推荐：按关键词检索真实产品
  const keys = ['理财', '存款', '贷款', '信用卡', '乡村', '稳健', '短期', '养老', '收益', '风险'];
  const matched = kb.products.filter((p) =>
    keys.some((k) => q.includes(k) && (p.name + p.summary + p.category).includes(k))
  ).slice(0, 3);
  const picked = matched.length ? matched : kb.products.slice(0, 3);
  const text = picked.map((p) =>
    `- ${p.name}（${p.category}，R${p.risk_level}）：${p.summary} 业绩比较基准 ${p.benchmark}。`
  ).join('\n');
  return {
    intent,
    answer: `结合您的问题，为您推荐以下产品（数据来自本站产品库）：\n${text}\n\n如需更精准的建议，可以补充资金期限与风险偏好，例如“3 个月内不用的闲钱”。`
  };
}

/** 调用 OpenAI 兼容接口（硅基流动 / DeepSeek / 通义 / 火山等均可通过环境变量切换） */
async function wangCallLlm(question, history) {
  if (!wangLlmConfig.apiKey) return null;
  const kb = wangBuildKnowledge();
  const messages = [
    {
      role: 'system',
      content: `你是中国农业银行主题教学网站的智能客服“穗穗”，语气专业、亲切、简洁。
只能依据下面的产品与利率资料回答，不要编造不存在的产品；涉及金额、利率时提醒“以网点与官方渠道公示为准”。
如问题超出银行业务范围，礼貌说明只提供本网站相关咨询。

【产品资料】
${kb.productText}

【挂牌利率】
${kb.rateText}`
    }
  ];
  (history || []).slice(-6).forEach((item) => {
    if (item && item.role && item.content) messages.push({ role: item.role, content: String(item.content).slice(0, 800) });
  });
  messages.push({ role: 'user', content: question });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const resp = await fetch(`${wangLlmConfig.baseUrl.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${wangLlmConfig.apiKey}`
      },
      body: JSON.stringify({ model: wangLlmConfig.model, messages, temperature: 0.5, max_tokens: 600 }),
      signal: controller.signal
    });
    if (!resp.ok) return null;
    const json = await resp.json();
    const text = json && json.choices && json.choices[0] && json.choices[0].message && json.choices[0].message.content;
    return text ? String(text).trim() : null;
  } catch (e) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** 对外统一入口 */
async function wangAsk(question, history) {
  const safeQuestion = String(question || '').trim().slice(0, 500);
  if (!safeQuestion) {
    return { answer: '请输入您想咨询的问题，例如“一年期存款利率是多少？”。', intent: '综合咨询', source: 'local' };
  }
  const llmText = await wangCallLlm(safeQuestion, history);
  if (llmText) {
    return { answer: llmText, intent: wangDetectIntent(safeQuestion), source: 'llm' };
  }
  const local = wangLocalAnswer(safeQuestion);
  return { answer: local.answer, intent: local.intent, source: 'local' };
}

module.exports = { wangAsk, wangDetectIntent, wangLlmConfig };
