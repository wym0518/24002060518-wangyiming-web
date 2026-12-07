-- ============================================================
-- 中国农业银行主题网站 数据库结构（SQLite）
-- 姓名：王一鸣    学号：24002060518    时间：2026-11-20
-- 说明：所有表名均以本人姓氏拼音 wang 开头
-- ============================================================

PRAGMA foreign_keys = ON;

-- 用户表
CREATE TABLE IF NOT EXISTS wang_users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  username      TEXT    NOT NULL UNIQUE,
  password_hash TEXT    NOT NULL,
  salt          TEXT    NOT NULL,
  real_name     TEXT    NOT NULL DEFAULT '',
  phone         TEXT    NOT NULL DEFAULT '',
  email         TEXT    NOT NULL DEFAULT '',
  role          TEXT    NOT NULL DEFAULT 'user',      -- user / admin
  status        INTEGER NOT NULL DEFAULT 1,           -- 1 正常 0 禁用
  created_at    TEXT    NOT NULL,
  last_login    TEXT
);

-- 产品分类表
CREATE TABLE IF NOT EXISTS wang_categories (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT    NOT NULL UNIQUE,
  slug        TEXT    NOT NULL UNIQUE,
  icon        TEXT    NOT NULL DEFAULT '',
  description TEXT    NOT NULL DEFAULT '',
  sort        INTEGER NOT NULL DEFAULT 0
);

-- 产品表（前台列表 / 详情主数据）
CREATE TABLE IF NOT EXISTS wang_products (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  category_id INTEGER NOT NULL,
  name        TEXT    NOT NULL,
  code        TEXT    NOT NULL UNIQUE,
  subtitle    TEXT    NOT NULL DEFAULT '',
  image       TEXT    NOT NULL DEFAULT '',
  tags        TEXT    NOT NULL DEFAULT '',
  benchmark   TEXT    NOT NULL DEFAULT '',
  term_days   INTEGER NOT NULL DEFAULT 0,
  min_amount  INTEGER NOT NULL DEFAULT 0,
  risk_level  INTEGER NOT NULL DEFAULT 1,
  annual_rate REAL    NOT NULL DEFAULT 0,
  status      INTEGER NOT NULL DEFAULT 1,
  featured    INTEGER NOT NULL DEFAULT 0,
  sales       INTEGER NOT NULL DEFAULT 0,
  summary     TEXT    NOT NULL DEFAULT '',
  description TEXT    NOT NULL DEFAULT '',
  features    TEXT    NOT NULL DEFAULT '[]',
  created_at  TEXT    NOT NULL,
  FOREIGN KEY (category_id) REFERENCES wang_categories(id)
);

-- 收藏表
CREATE TABLE IF NOT EXISTS wang_favorites (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  created_at TEXT    NOT NULL,
  UNIQUE (user_id, product_id),
  FOREIGN KEY (user_id)    REFERENCES wang_users(id)    ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES wang_products(id) ON DELETE CASCADE
);

-- 智能客服咨询记录表
CREATE TABLE IF NOT EXISTS wang_messages (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER,
  nickname   TEXT    NOT NULL DEFAULT '访客',
  question   TEXT    NOT NULL,
  answer     TEXT    NOT NULL,
  intent     TEXT    NOT NULL DEFAULT '综合咨询',
  source     TEXT    NOT NULL DEFAULT 'local',
  created_at TEXT    NOT NULL
);

-- 风险测评记录表（智能推荐的数据来源）
CREATE TABLE IF NOT EXISTS wang_assessments (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id        INTEGER,
  nickname       TEXT    NOT NULL DEFAULT '访客',
  score          INTEGER NOT NULL,
  risk_level     INTEGER NOT NULL,
  risk_label     TEXT    NOT NULL,
  answers        TEXT    NOT NULL DEFAULT '[]',
  top_product_id INTEGER,
  created_at     TEXT    NOT NULL,
  FOREIGN KEY (user_id) REFERENCES wang_users(id) ON DELETE CASCADE
);

-- 存贷款利率表
CREATE TABLE IF NOT EXISTS wang_rates (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  type       TEXT    NOT NULL,          -- deposit / loan
  name       TEXT    NOT NULL,
  term       TEXT    NOT NULL,
  rate       REAL    NOT NULL,
  updated_at TEXT    NOT NULL
);

-- 营业网点表
CREATE TABLE IF NOT EXISTS wang_branches (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  name     TEXT    NOT NULL,
  city     TEXT    NOT NULL,
  district TEXT    NOT NULL,
  address  TEXT    NOT NULL,
  phone    TEXT    NOT NULL,
  hours    TEXT    NOT NULL,
  type     TEXT    NOT NULL DEFAULT '综合网点'
);

-- 资讯表
CREATE TABLE IF NOT EXISTS wang_news (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  title        TEXT NOT NULL,
  category     TEXT NOT NULL,
  image        TEXT NOT NULL DEFAULT '',
  summary      TEXT NOT NULL DEFAULT '',
  content      TEXT NOT NULL DEFAULT '',
  published_at TEXT NOT NULL,
  views        INTEGER NOT NULL DEFAULT 0
);

-- 登录会话表（token 持久化，支持刷新保持登录态）
CREATE TABLE IF NOT EXISTS wang_sessions (
  token      TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL,
  created_at TEXT    NOT NULL,
  expires_at TEXT    NOT NULL,
  FOREIGN KEY (user_id) REFERENCES wang_users(id) ON DELETE CASCADE
);

-- 常用索引
CREATE INDEX IF NOT EXISTS idx_wang_products_category ON wang_products(category_id);
CREATE INDEX IF NOT EXISTS idx_wang_products_status   ON wang_products(status);
CREATE INDEX IF NOT EXISTS idx_wang_sessions_user     ON wang_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_wang_favorites_user    ON wang_favorites(user_id);
CREATE INDEX IF NOT EXISTS idx_wang_assessments_user  ON wang_assessments(user_id);
