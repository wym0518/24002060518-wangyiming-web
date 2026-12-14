/**
 * 中国农业银行主题网站 - HTTP 服务与 RESTful 接口
 * 姓名：王一鸣    学号：24002060518    时间：2026-11-22
 *
 * 启动：node backend/server.js   （默认 http://localhost:5173）
 * 说明：零第三方依赖，静态资源 + API 同源部署，前后端分离（页面只通过 fetch 取 JSON）
 */
'use strict';

const http = require('node:http');
const path = require('node:path');
const fs = require('node:fs');
const crypto = require('node:crypto');

/* 读取项目根目录 .env（零第三方依赖）；密钥只留在服务端，不进入前端与 Git */
(function wangLoadEnv() {
  const envPath = path.resolve(__dirname, '..', '.env');
  if (!fs.existsSync(envPath)) return;
  fs.readFileSync(envPath, 'utf8').split(/\r?\n/).forEach((line) => {
    const text = line.trim();
    if (!text || text.startsWith('#') || text.indexOf('=') < 0) return;
    const index = text.indexOf('=');
    const key = text.slice(0, index).trim();
    let value = text.slice(index + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (key && process.env[key] === undefined) process.env[key] = value;
  });
})();

const { wangDb } = require('./db');
const {
  wangOk, wangFail, wangNow, wangHashPassword, wangVerifyPassword,
  wangToken, wangReadBody, wangGetToken
} = require('./util');
const { wangAsk, wangLlmConfig } = require('./llm');
const { wangRiskAssess } = require('./risk');

const wangPort = Number(process.env.PORT || 5173);
const wangAdminInviteCode = String(process.env.ADMIN_INVITE_CODE || '').trim();
const wangRoot = path.resolve(__dirname, '..');

/* ------------------------------ 图形验证码 ------------------------------ */
const wangCaptchaStore = new Map();

function wangCreateCaptcha() {
  const a = 2 + Math.floor(Math.random() * 8);
  const b = 1 + Math.floor(Math.random() * 9);
  const plus = Math.random() > 0.35;
  const answer = plus ? a + b : Math.max(a, b) - Math.min(a, b);
  const expression = plus ? `${a} + ${b} = ?` : `${Math.max(a, b)} - ${Math.min(a, b)} = ?`;
  const id = crypto.randomBytes(12).toString('hex');
  wangCaptchaStore.set(id, { answer, expire: Date.now() + 5 * 60 * 1000 });

  const colors = ['#0f5132', '#1a6b45', '#8a6a1f', '#2f4f3e'];
  let noise = '';
  for (let i = 0; i < 5; i++) {
    noise += `<line x1="${Math.random() * 120}" y1="${Math.random() * 40}" x2="${Math.random() * 120}" y2="${Math.random() * 40}" stroke="${colors[i % 4]}" stroke-opacity="0.35" stroke-width="1"/>`;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="40" viewBox="0 0 120 40" role="img" aria-label="图形验证码">
    <rect width="120" height="40" rx="6" fill="#f2f6f1"/>
    ${noise}
    <text x="60" y="27" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="19" font-weight="700" letter-spacing="3" fill="${colors[Math.floor(Math.random() * 4)]}" transform="rotate(${(Math.random() * 6 - 3).toFixed(1)} 60 20)">${expression.replace('+', '+').replace('?', '?')}</text>
  </svg>`;
  return { id, svg };
}

function wangCheckCaptcha(id, value) {
  const item = wangCaptchaStore.get(id);
  if (!item) return false;
  wangCaptchaStore.delete(id);
  if (Date.now() > item.expire) return false;
  return String(value).trim() === String(item.answer);
}

function wangSafeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

// 定期清理过期验证码
setInterval(() => {
  const now = Date.now();
  wangCaptchaStore.forEach((v, k) => { if (v.expire < now) wangCaptchaStore.delete(k); });
}, 60000).unref();

/* ------------------------------ 登录态与鉴权 ------------------------------ */
function wangGetUser(req) {
  const token = wangGetToken(req);
  if (!token) return null;
  const row = wangDb.prepare(`
    SELECT u.id, u.username, u.real_name, u.phone, u.email, u.role, u.status, u.created_at,
           s.expires_at
    FROM wang_sessions s JOIN wang_users u ON u.id = s.user_id
    WHERE s.token = ?
  `).get(token);
  if (!row) return null;
  if (new Date(row.expires_at.replace(' ', 'T')).getTime() < Date.now()) {
    wangDb.prepare('DELETE FROM wang_sessions WHERE token = ?').run(token);
    return null;
  }
  if (row.status !== 1) return null;
  delete row.expires_at;
  return row;
}

function wangRequireLogin(req, res) {
  const user = wangGetUser(req);
  if (!user) {
    wangFail(res, 401, '未登录或登录已过期', 401);
    return null;
  }
  return user;
}

function wangRequireAdmin(req, res) {
  const user = wangRequireLogin(req, res);
  if (!user) return null;
  if (user.role !== 'admin') {
    wangFail(res, 403, '无后台管理权限', 403);
    return null;
  }
  return user;
}

function wangCreateSession(userId) {
  const token = wangToken();
  const expired = new Date(Date.now() + 7 * 86400000);
  const p = (n) => String(n).padStart(2, '0');
  const expiresAt = `${expired.getFullYear()}-${p(expired.getMonth() + 1)}-${p(expired.getDate())} ${p(expired.getHours())}:${p(expired.getMinutes())}:${p(expired.getSeconds())}`;
  wangDb.prepare('INSERT INTO wang_sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)')
    .run(token, userId, wangNow(), expiresAt);
  return token;
}

/* ------------------------------ 简单频率限制 ------------------------------ */
const wangHits = new Map();
function wangRateLimit(key, max, windowMs) {
  const now = Date.now();
  const item = wangHits.get(key) || { count: 0, reset: now + windowMs };
  if (now > item.reset) {
    item.count = 0;
    item.reset = now + windowMs;
  }
  item.count += 1;
  wangHits.set(key, item);
  return item.count <= max;
}

/* ------------------------------ 数据组装 ------------------------------ */
const wangRiskLabel = { 1: 'R1 低风险', 2: 'R2 中低风险', 3: 'R3 中风险', 4: 'R4 中高风险', 5: 'R5 高风险' };

const wangProductSelect = `
  SELECT p.*, c.name AS category_name, c.slug AS category_slug
  FROM wang_products p JOIN wang_categories c ON c.id = p.category_id
`;

function wangMapProduct(row) {
  if (!row) return null;
  let features = [];
  try { features = JSON.parse(row.features || '[]'); } catch (e) { features = []; }
  return {
    ...row,
    features,
    tags: (row.tags || '').split(',').filter(Boolean),
    risk_label: wangRiskLabel[row.risk_level] || '未评级',
    term_label: row.term_days === 0 ? '灵活期限' : `${row.term_days} 天`,
    min_amount_label: row.min_amount >= 10000 ? `${(row.min_amount / 10000).toFixed(0)} 万元起` : `${row.min_amount} 元起`
  };
}

function wangParsePaging(input, defaultSize) {
  const params = input.searchParams || input;
  const page = Math.max(1, parseInt(params.get('page'), 10) || 1);
  const size = Math.min(50, Math.max(1, parseInt(params.get('size'), 10) || defaultSize || 8));
  return { page, size, offset: (page - 1) * size };
}

/* ------------------------------ 产品查询 ------------------------------ */
function wangQueryProducts(searchParams) {
  const { page, size, offset } = wangParsePaging(searchParams, 9);
  const where = ['p.status = 1'];
  const args = [];

  const category = searchParams.get('category');
  if (category && category !== 'all') {
    if (/^\d+$/.test(category)) { where.push('p.category_id = ?'); args.push(Number(category)); }
    else { where.push('c.slug = ?'); args.push(category); }
  }
  const kw = (searchParams.get('kw') || '').trim();
  if (kw) {
    where.push('(p.name LIKE ? OR p.summary LIKE ? OR p.tags LIKE ? OR p.code LIKE ?)');
    args.push(`%${kw}%`, `%${kw}%`, `%${kw}%`, `%${kw}%`);
  }
  const risk = searchParams.get('risk');
  if (risk && /^[1-5]$/.test(risk)) { where.push('p.risk_level = ?'); args.push(Number(risk)); }
  const term = searchParams.get('term');
  if (term === 'short') where.push('p.term_days > 0 AND p.term_days <= 90');
  if (term === 'mid') where.push('p.term_days > 90 AND p.term_days <= 365');
  if (term === 'long') where.push('p.term_days > 365');
  if (term === 'flex') where.push('p.term_days = 0');

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  let orderSql = 'ORDER BY p.featured DESC, p.sales DESC, p.id ASC';
  const sort = searchParams.get('sort');
  if (sort === 'rate') orderSql = 'ORDER BY p.annual_rate DESC, p.id ASC';
  if (sort === 'sales') orderSql = 'ORDER BY p.sales DESC, p.id ASC';
  if (sort === 'new') orderSql = 'ORDER BY p.id DESC';

  const total = wangDb.prepare(`
    SELECT COUNT(*) AS n FROM wang_products p JOIN wang_categories c ON c.id = p.category_id ${whereSql}
  `).get(...args).n;
  const rows = wangDb.prepare(`${wangProductSelect} ${whereSql} ${orderSql} LIMIT ? OFFSET ?`).all(...args, size, offset);

  return {
    total, page, size,
    totalPages: Math.ceil(total / size) || 1,
    list: rows.map(wangMapProduct)
  };
}

/* ------------------------------ 仪表盘统计 ------------------------------ */
function wangAdminStats() {
  const productCount = wangDb.prepare('SELECT COUNT(*) AS n FROM wang_products WHERE status = 1').get().n;
  const userCount = wangDb.prepare('SELECT COUNT(*) AS n FROM wang_users WHERE role = ?').get('user').n;
  const messageCount = wangDb.prepare('SELECT COUNT(*) AS n FROM wang_messages').get().n;
  const categoryCount = wangDb.prepare('SELECT COUNT(*) AS n FROM wang_categories').get().n;
  const favoriteCount = wangDb.prepare('SELECT COUNT(*) AS n FROM wang_favorites').get().n;
  const assessmentCount = wangDb.prepare('SELECT COUNT(*) AS n FROM wang_assessments').get().n;

  const categoryDist = wangDb.prepare(`
    SELECT c.name, COUNT(p.id) AS value
    FROM wang_categories c LEFT JOIN wang_products p ON p.category_id = c.id AND p.status = 1
    GROUP BY c.id ORDER BY c.sort
  `).all();

  const riskDist = wangDb.prepare(`
    SELECT 'R' || risk_level AS name, COUNT(*) AS value
    FROM wang_products WHERE status = 1 GROUP BY risk_level ORDER BY risk_level
  `).all();

  const trendRows = wangDb.prepare(`
    SELECT substr(created_at, 1, 10) AS date, COUNT(*) AS value
    FROM wang_users WHERE role = 'user' AND created_at >= date('now', '-6 days')
    GROUP BY substr(created_at, 1, 10)
  `).all();
  const trendMap = new Map(trendRows.map((r) => [r.date, r.value]));
  const registerTrend = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    const p = (n) => String(n).padStart(2, '0');
    const key = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
    registerTrend.push({ date: key.slice(5), value: trendMap.get(key) || 0 });
  }

  const topProducts = wangDb.prepare(`
    SELECT name, sales AS value FROM wang_products WHERE status = 1 ORDER BY sales DESC LIMIT 5
  `).all();

  const intentDist = wangDb.prepare(`
    SELECT intent AS name, COUNT(*) AS value FROM wang_messages GROUP BY intent ORDER BY value DESC LIMIT 6
  `).all();

  const assessmentDist = wangDb.prepare(`
    SELECT risk_label AS name, COUNT(*) AS value
    FROM wang_assessments GROUP BY risk_level ORDER BY risk_level
  `).all();

  return {
    cards: { productCount, userCount, messageCount, categoryCount, favoriteCount, assessmentCount },
    categoryDist, riskDist, registerTrend, topProducts, intentDist, assessmentDist,
    llmMode: wangLlmConfig.apiKey ? 'remote' : 'local'
  };
}

/* ------------------------------ AI 客服 ------------------------------ */
async function wangHandleAiChat(req, res, body, user) {
  const question = String(body.question || '').trim();
  if (!question) return wangFail(res, 400, '请输入咨询内容');
  if (question.length > 500) return wangFail(res, 400, '咨询内容请控制在 500 字以内');

  const result = await wangAsk(question, body.history);
  const nickname = user ? (user.real_name || user.username) : '访客';
  wangDb.prepare(`
    INSERT INTO wang_messages (user_id, nickname, question, answer, intent, source, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(user ? user.id : null, nickname, question, result.answer, result.intent, result.source, wangNow());

  wangOk(res, {
    answer: result.answer,
    intent: result.intent,
    source: result.source,
    mode: result.source === 'llm' ? '大模型在线' : '本地知识库'
  });
}

/* ------------------------------ API 路由 ------------------------------ */
async function wangHandleApi(req, res, url) {
  const p = url.pathname;
  const method = req.method;

  if (method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS'
    });
    return res.end();
  }

  let body = {};
  if (method === 'POST' || method === 'PUT') {
    try {
      body = await wangReadBody(req);
    } catch (e) {
      return wangFail(res, 400, e.message || '请求体解析失败');
    }
  }

  /* ---------- 公共接口 ---------- */
  if (p === '/api/health' && method === 'GET') {
    return wangOk(res, { status: 'ok', time: wangNow(), db: 'sqlite' });
  }

  if (p === '/api/captcha' && method === 'GET') {
    return wangOk(res, wangCreateCaptcha());
  }

  if (p === '/api/categories' && method === 'GET') {
    const rows = wangDb.prepare(`
      SELECT c.*, COUNT(p.id) AS product_count
      FROM wang_categories c LEFT JOIN wang_products p ON p.category_id = c.id AND p.status = 1
      GROUP BY c.id ORDER BY c.sort
    `).all();
    return wangOk(res, rows);
  }

  if (p === '/api/products' && method === 'GET') {
    return wangOk(res, wangQueryProducts(url.searchParams));
  }

  const detailMatch = p.match(/^\/api\/products\/(\d+)$/);
  if (detailMatch && method === 'GET') {
    const row = wangDb.prepare(`${wangProductSelect} WHERE p.id = ? AND p.status = 1`).get(Number(detailMatch[1]));
    if (!row) return wangFail(res, 404, '产品不存在或已下架', 404);
    wangDb.prepare('UPDATE wang_products SET sales = sales + 1 WHERE id = ?').run(row.id);
    return wangOk(res, wangMapProduct(row));
  }

  const relatedMatch = p.match(/^\/api\/products\/(\d+)\/related$/);
  if (relatedMatch && method === 'GET') {
    const current = wangDb.prepare('SELECT category_id FROM wang_products WHERE id = ?').get(Number(relatedMatch[1]));
    if (!current) return wangOk(res, []);
    const rows = wangDb.prepare(`${wangProductSelect}
      WHERE p.status = 1 AND p.id != ? ORDER BY (p.category_id = ?) DESC, p.sales DESC LIMIT 3`)
      .all(Number(relatedMatch[1]), current.category_id);
    return wangOk(res, rows.map(wangMapProduct));
  }

  if (p === '/api/search' && method === 'GET') {
    const kw = (url.searchParams.get('kw') || '').trim();
    const { page, size, offset } = wangParsePaging(url, 6);
    if (!kw) return wangOk(res, { kw, productTotal: 0, productList: [], newsList: [] });
    const like = `%${kw}%`;
    const productTotal = wangDb.prepare(`
      SELECT COUNT(*) AS n FROM wang_products p JOIN wang_categories c ON c.id = p.category_id
      WHERE p.status = 1 AND (p.name LIKE ? OR p.summary LIKE ? OR p.tags LIKE ? OR c.name LIKE ?)
    `).get(like, like, like, like).n;
    const productList = wangDb.prepare(`${wangProductSelect}
      WHERE p.status = 1 AND (p.name LIKE ? OR p.summary LIKE ? OR p.tags LIKE ? OR c.name LIKE ?)
      ORDER BY p.featured DESC, p.sales DESC LIMIT ? OFFSET ?`)
      .all(like, like, like, like, size, offset).map(wangMapProduct);
    const newsList = wangDb.prepare(`
      SELECT id, title, category, image, summary, published_at FROM wang_news
      WHERE title LIKE ? OR summary LIKE ? OR content LIKE ?
      ORDER BY published_at DESC LIMIT 6
    `).all(like, like, like);
    return wangOk(res, { kw, productTotal, productList, newsList, page, size });
  }

  if (p === '/api/news' && method === 'GET') {
    const { page, size, offset } = wangParsePaging(url, 6);
    const total = wangDb.prepare('SELECT COUNT(*) AS n FROM wang_news').get().n;
    const list = wangDb.prepare(`
      SELECT id, title, category, image, summary, published_at, views FROM wang_news
      ORDER BY published_at DESC LIMIT ? OFFSET ?
    `).all(size, offset);
    return wangOk(res, { total, page, size, totalPages: Math.ceil(total / size) || 1, list });
  }

  const newsMatch = p.match(/^\/api\/news\/(\d+)$/);
  if (newsMatch && method === 'GET') {
    const row = wangDb.prepare('SELECT * FROM wang_news WHERE id = ?').get(Number(newsMatch[1]));
    if (!row) return wangFail(res, 404, '资讯不存在', 404);
    wangDb.prepare('UPDATE wang_news SET views = views + 1 WHERE id = ?').run(row.id);
    return wangOk(res, row);
  }

  if (p === '/api/rates' && method === 'GET') {
    const rows = wangDb.prepare('SELECT * FROM wang_rates ORDER BY id').all();
    return wangOk(res, {
      deposit: rows.filter((r) => r.type === 'deposit'),
      loan: rows.filter((r) => r.type === 'loan'),
      updatedAt: rows.length ? rows[0].updated_at : wangNow().slice(0, 10)
    });
  }

  if (p === '/api/branches' && method === 'GET') {
    const { page, size, offset } = wangParsePaging(url, 6);
    const city = (url.searchParams.get('city') || '').trim();
    const kw = (url.searchParams.get('kw') || '').trim();
    const where = ['1 = 1'];
    const args = [];
    if (city && city !== 'all') { where.push('city = ?'); args.push(city); }
    if (kw) { where.push('(name LIKE ? OR district LIKE ? OR address LIKE ?)'); args.push(`%${kw}%`, `%${kw}%`, `%${kw}%`); }
    const whereSql = `WHERE ${where.join(' AND ')}`;
    const total = wangDb.prepare(`SELECT COUNT(*) AS n FROM wang_branches ${whereSql}`).get(...args).n;
    const list = wangDb.prepare(`SELECT * FROM wang_branches ${whereSql} ORDER BY id LIMIT ? OFFSET ?`).all(...args, size, offset);
    const cities = wangDb.prepare('SELECT DISTINCT city FROM wang_branches ORDER BY id').all().map((r) => r.city);
    return wangOk(res, { total, page, size, totalPages: Math.ceil(total / size) || 1, list, cities });
  }

  if (p === '/api/stats/public' && method === 'GET') {
    return wangOk(res, {
      productCount: wangDb.prepare('SELECT COUNT(*) AS n FROM wang_products WHERE status = 1').get().n,
      branchCount: wangDb.prepare('SELECT COUNT(*) AS n FROM wang_branches').get().n,
      userCount: wangDb.prepare("SELECT COUNT(*) AS n FROM wang_users WHERE role = 'user'").get().n,
      messageCount: wangDb.prepare('SELECT COUNT(*) AS n FROM wang_messages').get().n,
      cityCount: wangDb.prepare('SELECT COUNT(DISTINCT city) AS n FROM wang_branches').get().n,
      llmMode: wangLlmConfig.apiKey ? 'remote' : 'local',
      llmModel: wangLlmConfig.apiKey ? wangLlmConfig.model : ''
    });
  }

  if (p === '/api/risk/assess' && method === 'POST') {
    const answers = Array.isArray(body.answers) ? body.answers.map((n) => Number(n)) : [];
    if (answers.length !== 6 || answers.some((n) => !Number.isInteger(n) || n < 1 || n > 4)) {
      return wangFail(res, 400, '请完成全部 6 道测评题');
    }
    const user = wangGetUser(req);
    const result = wangRiskAssess(answers);
    const nickname = user ? (user.real_name || user.username) : '访客';
    wangDb.prepare(`
      INSERT INTO wang_assessments (user_id, nickname, score, risk_level, risk_label, answers, top_product_id, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      user ? user.id : null, nickname, result.score, result.risk_level, result.risk_label,
      JSON.stringify(answers), result.recommendations[0] ? result.recommendations[0].id : null, wangNow()
    );
    return wangOk(res, { ...result, saved: !!user, assessed_at: wangNow() }, '测评完成');
  }

  if (p === '/api/risk/history' && method === 'GET') {
    const user = wangRequireLogin(req, res);
    if (!user) return;
    const rows = wangDb.prepare(`
      SELECT id, score, risk_level, risk_label, created_at FROM wang_assessments
      WHERE user_id = ? ORDER BY id DESC LIMIT 8
    `).all(user.id).reverse();
    return wangOk(res, rows);
  }

  if (p === '/api/risk/latest' && method === 'GET') {
    const user = wangRequireLogin(req, res);
    if (!user) return;
    const row = wangDb.prepare(`
      SELECT id, score, risk_level, risk_label, created_at FROM wang_assessments
      WHERE user_id = ? ORDER BY id DESC LIMIT 1
    `).get(user.id);
    return wangOk(res, row || null);
  }

  if (p === '/api/ai/chat' && method === 'POST') {
    const ip = req.socket.remoteAddress || 'unknown';
    if (!wangRateLimit(`ai:${ip}`, 30, 60000)) return wangFail(res, 429, '提问过于频繁，请稍后再试', 429);
    return wangHandleAiChat(req, res, body, wangGetUser(req));
  }

  /* ---------- 注册 / 登录 ---------- */
  if (p === '/api/user/register' && method === 'POST') {
    const username = String(body.username || '').trim();
    const password = String(body.password || '');
    const realName = String(body.realName || '').trim();
    const phone = String(body.phone || '').trim();
    const email = String(body.email || '').trim();

    if (!/^[A-Za-z][A-Za-z0-9_]{3,19}$/.test(username)) return wangFail(res, 400, '用户名需以字母开头，4-20 位字母、数字或下划线');
    if (!/^(?=.*[A-Za-z])(?=.*\d)[\S]{8,20}$/.test(password)) return wangFail(res, 400, '密码需为 8-20 位，且同时包含字母与数字');
    if (!/^1[3-9]\d{9}$/.test(phone)) return wangFail(res, 400, '请输入正确的 11 位手机号');
    if (email && !/^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(email)) return wangFail(res, 400, '邮箱格式不正确');
    if (!wangCheckCaptcha(body.captchaId, body.captcha)) return wangFail(res, 400, '图形验证码错误或已过期');
    if (wangDb.prepare('SELECT id FROM wang_users WHERE username = ?').get(username)) return wangFail(res, 409, '用户名已被注册');

    const { salt, hash } = wangHashPassword(password);
    const info = wangDb.prepare(`
      INSERT INTO wang_users (username, password_hash, salt, real_name, phone, email, role, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, 'user', 1, ?)
    `).run(username, hash, salt, realName || username, phone, email, wangNow());
    const token = wangCreateSession(Number(info.lastInsertRowid));
    return wangOk(res, {
      token,
      user: { id: Number(info.lastInsertRowid), username, real_name: realName || username, phone, email, role: 'user' }
    }, '注册成功');
  }

  /* ---------- 管理员注册（邀请码） ---------- */
  if (p === '/api/admin/register' && method === 'POST') {
    const ip = req.socket.remoteAddress || 'unknown';
    if (!wangRateLimit(`admin-register:${ip}`, 5, 10 * 60 * 1000)) {
      return wangFail(res, 429, '注册尝试过于频繁，请稍后再试', 429);
    }
    if (!wangAdminInviteCode) {
      return wangFail(res, 503, '管理员注册未启用：请在 .env 中配置 ADMIN_INVITE_CODE');
    }

    const inviteCode = String(body.inviteCode || '').trim();
    if (!wangSafeEqual(inviteCode, wangAdminInviteCode)) {
      return wangFail(res, 403, '邀请码错误，请联系项目负责人', 403);
    }

    const username = String(body.username || '').trim();
    const password = String(body.password || '');
    const realName = String(body.realName || '').trim();
    const phone = String(body.phone || '').trim();
    const email = String(body.email || '').trim();

    if (!/^[A-Za-z][A-Za-z0-9_]{3,19}$/.test(username)) return wangFail(res, 400, '用户名需以字母开头，4-20 位字母、数字或下划线');
    if (!/^(?=.*[A-Za-z])(?=.*\d)\S{8,20}$/.test(password)) return wangFail(res, 400, '密码需为 8-20 位，且同时包含字母与数字');
    if (!realName) return wangFail(res, 400, '请填写管理员姓名');
    if (!/^1[3-9]\d{9}$/.test(phone)) return wangFail(res, 400, '请输入正确的 11 位手机号');
    if (email && !/^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(email)) return wangFail(res, 400, '邮箱格式不正确');
    if (!wangCheckCaptcha(body.captchaId, body.captcha)) return wangFail(res, 400, '图形验证码错误或已过期');
    if (wangDb.prepare('SELECT id FROM wang_users WHERE username = ?').get(username)) return wangFail(res, 409, '用户名已被注册');

    const { salt, hash } = wangHashPassword(password);
    const info = wangDb.prepare(`
      INSERT INTO wang_users (username, password_hash, salt, real_name, phone, email, role, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, 'admin', 1, ?)
    `).run(username, hash, salt, realName, phone, email, wangNow());
    const token = wangCreateSession(Number(info.lastInsertRowid));
    return wangOk(res, {
      token,
      user: {
        id: Number(info.lastInsertRowid), username, real_name: realName,
        phone, email, role: 'admin', created_at: wangNow()
      }
    }, '管理员注册成功');
  }

  if (p === '/api/user/login' && method === 'POST') {
    const ip = req.socket.remoteAddress || 'unknown';
    if (!wangRateLimit(`login:${ip}`, 10, 60000)) return wangFail(res, 429, '登录尝试过于频繁，请稍后再试', 429);

    const username = String(body.username || '').trim();
    const password = String(body.password || '');
    if (!username || !password) return wangFail(res, 400, '请输入用户名与密码');
    if (!wangCheckCaptcha(body.captchaId, body.captcha)) return wangFail(res, 400, '图形验证码错误或已过期');

    const row = wangDb.prepare('SELECT * FROM wang_users WHERE username = ?').get(username);
    if (!row || !wangVerifyPassword(password, row.salt, row.password_hash)) {
      return wangFail(res, 401, '用户名或密码错误', 401);
    }
    if (row.status !== 1) return wangFail(res, 403, '该账号已被禁用，请联系管理员', 403);

    wangDb.prepare('UPDATE wang_users SET last_login = ? WHERE id = ?').run(wangNow(), row.id);
    const token = wangCreateSession(row.id);
    return wangOk(res, {
      token,
      user: {
        id: row.id, username: row.username, real_name: row.real_name,
        phone: row.phone, email: row.email, role: row.role, created_at: row.created_at
      }
    }, '登录成功');
  }

  if (p === '/api/user/logout' && method === 'POST') {
    const token = wangGetToken(req);
    if (token) wangDb.prepare('DELETE FROM wang_sessions WHERE token = ?').run(token);
    return wangOk(res, null, '已退出登录');
  }

  if (p === '/api/user/me' && method === 'GET') {
    const user = wangRequireLogin(req, res);
    if (!user) return;
    const favCount = wangDb.prepare('SELECT COUNT(*) AS n FROM wang_favorites WHERE user_id = ?').get(user.id).n;
    const msgCount = wangDb.prepare('SELECT COUNT(*) AS n FROM wang_messages WHERE user_id = ?').get(user.id).n;
    return wangOk(res, { ...user, favoriteCount: favCount, messageCount: msgCount });
  }

  if (p === '/api/user/profile' && method === 'PUT') {
    const user = wangRequireLogin(req, res);
    if (!user) return;
    const realName = String(body.real_name || '').trim().slice(0, 20);
    const phone = String(body.phone || '').trim();
    const email = String(body.email || '').trim();
    if (!realName) return wangFail(res, 400, '姓名不能为空');
    if (!/^1[3-9]\d{9}$/.test(phone)) return wangFail(res, 400, '请输入正确的 11 位手机号');
    if (email && !/^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(email)) return wangFail(res, 400, '邮箱格式不正确');
    wangDb.prepare('UPDATE wang_users SET real_name = ?, phone = ?, email = ? WHERE id = ?')
      .run(realName, phone, email, user.id);
    return wangOk(res, { ...user, real_name: realName, phone, email }, '资料已更新');
  }

  if (p === '/api/user/password' && method === 'PUT') {
    const user = wangRequireLogin(req, res);
    if (!user) return;
    const oldPassword = String(body.oldPassword || '');
    const newPassword = String(body.newPassword || '');
    const row = wangDb.prepare('SELECT salt, password_hash FROM wang_users WHERE id = ?').get(user.id);
    if (!wangVerifyPassword(oldPassword, row.salt, row.password_hash)) return wangFail(res, 400, '原密码不正确');
    if (!/^(?=.*[A-Za-z])(?=.*\d)[\S]{8,20}$/.test(newPassword)) return wangFail(res, 400, '新密码需为 8-20 位，且同时包含字母与数字');
    if (oldPassword === newPassword) return wangFail(res, 400, '新密码不能与原密码相同');
    const { salt, hash } = wangHashPassword(newPassword);
    wangDb.prepare('UPDATE wang_users SET salt = ?, password_hash = ? WHERE id = ?').run(salt, hash, user.id);
    wangDb.prepare('DELETE FROM wang_sessions WHERE user_id = ?').run(user.id);
    return wangOk(res, null, '密码已修改，请重新登录');
  }

  if (p === '/api/user/favorites' && method === 'GET') {
    const user = wangRequireLogin(req, res);
    if (!user) return;
    const rows = wangDb.prepare(`${wangProductSelect}
      JOIN wang_favorites f ON f.product_id = p.id
      WHERE f.user_id = ? ORDER BY f.created_at DESC
    `).all(user.id);
    return wangOk(res, rows.map(wangMapProduct));
  }

  if (p === '/api/user/favorites' && method === 'POST') {
    const user = wangRequireLogin(req, res);
    if (!user) return;
    const productId = Number(body.productId);
    if (!productId) return wangFail(res, 400, '缺少产品编号');
    if (!wangDb.prepare('SELECT id FROM wang_products WHERE id = ?').get(productId)) return wangFail(res, 404, '产品不存在', 404);
    const exists = wangDb.prepare('SELECT id FROM wang_favorites WHERE user_id = ? AND product_id = ?').get(user.id, productId);
    if (exists) {
      wangDb.prepare('DELETE FROM wang_favorites WHERE id = ?').run(exists.id);
      return wangOk(res, { favorited: false }, '已取消收藏');
    }
    wangDb.prepare('INSERT INTO wang_favorites (user_id, product_id, created_at) VALUES (?, ?, ?)')
      .run(user.id, productId, wangNow());
    return wangOk(res, { favorited: true }, '收藏成功');
  }

  const favMatch = p.match(/^\/api\/user\/favorites\/(\d+)$/);
  if (favMatch && method === 'DELETE') {
    const user = wangRequireLogin(req, res);
    if (!user) return;
    wangDb.prepare('DELETE FROM wang_favorites WHERE user_id = ? AND product_id = ?').run(user.id, Number(favMatch[1]));
    return wangOk(res, null, '已取消收藏');
  }

  if (p === '/api/user/messages' && method === 'GET') {
    const user = wangRequireLogin(req, res);
    if (!user) return;
    const rows = wangDb.prepare(`
      SELECT id, question, answer, intent, source, created_at FROM wang_messages
      WHERE user_id = ? ORDER BY id DESC LIMIT 10
    `).all(user.id);
    return wangOk(res, rows);
  }

  if (p === '/api/user/overview' && method === 'GET') {
    const user = wangRequireLogin(req, res);
    if (!user) return;
    const seed = user.id * 137;
    const deposit = 20000 + (seed % 9) * 15000;
    const wealth = 8000 + (seed % 7) * 9000;
    const points = 320 + (seed % 11) * 45;
    return wangOk(res, {
      deposit, wealth, profit: Math.round(wealth * 0.031), points,
      level: points > 700 ? '金穗贵宾客户' : '金穗成长客户',
      lastLogin: wangNow()
    });
  }

  /* ---------- 后台管理接口（统一校验 token + admin 角色） ---------- */
  if (p.startsWith('/api/admin/')) {
    const admin = wangRequireAdmin(req, res);
    if (!admin) return;

    if (p === '/api/admin/stats/overview' && method === 'GET') {
      return wangOk(res, wangAdminStats());
    }

    if (p === '/api/admin/products' && method === 'GET') {
      const { page, size, offset } = wangParsePaging(url, 8);
      const kw = (url.searchParams.get('kw') || '').trim();
      const status = url.searchParams.get('status');
      const categoryId = url.searchParams.get('category');
      const where = ['1 = 1'];
      const args = [];
      if (kw) { where.push('(p.name LIKE ? OR p.code LIKE ?)'); args.push(`%${kw}%`, `%${kw}%`); }
      if (status === '0' || status === '1') { where.push('p.status = ?'); args.push(Number(status)); }
      if (categoryId && /^\d+$/.test(categoryId)) { where.push('p.category_id = ?'); args.push(Number(categoryId)); }
      const whereSql = `WHERE ${where.join(' AND ')}`;
      const total = wangDb.prepare(`SELECT COUNT(*) AS n FROM wang_products p ${whereSql}`).get(...args).n;
      const rows = wangDb.prepare(`${wangProductSelect} ${whereSql} ORDER BY p.id DESC LIMIT ? OFFSET ?`).all(...args, size, offset);
      return wangOk(res, { total, page, size, totalPages: Math.ceil(total / size) || 1, list: rows.map(wangMapProduct) });
    }

    if (p === '/api/admin/products' && method === 'POST') {
      const requireFields = ['name', 'code', 'category_id', 'summary'];
      const missing = requireFields.find((f) => !String(body[f] || '').trim());
      if (missing) return wangFail(res, 400, `字段 ${missing} 不能为空`);
      if (!/^\d+$/.test(String(body.category_id))) return wangFail(res, 400, '分类不合法');
      if (!wangDb.prepare('SELECT id FROM wang_categories WHERE id = ?').get(Number(body.category_id))) return wangFail(res, 400, '分类不存在');
      if (wangDb.prepare('SELECT id FROM wang_products WHERE code = ?').get(String(body.code).trim())) return wangFail(res, 409, '产品编号已存在');
      const info = wangDb.prepare(`
        INSERT INTO wang_products
        (category_id, name, code, subtitle, image, tags, benchmark, term_days, min_amount, risk_level,
         annual_rate, status, featured, sales, summary, description, features, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        Number(body.category_id), String(body.name).trim(), String(body.code).trim(),
        String(body.subtitle || ''), String(body.image || 'images/product-wealth.jpg'),
        String(body.tags || ''), String(body.benchmark || ''), Number(body.term_days) || 0,
        Number(body.min_amount) || 0, Math.min(5, Math.max(1, Number(body.risk_level) || 1)),
        Number(body.annual_rate) || 0, Number(body.status) === 0 ? 0 : 1, Number(body.featured) ? 1 : 0,
        Number(body.sales) || 0, String(body.summary || ''), String(body.description || body.summary || ''),
        JSON.stringify(Array.isArray(body.features) ? body.features : []), wangNow()
      );
      const row = wangDb.prepare(`${wangProductSelect} WHERE p.id = ?`).get(Number(info.lastInsertRowid));
      return wangOk(res, wangMapProduct(row), '新增成功');
    }

    const adminProductMatch = p.match(/^\/api\/admin\/products\/(\d+)$/);
    if (adminProductMatch && method === 'PUT') {
      const id = Number(adminProductMatch[1]);
      const row = wangDb.prepare('SELECT * FROM wang_products WHERE id = ?').get(id);
      if (!row) return wangFail(res, 404, '产品不存在', 404);
      const next = {
        category_id: Number(body.category_id) || row.category_id,
        name: String(body.name || row.name).trim(),
        code: String(body.code || row.code).trim(),
        subtitle: String(body.subtitle ?? row.subtitle),
        image: String(body.image || row.image),
        tags: String(body.tags ?? row.tags),
        benchmark: String(body.benchmark ?? row.benchmark),
        term_days: body.term_days === undefined ? row.term_days : Number(body.term_days) || 0,
        min_amount: body.min_amount === undefined ? row.min_amount : Number(body.min_amount) || 0,
        risk_level: body.risk_level === undefined ? row.risk_level : Math.min(5, Math.max(1, Number(body.risk_level) || 1)),
        annual_rate: body.annual_rate === undefined ? row.annual_rate : Number(body.annual_rate) || 0,
        status: body.status === undefined ? row.status : (Number(body.status) === 0 ? 0 : 1),
        featured: body.featured === undefined ? row.featured : (Number(body.featured) ? 1 : 0),
        sales: body.sales === undefined ? row.sales : Number(body.sales) || 0,
        summary: String(body.summary ?? row.summary),
        description: String(body.description ?? row.description),
        features: JSON.stringify(Array.isArray(body.features) ? body.features : JSON.parse(row.features || '[]'))
      };
      const dup = wangDb.prepare('SELECT id FROM wang_products WHERE code = ? AND id != ?').get(next.code, id);
      if (dup) return wangFail(res, 409, '产品编号已被占用');
      wangDb.prepare(`
        UPDATE wang_products SET category_id = ?, name = ?, code = ?, subtitle = ?, image = ?, tags = ?,
          benchmark = ?, term_days = ?, min_amount = ?, risk_level = ?, annual_rate = ?, status = ?,
          featured = ?, sales = ?, summary = ?, description = ?, features = ? WHERE id = ?
      `).run(next.category_id, next.name, next.code, next.subtitle, next.image, next.tags, next.benchmark,
        next.term_days, next.min_amount, next.risk_level, next.annual_rate, next.status, next.featured,
        next.sales, next.summary, next.description, next.features, id);
      const updated = wangDb.prepare(`${wangProductSelect} WHERE p.id = ?`).get(id);
      return wangOk(res, wangMapProduct(updated), '保存成功');
    }

    if (adminProductMatch && method === 'DELETE') {
      const id = Number(adminProductMatch[1]);
      const info = wangDb.prepare('DELETE FROM wang_products WHERE id = ?').run(id);
      if (!info.changes) return wangFail(res, 404, '产品不存在', 404);
      return wangOk(res, null, '删除成功');
    }

    if (p === '/api/admin/categories' && method === 'GET') {
      const { page, size, offset } = wangParsePaging(url, 8);
      const kw = (url.searchParams.get('kw') || '').trim();
      const where = kw ? 'WHERE c.name LIKE ? OR c.slug LIKE ?' : '';
      const args = kw ? [`%${kw}%`, `%${kw}%`] : [];
      const total = wangDb.prepare(`SELECT COUNT(*) AS n FROM wang_categories c ${where}`).get(...args).n;
      const list = wangDb.prepare(`
        SELECT c.*, (SELECT COUNT(*) FROM wang_products p WHERE p.category_id = c.id) AS product_count
        FROM wang_categories c ${where} ORDER BY c.sort, c.id LIMIT ? OFFSET ?
      `).all(...args, size, offset);
      return wangOk(res, { total, page, size, totalPages: Math.ceil(total / size) || 1, list });
    }

    if (p === '/api/admin/categories' && method === 'POST') {
      const name = String(body.name || '').trim();
      const slug = String(body.slug || '').trim();
      if (!name || !slug) return wangFail(res, 400, '分类名称与标识不能为空');
      if (!/^[a-z][a-z0-9-]{2,19}$/.test(slug)) return wangFail(res, 400, '分类标识需为小写字母开头的 3-20 位英文');
      if (wangDb.prepare('SELECT id FROM wang_categories WHERE name = ? OR slug = ?').get(name, slug)) return wangFail(res, 409, '分类名称或标识已存在');
      const info = wangDb.prepare('INSERT INTO wang_categories (name, slug, icon, description, sort) VALUES (?, ?, ?, ?, ?)')
        .run(name, slug, String(body.icon || 'icon-chart'), String(body.description || ''), Number(body.sort) || 99);
      return wangOk(res, { id: Number(info.lastInsertRowid) }, '新增成功');
    }

    const adminCategoryMatch = p.match(/^\/api\/admin\/categories\/(\d+)$/);
    if (adminCategoryMatch && method === 'PUT') {
      const id = Number(adminCategoryMatch[1]);
      const row = wangDb.prepare('SELECT * FROM wang_categories WHERE id = ?').get(id);
      if (!row) return wangFail(res, 404, '分类不存在', 404);
      const name = String(body.name || row.name).trim();
      const slug = String(body.slug || row.slug).trim();
      if (wangDb.prepare('SELECT id FROM wang_categories WHERE (name = ? OR slug = ?) AND id != ?').get(name, slug, id)) {
        return wangFail(res, 409, '分类名称或标识已存在');
      }
      wangDb.prepare('UPDATE wang_categories SET name = ?, slug = ?, icon = ?, description = ?, sort = ? WHERE id = ?')
        .run(name, slug, String(body.icon ?? row.icon), String(body.description ?? row.description),
          body.sort === undefined ? row.sort : Number(body.sort) || 99, id);
      return wangOk(res, null, '保存成功');
    }

    if (adminCategoryMatch && method === 'DELETE') {
      const id = Number(adminCategoryMatch[1]);
      const used = wangDb.prepare('SELECT COUNT(*) AS n FROM wang_products WHERE category_id = ?').get(id).n;
      if (used > 0) return wangFail(res, 400, `该分类下仍有 ${used} 个产品，无法删除`);
      wangDb.prepare('DELETE FROM wang_categories WHERE id = ?').run(id);
      return wangOk(res, null, '删除成功');
    }

    if (p === '/api/admin/users' && method === 'GET') {
      const { page, size, offset } = wangParsePaging(url, 8);
      const kw = (url.searchParams.get('kw') || '').trim();
      const where = kw ? 'WHERE username LIKE ? OR real_name LIKE ? OR phone LIKE ?' : '';
      const args = kw ? [`%${kw}%`, `%${kw}%`, `%${kw}%`] : [];
      const total = wangDb.prepare(`SELECT COUNT(*) AS n FROM wang_users ${where}`).get(...args).n;
      const list = wangDb.prepare(`
        SELECT id, username, real_name, phone, email, role, status, created_at, last_login
        FROM wang_users ${where} ORDER BY id ASC LIMIT ? OFFSET ?
      `).all(...args, size, offset);
      return wangOk(res, { total, page, size, totalPages: Math.ceil(total / size) || 1, list });
    }

    if (p === '/api/admin/users' && method === 'POST') {
      const username = String(body.username || '').trim();
      const password = String(body.password || '');
      const realName = String(body.real_name || '').trim();
      const phone = String(body.phone || '').trim();
      const email = String(body.email || '').trim();
      const role = body.role === 'admin' ? 'admin' : 'user';
      const status = Number(body.status) === 0 ? 0 : 1;
      if (!/^[A-Za-z][A-Za-z0-9_]{3,19}$/.test(username)) return wangFail(res, 400, '用户名需以字母开头，4-20 位字母、数字或下划线');
      if (!/^(?=.*[A-Za-z])(?=.*\d)\S{8,20}$/.test(password)) return wangFail(res, 400, '密码需为 8-20 位，且同时包含字母与数字');
      if (!realName) return wangFail(res, 400, '姓名不能为空');
      if (!/^1[3-9]\d{9}$/.test(phone)) return wangFail(res, 400, '请输入正确的 11 位手机号');
      if (email && !/^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(email)) return wangFail(res, 400, '邮箱格式不正确');
      if (wangDb.prepare('SELECT id FROM wang_users WHERE username = ?').get(username)) return wangFail(res, 409, '用户名已被注册');
      const { salt, hash } = wangHashPassword(password);
      const info = wangDb.prepare(`
        INSERT INTO wang_users (username, password_hash, salt, real_name, phone, email, role, status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(username, hash, salt, realName, phone, email, role, status, wangNow());
      return wangOk(res, { id: Number(info.lastInsertRowid) }, '用户新增成功');
    }

    const adminUserMatch = p.match(/^\/api\/admin\/users\/(\d+)$/);
    if (adminUserMatch && method === 'PUT') {
      const id = Number(adminUserMatch[1]);
      const row = wangDb.prepare('SELECT * FROM wang_users WHERE id = ?').get(id);
      if (!row) return wangFail(res, 404, '用户不存在', 404);
      const realName = String(body.real_name ?? row.real_name).trim() || row.real_name;
      const phone = String(body.phone ?? row.phone).trim();
      const email = String(body.email ?? row.email).trim();
      if (phone && !/^1[3-9]\d{9}$/.test(phone)) return wangFail(res, 400, '手机号格式不正确');
      if (email && !/^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(email)) return wangFail(res, 400, '邮箱格式不正确');
      let role = row.role;
      if (body.role === 'admin' || body.role === 'user') {
        if (row.role === 'admin' && body.role === 'user' && row.id === admin.id) return wangFail(res, 400, '不能取消当前登录管理员的管理权限');
        role = body.role;
      }
      let status = body.status === undefined ? row.status : (Number(body.status) === 0 ? 0 : 1);
      if (row.id === admin.id && status === 0) return wangFail(res, 400, '不能禁用当前登录账号');
      wangDb.prepare('UPDATE wang_users SET real_name = ?, phone = ?, email = ?, role = ?, status = ? WHERE id = ?')
        .run(realName, phone, email, role, status, id);
      if (status === 0) wangDb.prepare('DELETE FROM wang_sessions WHERE user_id = ?').run(id);
      return wangOk(res, null, '保存成功');
    }

    if (adminUserMatch && method === 'DELETE') {
      const id = Number(adminUserMatch[1]);
      if (id === admin.id) return wangFail(res, 400, '不能删除当前登录账号');
      const row = wangDb.prepare('SELECT role FROM wang_users WHERE id = ?').get(id);
      if (!row) return wangFail(res, 404, '用户不存在', 404);
      if (row.role === 'admin') return wangFail(res, 400, '不能删除管理员账号');
      wangDb.prepare('DELETE FROM wang_users WHERE id = ?').run(id);
      return wangOk(res, null, '删除成功');
    }

    if (p === '/api/admin/messages' && method === 'GET') {
      const { page, size, offset } = wangParsePaging(url, 8);
      const kw = (url.searchParams.get('kw') || '').trim();
      const where = kw ? 'WHERE question LIKE ? OR answer LIKE ? OR nickname LIKE ? OR intent LIKE ?' : '';
      const args = kw ? [`%${kw}%`, `%${kw}%`, `%${kw}%`, `%${kw}%`] : [];
      const total = wangDb.prepare(`SELECT COUNT(*) AS n FROM wang_messages ${where}`).get(...args).n;
      const list = wangDb.prepare(`
        SELECT * FROM wang_messages ${where} ORDER BY id DESC LIMIT ? OFFSET ?
      `).all(...args, size, offset);
      return wangOk(res, { total, page, size, totalPages: Math.ceil(total / size) || 1, list });
    }

    if (p === '/api/admin/messages' && method === 'POST') {
      const nickname = String(body.nickname || '').trim() || '管理员补录';
      const question = String(body.question || '').trim();
      const answer = String(body.answer || '').trim();
      const intent = String(body.intent || '').trim() || '综合咨询';
      if (!question || !answer) return wangFail(res, 400, '问题与回答不能为空');
      const info = wangDb.prepare(`
        INSERT INTO wang_messages (user_id, nickname, question, answer, intent, source, created_at)
        VALUES (NULL, ?, ?, ?, ?, 'manual', ?)
      `).run(nickname, question, answer, intent, wangNow());
      return wangOk(res, { id: Number(info.lastInsertRowid) }, '记录已新增');
    }

    const adminMessageMatch = p.match(/^\/api\/admin\/messages\/(\d+)$/);
    if (adminMessageMatch && method === 'PUT') {
      const id = Number(adminMessageMatch[1]);
      const row = wangDb.prepare('SELECT * FROM wang_messages WHERE id = ?').get(id);
      if (!row) return wangFail(res, 404, '记录不存在', 404);
      const nickname = String(body.nickname ?? row.nickname).trim() || row.nickname;
      const question = String(body.question ?? row.question).trim();
      const answer = String(body.answer ?? row.answer).trim();
      const intent = String(body.intent ?? row.intent).trim() || row.intent;
      if (!question || !answer) return wangFail(res, 400, '问题与回答不能为空');
      wangDb.prepare('UPDATE wang_messages SET nickname = ?, question = ?, answer = ?, intent = ? WHERE id = ?')
        .run(nickname, question, answer, intent, id);
      return wangOk(res, null, '记录已保存');
    }

    if (adminMessageMatch && method === 'DELETE') {
      const info = wangDb.prepare('DELETE FROM wang_messages WHERE id = ?').run(Number(adminMessageMatch[1]));
      if (!info.changes) return wangFail(res, 404, '记录不存在', 404);
      return wangOk(res, null, '删除成功');
    }

    return wangFail(res, 404, '接口不存在', 404);
  }

  return wangFail(res, 404, '接口不存在', 404);
}

/* ------------------------------ 静态资源 ------------------------------ */
const wangMime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.mp4': 'video/mp4',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.sql': 'text/plain; charset=utf-8',
  '.pdf': 'application/pdf',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
};

function wangServeStatic(req, res, url) {
  let pathname = decodeURIComponent(url.pathname);
  if (pathname === '/') pathname = '/index.html';
  if (pathname.endsWith('/')) pathname += 'index.html';

  // 禁止访问后端源码、数据库与隐藏文件
  const lower = pathname.toLowerCase();
  if (lower.includes('..') || lower.startsWith('/backend/') || lower.includes('/.git') ||
      lower.endsWith('.db') || lower.endsWith('.db-wal') || lower.endsWith('.db-shm') ||
      lower.startsWith('/.uploads/')) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('403 Forbidden');
  }

  const filePath = path.join(wangRoot, pathname);
  if (!filePath.startsWith(wangRoot)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('403 Forbidden');
  }
  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end('<h1>404 页面不存在</h1><p><a href="/index.html">返回首页</a></p>');
    }
    const ext = path.extname(filePath).toLowerCase();
    const type = wangMime[ext] || 'application/octet-stream';
    const cache = ext === '.html' ? 'no-cache' : 'public, max-age=3600';
    res.writeHead(200, {
      'Content-Type': type,
      'Cache-Control': cache,
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'SAMEORIGIN',
      'Referrer-Policy': 'strict-origin-when-cross-origin'
    });
    fs.createReadStream(filePath).pipe(res);
  });
}

/* ------------------------------ 启动服务 ------------------------------ */
const wangServer = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (url.pathname.startsWith('/api/')) {
    wangHandleApi(req, res, url).catch((e) => {
      console.error('[api error]', e);
      wangSendError(res);
    });
  } else {
    wangServeStatic(req, res, url);
  }
});

function wangSendError(res) {
  if (res.headersSent) return res.end();
  wangFail(res, 500, '服务器内部错误，请稍后再试', 500);
}

wangServer.listen(wangPort, () => {
  console.log('==============================================');
  console.log('  中国农业银行主题网站（课程演示项目）');
  console.log(`  本地访问：http://localhost:${wangPort}`);
  console.log(`  后台入口：http://localhost:${wangPort}/admin/login.html`);
  console.log(`  LLM 模式：${wangLlmConfig.apiKey ? '远程大模型已配置' : '本地知识库（未配置 LLM_API_KEY）'}`);
  console.log('==============================================');
});
