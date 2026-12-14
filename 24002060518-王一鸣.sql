-- 中国农业银行主题网站 · 数据库导出（建表 + 索引 + 测试数据）
-- 姓名：王一鸣    学号：24002060518    导出时间：2026-12-14
-- 数据库：SQLite 3    后端路径：A（真实后端 + 真实数据库）
-- 使用方式：sqlite3 backend/wang.db < 24002060518-王一鸣.sql

PRAGMA foreign_keys = OFF;
BEGIN TRANSACTION;

-- ===== 按执行顺序删除旧表（便于重复导入） =====
DROP TABLE IF EXISTS wang_sessions;
DROP TABLE IF EXISTS wang_news;
DROP TABLE IF EXISTS wang_branches;
DROP TABLE IF EXISTS wang_rates;
DROP TABLE IF EXISTS wang_assessments;
DROP TABLE IF EXISTS wang_messages;
DROP TABLE IF EXISTS wang_favorites;
DROP TABLE IF EXISTS wang_products;
DROP TABLE IF EXISTS wang_categories;
DROP TABLE IF EXISTS wang_users;

-- ===== 建表语句与索引（来自 backend/schema.sql） =====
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

-- ===== 测试数据（按外键依赖顺序插入） =====

-- wang_users：15 条
INSERT INTO wang_users (id, username, password_hash, salt, real_name, phone, email, role, status, created_at, last_login) VALUES (1, 'admin', '823018377184f5cb12e3dff09c0ef4dec1ee299ddd8880cee9a1e7573c45e0be36f0ce1890196607d996023e52cf50ecb4a918caf1def995256e1f128accb0da', '57d6bfd6813ff108be34c61c22f628ab', '王一鸣', '13800000001', 'admin@wangdemo.cn', 'admin', 1, '2026-11-14 11:05:19', '2026-11-14 11:05:19');
INSERT INTO wang_users (id, username, password_hash, salt, real_name, phone, email, role, status, created_at, last_login) VALUES (2, 'wangyiming', '2cd401dd7ce91320751f14ab4e440a58c4fa2e830d16d46b2938536fa22688b36e8c142d63c2f34d844974a089abdb30551d141333d9981e7ce1ed2536a814b3', '181dd5c1cd620535082ae7ba3e81a7b9', '王一鸣', '13800000002', 'wangyiming@wangdemo.cn', 'user', 1, '2026-12-08 11:05:19', '2026-12-08 11:05:19');
INSERT INTO wang_users (id, username, password_hash, salt, real_name, phone, email, role, status, created_at, last_login) VALUES (3, 'zhaolei', 'f957eb9318ec541e5dc14620101c64d77c4472926cfc336aaa8a0255d4d4b458e0b261d21f670f61f72a10bbf5ecf557f6c7e17291a4501eec2326d1e7903d11', '0ca4d8f3b0e6cc6f34262f901195e6eb', '赵磊', '13800000003', 'zhaolei@wangdemo.cn', 'user', 1, '2026-12-09 11:05:19', '2026-12-09 11:05:19');
INSERT INTO wang_users (id, username, password_hash, salt, real_name, phone, email, role, status, created_at, last_login) VALUES (4, 'sunyu', '03db6bd47a9e47593fdbe4e2c7571e8f06f54f54410743b8c7a091c2e7fd9b03da65986f580e664f496b7565e0a918eeef691e3a5e27f7445c4eeeb3d68f35bb', '339d3b1d70864eee4bb823b31c52d85b', '孙宇', '13800000004', 'sunyu@wangdemo.cn', 'user', 1, '2026-12-10 11:05:19', '2026-12-10 11:05:19');
INSERT INTO wang_users (id, username, password_hash, salt, real_name, phone, email, role, status, created_at, last_login) VALUES (5, 'lina', 'e3fac73e95930222de48f2bdb20781d7d895a264f42d63b5594381b4daa204357f8e5b84f676c1e32ce739b933ef2768d0baae56ecd4361ebc8262af17fb07ff', '744f7157c58363668b5d116a8fa1515a', '李娜', '13800000005', 'lina@wangdemo.cn', 'user', 1, '2026-12-11 11:05:19', '2026-12-11 11:05:19');
INSERT INTO wang_users (id, username, password_hash, salt, real_name, phone, email, role, status, created_at, last_login) VALUES (6, 'chenhao', 'd1900f44db429986ad42983f741525f77b2d8b89bc74bbe63a0f78547f080bda2ea1b4a073ac504e588ec52ee91665bcbba75da8fcb4747329e1fe839fb0d7cc', '11d2607af3a08460fc38d680fc95d00b', '陈浩', '13800000006', 'chenhao@wangdemo.cn', 'user', 0, '2026-12-12 11:05:19', '2026-12-12 11:05:19');
INSERT INTO wang_users (id, username, password_hash, salt, real_name, phone, email, role, status, created_at, last_login) VALUES (7, 'zhoumin', 'fb6db3c3790f83b88dc12b03a1cf9ae1495242ac9c1428d61ba25afbb2ebf7e27062a11a656907cacb40dc2b82476a96651492802b54b35e70a0b9b9f006b3da', '74045b646f67ad305fcdb08250c986de', '周敏', '13800000007', 'zhoumin@wangdemo.cn', 'user', 1, '2026-12-13 11:05:19', '2026-12-13 11:05:19');
INSERT INTO wang_users (id, username, password_hash, salt, real_name, phone, email, role, status, created_at, last_login) VALUES (8, 'wuxin', 'd1df4b26a701d90907d86687309a9d3a3fa7e29250378ded345e8cc2ca774839b90e0653d89cdcbe5b3f46d45398794ca2f61c863cf68a31803de4b796005aad', '388e8e18ba8d6322bcfd18f7549c7e43', '吴欣', '13800000008', 'wuxin@wangdemo.cn', 'user', 1, '2026-12-08 11:05:19', '2026-12-08 11:05:19');
INSERT INTO wang_users (id, username, password_hash, salt, real_name, phone, email, role, status, created_at, last_login) VALUES (9, 'xujing', '9abd43fb07643451e8f3aa8371bfb805c7c8950f72ebb299d2a5567a564a8469423091d6902c9e003f2bd8e134770bd10c5a22e0495f7ba549d3aa5eb9e4142b', 'a01feb6c92ebf8fb1eb8677379bd8631', '徐静', '13800000009', 'xujing@wangdemo.cn', 'user', 1, '2026-12-09 11:05:19', '2026-12-09 11:05:19');
INSERT INTO wang_users (id, username, password_hash, salt, real_name, phone, email, role, status, created_at, last_login) VALUES (10, 'hanmei', '8fb06fc590c35ae7e62d1b745f143b44aadb9c11beae4a173661bebbaa5190b01ee952b45ac8913f9f48e49b12d4d29b079c92dd738223990c65c7e785ec80d7', '847da8fc7bf841057d9f671b59548313', '韩梅', '13800000010', 'hanmei@wangdemo.cn', 'user', 1, '2026-12-09 11:05:19', '2026-12-09 11:05:19');
INSERT INTO wang_users (id, username, password_hash, salt, real_name, phone, email, role, status, created_at, last_login) VALUES (11, 'guoqiang', 'bfe8fc9703a1eaba49e25c4692224d9d86380cf10464d8c07b6f9bf181495d88473e70682e9246bcf58c1ea23fd16062e5ffcab80b030b9230292aef7a9b373c', '393e8b5a381603bc95e1ee8a6a8d8c93', '郭强', '13800000011', 'guoqiang@wangdemo.cn', 'user', 1, '2026-12-10 11:05:19', '2026-12-10 11:05:19');
INSERT INTO wang_users (id, username, password_hash, salt, real_name, phone, email, role, status, created_at, last_login) VALUES (12, 'liuyang', '1d0aef7199c1b0d41020225efe5a86fb66c1bb21adc302751e039833c076c84f9bf088b2312348fe24ac4a5df44812e3e57998caf284e02b61a3ec4221063e37', 'c7848e200c8f5f08278e2adff956195c', '刘洋', '13800000012', 'liuyang@wangdemo.cn', 'user', 1, '2026-12-11 11:05:19', '2026-12-11 11:05:19');
INSERT INTO wang_users (id, username, password_hash, salt, real_name, phone, email, role, status, created_at, last_login) VALUES (13, 'songjia', '9b533eef922ba859088892279666220829cb4bd1d091acdfca26fa4cc79a69b1b63af633f73fa8da7305d07f7f51a12b06eb89c6fb44d137be558c1959d6ee0c', '4b35548d7721a133e4d2884e482a96d9', '宋佳', '13800000013', 'songjia@wangdemo.cn', 'user', 1, '2026-12-11 11:05:19', '2026-12-11 11:05:19');
INSERT INTO wang_users (id, username, password_hash, salt, real_name, phone, email, role, status, created_at, last_login) VALUES (14, 'tangrui', '0d6ba2e88a50fccfb4ddeeadd131315ed3da125c5945ef4f4337b3d5b40fc3ab5f9b40fe73be772f75360b38f5d019494e44524e1fb27c0224838bf975cc9548', '7aaca266fb2e5568106e929fbce4bb90', '唐睿', '13800000014', 'tangrui@wangdemo.cn', 'user', 1, '2026-12-13 11:05:19', '2026-12-13 11:05:19');
INSERT INTO wang_users (id, username, password_hash, salt, real_name, phone, email, role, status, created_at, last_login) VALUES (15, 'fengyu', 'b5bcb578c31c389e280581937ca359875082e402ddff2341daecd3b93df37237716b1c14d1b7d2af4bde4006e8c2ccb5196624e6bb13cf0315bdbf5ce4abb524', '8358af3ccf2dc267d924c1f25d982767', '冯宇', '13800000015', 'fengyu@wangdemo.cn', 'user', 1, '2026-12-14 11:05:19', '2026-12-14 11:05:19');

-- wang_categories：5 条
INSERT INTO wang_categories (id, name, slug, icon, description, sort) VALUES (1, '储蓄存款', 'savings', 'icon-vault', '安全稳健的存款产品，本息有保障', 1);
INSERT INTO wang_categories (id, name, slug, icon, description, sort) VALUES (2, '理财产品', 'wealth', 'icon-chart', '覆盖稳健到进取的多层次净值型理财', 2);
INSERT INTO wang_categories (id, name, slug, icon, description, sort) VALUES (3, '贷款服务', 'loan', 'icon-loan', '服务个人消费、经营与乡村产业融资', 3);
INSERT INTO wang_categories (id, name, slug, icon, description, sort) VALUES (4, '信用卡', 'card', 'icon-card', '金穗信用卡，覆盖出行、消费与商旅权益', 4);
INSERT INTO wang_categories (id, name, slug, icon, description, sort) VALUES (5, '乡村振兴', 'rural', 'icon-field', '面向县域乡村的专属金融产品与服务', 5);

-- wang_products：17 条
INSERT INTO wang_products (id, category_id, name, code, subtitle, image, tags, benchmark, term_days, min_amount, risk_level, annual_rate, status, featured, sales, summary, description, features, created_at) VALUES (1, 1, '金穗定活通', 'ABC-SV-1001', '一次存入，灵活支取', 'images/product-wealth.jpg', '随存随取,低门槛', '0.95%', 0, 100, 1, 0.95, 1, 1, 18620, '兼顾活期便利与定期收益的储蓄产品，支持随时支取，适合日常备用金管理。', '金穗定活通是一款兼具流动性与收益性的储蓄存款产品。客户一次存入后，可在需要时随时支取，未支取部分按约定利率计息。产品起存金额低、办理渠道多，可通过网点、手机银行与网上银行办理。存款本息受《存款保险条例》保护。', '["随存随取，资金调度灵活","起存金额 100 元，门槛低","本息受存款保险保障","支持网点与电子渠道办理"]', '-28.0');
INSERT INTO wang_products (id, category_id, name, code, subtitle, image, tags, benchmark, term_days, min_amount, risk_level, annual_rate, status, featured, sales, summary, description, features, created_at) VALUES (2, 1, '安心存·整存整取', 'ABC-SV-1002', '期限灵活，利率上浮', 'images/hero-digital.jpg', '整存整取,稳健', '1.50%', 1095, 50, 1, 1.5, 1, 1, 24310, '3 年期整存整取储蓄存款，利率较基准上浮，适合中长期闲置资金。', '安心存·整存整取面向追求稳健收益的客户，提供三个月至五年多个期限选择。存款到期自动转存，可在手机银行一键查询收益。提前支取按活期利率计息，建议合理规划资金期限。', '["期限多样，最长 5 年","到期自动转存","存款保险保障","线上线下一体化办理"]', '-26.0');
INSERT INTO wang_products (id, category_id, name, code, subtitle, image, tags, benchmark, term_days, min_amount, risk_level, annual_rate, status, featured, sales, summary, description, features, created_at) VALUES (3, 1, '大额存单 2026 年第 18 期', 'ABC-SV-1003', '20 万起存，利率更优', 'images/product-wealth.jpg', '大额存单,可转让', '1.90%', 730, 200000, 1, 1.9, 1, 0, 5320, '20 万元起存的记账式大额存单，支持转让，适合大额稳健资金配置。', '本期大额存单为 2 年期固定利率产品，起存金额 20 万元，额度有限。产品支持在手机银行进行存单转让，兼顾收益与流动性。付息方式为到期一次性还本付息，纳入存款保险保障范围。', '["20 万元起存","支持线上转让","固定利率，收益确定","存款保险保障"]', '-20.0');
INSERT INTO wang_products (id, category_id, name, code, subtitle, image, tags, benchmark, term_days, min_amount, risk_level, annual_rate, status, featured, sales, summary, description, features, created_at) VALUES (4, 2, '农银安心·天天利', 'ABC-WM-2001', '现金管理，日日计息', 'images/product-wealth.jpg', '低风险,现金管理', '2.05%', 0, 1000, 1, 2.05, 1, 1, 48210, '现金管理类理财产品，T+1 赎回，适合短期资金增值与流动性管理。', '农银安心·天天利为现金管理类净值型理财产品，主要投资于货币市场工具与高等级信用债。产品每日计算收益，支持工作日快速赎回，单日快赎额度 1 万元，适合作为活期资金的升级替代方案。', '["R1 低风险","T+1 赎回到账","1 元起购，门槛低","每日披露万份收益"]', '-18.0');
INSERT INTO wang_products (id, category_id, name, code, subtitle, image, tags, benchmark, term_days, min_amount, risk_level, annual_rate, status, featured, sales, summary, description, features, created_at) VALUES (5, 2, '农银匠心·固收增强', 'ABC-WM-2002', '固收打底，稳中求进', 'images/hero-digital.jpg', '中低风险,固收+', '3.15%', 365, 10000, 2, 3.15, 1, 1, 26870, '以高等级债券为底仓，适度配置权益资产增强收益，1 年期持有。', '农银匠心·固收增强采用“固收打底 + 多资产增强”策略，债券资产占比不低于 80%，通过可转债、红利策略等增强收益弹性。产品设 365 天最短持有期，适合风险承受能力稳健的客户中长期配置。', '["R2 中低风险","80% 以上配置债券","365 天最短持有期","专业投研团队管理"]', '-15.0');
INSERT INTO wang_products (id, category_id, name, code, subtitle, image, tags, benchmark, term_days, min_amount, risk_level, annual_rate, status, featured, sales, summary, description, features, created_at) VALUES (6, 2, '农银进取·均衡配置', 'ABC-WM-2003', '多元资产，长期增值', 'images/hero-city.jpg', '中风险,混合策略', '4.20%', 540, 10000, 3, 4.2, 1, 0, 12450, '股债均衡配置的混合类理财产品，追求中长期资本增值。', '农银进取·均衡配置通过大类资产配置模型动态调整股债比例，权益类资产占比 20%—60%。产品适合能够承受一定净值波动的客户，建议持有周期 18 个月以上，以平滑短期市场波动。', '["R3 中风险","股债动态配置","18 个月持有体验更佳","定期披露运作报告"]', '-12.0');
INSERT INTO wang_products (id, category_id, name, code, subtitle, image, tags, benchmark, term_days, min_amount, risk_level, annual_rate, status, featured, sales, summary, description, features, created_at) VALUES (7, 2, '农银同心·乡村振兴', 'ABC-WM-2004', '普惠理财，助力乡村', 'images/news-rural.jpg', '乡村振兴,普惠', '3.35%', 270, 1000, 2, 3.35, 1, 1, 19780, '面向县域客户发行的普惠型理财产品，部分收益用于支持乡村产业项目。', '农银同心·乡村振兴是农行服务县域的普惠理财品牌，产品资金重点投向涉农领域优质资产。起购金额 1000 元，期限 270 天，兼顾客户收益与乡村产业支持，是“金融活水润泽沃野”的生动实践。', '["1000 元起购","重点投向涉农资产","R2 中低风险","服务乡村振兴战略"]', '-10.0');
INSERT INTO wang_products (id, category_id, name, code, subtitle, image, tags, benchmark, term_days, min_amount, risk_level, annual_rate, status, featured, sales, summary, description, features, created_at) VALUES (8, 2, '农银稳健·90 天持有', 'ABC-WM-2005', '短期限，稳收益', 'images/product-wealth.jpg', '短持有期,稳健', '2.75%', 90, 1000, 2, 2.75, 1, 0, 31560, '90 天最短持有期固收类理财，兼顾收益与资金周转。', '农银稳健·90 天持有主要投资于中短久期信用债与同业存单，波动相对可控。持有满 90 天后可随时赎回，适合有阶段性闲置资金的客户进行短期配置。', '["90 天最短持有期","中短久期策略","1000 元起购","R2 中低风险"]', '-8.0');
INSERT INTO wang_products (id, category_id, name, code, subtitle, image, tags, benchmark, term_days, min_amount, risk_level, annual_rate, status, featured, sales, summary, description, features, created_at) VALUES (9, 3, '惠农 e 贷', 'ABC-LN-3001', '线上申请，随借随还', 'images/product-loan.jpg', '农户专属,纯信用', '3.45%', 365, 1000, 2, 3.45, 1, 1, 42860, '面向农户与新型农业经营主体的线上信用贷款，最高额度 30 万元。', '惠农 e 贷依托涉农大数据与信用评价模型，为农户、家庭农场、农民合作社等提供线上化融资服务。客户通过手机银行即可完成申请、签约、提款与还款，随借随还、按日计息，有效降低融资成本。', '["纯信用、免抵押","最高 30 万元","随借随还，按日计息","全流程线上办理"]', '-25.0');
INSERT INTO wang_products (id, category_id, name, code, subtitle, image, tags, benchmark, term_days, min_amount, risk_level, annual_rate, status, featured, sales, summary, description, features, created_at) VALUES (10, 3, '网捷贷', 'ABC-LN-3002', '个人消费，快速到账', 'images/product-card.jpg', '消费贷,线上', '3.20%', 365, 5000, 2, 3.2, 1, 1, 36540, '面向个人客户的线上消费贷款，审批快、到账快，最高 20 万元。', '网捷贷是农行个人线上消费贷款产品，基于客户信用状况与金融资产综合授信。客户可全流程线上申请，资金实时到账，支持分期还款与提前还款，适用于装修、教育、旅行等合理消费场景。', '["最高 20 万元","线上秒批秒到账","支持分期与提前还款","按日计息更灵活"]', '-22.0');
INSERT INTO wang_products (id, category_id, name, code, subtitle, image, tags, benchmark, term_days, min_amount, risk_level, annual_rate, status, featured, sales, summary, description, features, created_at) VALUES (11, 3, '个人住房贷款', 'ABC-LN-3003', '安居乐业，长情陪伴', 'images/hero-city.jpg', '住房贷款,长期', '3.10%', 3600, 100000, 1, 3.1, 1, 0, 8920, '支持首套与改善型住房需求的个人住房按揭贷款，期限最长 30 年。', '个人住房贷款面向购买自住住房的个人客户，提供商业贷款与公积金组合贷款服务。客户可在线预约、查询进度，并选择等额本息或等额本金还款方式。具体利率与首付比例以当地政策为准。', '["最长 30 年期限","支持组合贷款","等额本息 / 等额本金","线上预约与进度查询"]', '-30.0');
INSERT INTO wang_products (id, category_id, name, code, subtitle, image, tags, benchmark, term_days, min_amount, risk_level, annual_rate, status, featured, sales, summary, description, features, created_at) VALUES (12, 3, '助业快 e 贷', 'ABC-LN-3004', '经营周转，额度灵活', 'images/news-service.jpg', '经营贷,小微', '3.55%', 730, 10000, 2, 3.55, 1, 0, 15670, '面向个体工商户与小微企业经营者的经营类贷款，最高 50 万元。', '助业快 e 贷结合收单、结算、纳税等经营数据为客户授信，支持循环使用、随借随还。产品面向小微企业与个体工商户，帮助解决进货、备货、设备更新等经营周转需求。', '["最高 50 万元","循环额度，随借随还","经营数据授信","支持线上续贷"]', '-19.0');
INSERT INTO wang_products (id, category_id, name, code, subtitle, image, tags, benchmark, term_days, min_amount, risk_level, annual_rate, status, featured, sales, summary, description, features, created_at) VALUES (13, 4, '金穗信用卡·悦享版', 'ABC-CC-4001', '消费返现，悦享生活', 'images/product-card.jpg', '消费返现,新户礼', '免年费', 0, 0, 1, 0, 1, 1, 23180, '面向年轻客群的消费信用卡，餐饮、购物、观影多场景返现。', '金穗信用卡·悦享版主打日常消费权益，覆盖餐饮、商超、影院等高频场景。新客户达标可享开卡礼，绑定手机银行可参与每月主题活动。年费政策以申请页面公示为准。', '["消费返现权益","新户开卡礼","最长 56 天免息期","手机银行一键管理"]', '-14.0');
INSERT INTO wang_products (id, category_id, name, code, subtitle, image, tags, benchmark, term_days, min_amount, risk_level, annual_rate, status, featured, sales, summary, description, features, created_at) VALUES (14, 4, '金穗信用卡·商旅版', 'ABC-CC-4002', '出行无忧，商旅随行', 'images/hero-city.jpg', '商旅,机场贵宾', '首年免年费', 0, 0, 1, 0, 1, 0, 9840, '面向商旅人群的信用卡，提供机场贵宾厅、酒店与出行优惠。', '商旅版信用卡为经常出差的客户设计，提供机场贵宾厅、高铁休息室、酒店预订折扣等权益。境外消费可享货币转换费优惠，并配备 24 小时全球紧急支援服务。', '["机场贵宾厅权益","酒店预订折扣","境外消费优惠","全球紧急支援"]', '-11.0');
INSERT INTO wang_products (id, category_id, name, code, subtitle, image, tags, benchmark, term_days, min_amount, risk_level, annual_rate, status, featured, sales, summary, description, features, created_at) VALUES (15, 4, '金穗信用卡·乡村振兴版', 'ABC-CC-4003', '惠农消费，田间好礼', 'images/news-rural.jpg', '惠农,县域消费', '免首年年费', 0, 0, 1, 0, 1, 0, 6720, '面向县域客户的特色信用卡，农资采购与乡村消费享专属优惠。', '乡村振兴版信用卡聚焦县域生活场景，在农资采购、乡村文旅、农产品电商等场景提供满减与返现权益。客户可通过手机银行查询附近优惠商户，享受“家门口”的用卡体验。', '["农资采购优惠","乡村文旅权益","县域商户满减","线上快速申请"]', '-7.0');
INSERT INTO wang_products (id, category_id, name, code, subtitle, image, tags, benchmark, term_days, min_amount, risk_level, annual_rate, status, featured, sales, summary, description, features, created_at) VALUES (16, 5, '乡村振兴主题理财', 'ABC-RR-5001', '金融活水，润泽沃野', 'images/news-rural.jpg', '乡村振兴,普惠金融', '3.40%', 180, 1000, 2, 3.4, 1, 1, 16240, '专项支持乡村产业发展的主题理财，兼顾普惠性与稳健收益。', '乡村振兴主题理财产品募集资金重点投向高标准农田建设、农产品加工、乡村文旅等领域。产品期限 180 天，起购金额 1000 元，让县域客户共享乡村产业发展成果。', '["支持乡村产业","1000 元起购","R2 中低风险","定期披露投向"]', '-9.0');
INSERT INTO wang_products (id, category_id, name, code, subtitle, image, tags, benchmark, term_days, min_amount, risk_level, annual_rate, status, featured, sales, summary, description, features, created_at) VALUES (17, 5, '惠农通服务包', 'ABC-RR-5002', '基础金融，触手可及', 'images/news-green.jpg', '惠农通,基础服务', '免费', 0, 0, 1, 0, 1, 1, 21360, '依托惠农通服务点，为县域客户提供小额存取、转账、缴费等基础金融服务。', '惠农通服务包整合助农取款、转账汇款、生活缴费、社保查询等服务，覆盖乡镇与行政村。村民无需进城即可办理基础金融业务，是农行延伸县域服务网络的重要载体。', '["覆盖乡镇行政村","小额存取与转账","生活缴费一站式","服务点专人指导"]', '-5.0');

-- wang_favorites：8 条
INSERT INTO wang_favorites (id, user_id, product_id, created_at) VALUES (1, 2, 1, '2026-12-09 11:05:19');
INSERT INTO wang_favorites (id, user_id, product_id, created_at) VALUES (2, 2, 4, '2026-12-10 11:05:19');
INSERT INTO wang_favorites (id, user_id, product_id, created_at) VALUES (3, 2, 8, '2026-12-11 11:05:19');
INSERT INTO wang_favorites (id, user_id, product_id, created_at) VALUES (4, 3, 2, '2026-12-10 11:05:19');
INSERT INTO wang_favorites (id, user_id, product_id, created_at) VALUES (5, 3, 6, '2026-12-12 11:05:19');
INSERT INTO wang_favorites (id, user_id, product_id, created_at) VALUES (6, 4, 11, '2026-12-11 11:05:19');
INSERT INTO wang_favorites (id, user_id, product_id, created_at) VALUES (7, 5, 9, '2026-12-12 11:05:19');
INSERT INTO wang_favorites (id, user_id, product_id, created_at) VALUES (8, 6, 14, '2026-12-13 11:05:19');

-- wang_messages：8 条
INSERT INTO wang_messages (id, user_id, nickname, question, answer, intent, source, created_at) VALUES (1, 2, 'wangyiming', '有哪些适合短期闲置资金的低风险理财？', '可以关注现金管理类产品「农银安心·天天利」（R1，T+1 赎回）以及「农银稳健·90 天持有」（R2，90 天最短持有期）。前者流动性更好，后者收益空间相对更高。', '产品推荐', 'local', '2026-12-10 11:05:19');
INSERT INTO wang_messages (id, user_id, nickname, question, answer, intent, source, created_at) VALUES (2, 3, 'zhaolei', '惠农 e 贷最高能贷多少？需要抵押吗？', '「惠农 e 贷」最高额度 30 万元，属于纯信用贷款，无需抵押。可通过手机银行全流程线上申请，随借随还、按日计息。', '贷款咨询', 'local', '2026-12-11 11:05:19');
INSERT INTO wang_messages (id, user_id, nickname, question, answer, intent, source, created_at) VALUES (3, 2, 'wangyiming', '现在一年期存款利率是多少？', '根据最新挂牌利率，一年期整存整取年利率为 1.10%。具体执行利率以当地网点公示为准，可在「利率工具」页面查看完整利率表。', '利率查询', 'local', '2026-12-12 11:05:19');
INSERT INTO wang_messages (id, user_id, nickname, question, answer, intent, source, created_at) VALUES (4, 5, 'lina', '信用卡消费后最晚什么时候还款？', '金穗信用卡最长可享受 56 天免息期，具体还款日以账单日与账单显示为准。建议开通自动还款，避免因遗忘产生利息。', '信用卡', 'local', '2026-12-12 11:05:19');
INSERT INTO wang_messages (id, user_id, nickname, question, answer, intent, source, created_at) VALUES (5, 6, 'chenhao', '网点周末营业吗？', '多数综合网点周六营业、周日休息，具体营业时间可在「网点查询」页面按城市筛选查看，建议办理前电话确认。', '网点服务', 'local', '2026-12-13 11:05:19');
INSERT INTO wang_messages (id, user_id, nickname, question, answer, intent, source, created_at) VALUES (6, 7, 'zhoumin', '乡村振兴主题理财投向哪些领域？', '「农银同心·乡村振兴」重点投向高标准农田、农产品加工、乡村文旅等涉农领域，起购金额 1000 元，风险等级 R2，适合稳健型客户。', '产品推荐', 'local', '2026-12-13 11:05:19');
INSERT INTO wang_messages (id, user_id, nickname, question, answer, intent, source, created_at) VALUES (7, 3, 'zhaolei', '如何开通手机银行？', '您可携带本人有效身份证件与银行卡前往任一网点开通，也可在手机应用商店下载农行手机银行客户端后按提示自助注册。', '业务指引', 'local', '2026-12-14 11:05:19');
INSERT INTO wang_messages (id, user_id, nickname, question, answer, intent, source, created_at) VALUES (8, 5, 'lina', '推荐一款适合父母养老的稳健产品', '建议优先考虑存款类与 R1—R2 风险的理财产品。例如「安心存·整存整取」本息有保障，「农银匠心·固收增强」以债券为底仓、波动相对可控。请结合长辈的风险承受能力与资金使用计划选择。', '产品推荐', 'local', '2026-12-14 11:05:19');

-- wang_assessments：8 条
INSERT INTO wang_assessments (id, user_id, nickname, score, risk_level, risk_label, answers, top_product_id, created_at) VALUES (1, 2, '王一鸣', 8, 1, 'R1 保守型', '[2,1,2,1,2,2]', 1, '2026-12-02 11:05:19');
INSERT INTO wang_assessments (id, user_id, nickname, score, risk_level, risk_label, answers, top_product_id, created_at) VALUES (2, 2, '王一鸣', 11, 2, 'R2 稳健型', '[2,2,3,2,2,2]', 4, '2026-12-08 11:05:19');
INSERT INTO wang_assessments (id, user_id, nickname, score, risk_level, risk_label, answers, top_product_id, created_at) VALUES (3, 2, '王一鸣', 15, 3, 'R3 进取型', '[3,3,3,3,3,3]', 6, '2026-12-13 11:05:19');
INSERT INTO wang_assessments (id, user_id, nickname, score, risk_level, risk_label, answers, top_product_id, created_at) VALUES (4, 3, '赵磊', 12, 2, 'R2 稳健型', '[2,2,3,2,3,2]', 4, '2026-12-10 11:05:19');
INSERT INTO wang_assessments (id, user_id, nickname, score, risk_level, risk_label, answers, top_product_id, created_at) VALUES (5, 4, '孙宇', 17, 3, 'R3 进取型', '[4,3,4,3,3,4]', 6, '2026-12-11 11:05:19');
INSERT INTO wang_assessments (id, user_id, nickname, score, risk_level, risk_label, answers, top_product_id, created_at) VALUES (6, 5, '李娜', 13, 2, 'R2 稳健型', '[3,2,3,3,2,3]', 5, '2026-12-11 11:05:19');
INSERT INTO wang_assessments (id, user_id, nickname, score, risk_level, risk_label, answers, top_product_id, created_at) VALUES (7, 7, '周敏', 6, 1, 'R1 保守型', '[1,1,2,1,1,1]', 2, '2026-12-12 11:05:19');
INSERT INTO wang_assessments (id, user_id, nickname, score, risk_level, risk_label, answers, top_product_id, created_at) VALUES (8, 8, '吴欣', 15, 3, 'R3 进取型', '[3,4,3,2,3,2]', 7, '2026-12-13 11:05:19');

-- wang_rates：12 条
INSERT INTO wang_rates (id, type, name, term, rate, updated_at) VALUES (1, 'deposit', '活期存款', '活期', 0.1, '2026-12-14');
INSERT INTO wang_rates (id, type, name, term, rate, updated_at) VALUES (2, 'deposit', '整存整取', '三个月', 0.8, '2026-12-14');
INSERT INTO wang_rates (id, type, name, term, rate, updated_at) VALUES (3, 'deposit', '整存整取', '六个月', 1, '2026-12-14');
INSERT INTO wang_rates (id, type, name, term, rate, updated_at) VALUES (4, 'deposit', '整存整取', '一年', 1.1, '2026-12-14');
INSERT INTO wang_rates (id, type, name, term, rate, updated_at) VALUES (5, 'deposit', '整存整取', '二年', 1.2, '2026-12-14');
INSERT INTO wang_rates (id, type, name, term, rate, updated_at) VALUES (6, 'deposit', '整存整取', '三年', 1.5, '2026-12-14');
INSERT INTO wang_rates (id, type, name, term, rate, updated_at) VALUES (7, 'deposit', '整存整取', '五年', 1.55, '2026-12-14');
INSERT INTO wang_rates (id, type, name, term, rate, updated_at) VALUES (8, 'deposit', '零存整取', '一年', 0.8, '2026-12-14');
INSERT INTO wang_rates (id, type, name, term, rate, updated_at) VALUES (9, 'loan', '短期贷款', '一年以内（含）', 3.1, '2026-12-14');
INSERT INTO wang_rates (id, type, name, term, rate, updated_at) VALUES (10, 'loan', '中长期贷款', '一至五年（含）', 3.6, '2026-12-14');
INSERT INTO wang_rates (id, type, name, term, rate, updated_at) VALUES (11, 'loan', '个人住房贷款', '五年以上', 3.1, '2026-12-14');
INSERT INTO wang_rates (id, type, name, term, rate, updated_at) VALUES (12, 'loan', '个人住房公积金贷款', '五年以上', 2.6, '2026-12-14');

-- wang_branches：12 条
INSERT INTO wang_branches (id, name, city, district, address, phone, hours, type) VALUES (1, '农行大连高新园区支行', '大连', '高新园区', '大连市高新园区软件园路 18 号', '0411-8888-1001', '周一至周五 09:00-17:00', '综合网点');
INSERT INTO wang_branches (id, name, city, district, address, phone, hours, type) VALUES (2, '农行大连中山广场支行', '大连', '中山区', '大连市中山区中山广场 6 号', '0411-8888-1002', '周一至周六 09:00-17:30', '综合网点');
INSERT INTO wang_branches (id, name, city, district, address, phone, hours, type) VALUES (3, '农行大连开发区支行', '大连', '金普新区', '大连市金普新区金马路 128 号', '0411-8888-1003', '周一至周五 09:00-17:00', '综合网点');
INSERT INTO wang_branches (id, name, city, district, address, phone, hours, type) VALUES (4, '农行北京金融街支行', '北京', '西城区', '北京市西城区金融大街 9 号', '010-6688-2001', '周一至周五 09:00-17:00', '综合网点');
INSERT INTO wang_branches (id, name, city, district, address, phone, hours, type) VALUES (5, '农行上海陆家嘴支行', '上海', '浦东新区', '上海市浦东新区陆家嘴环路 1000 号', '021-5888-3001', '周一至周五 09:00-17:00', '综合网点');
INSERT INTO wang_branches (id, name, city, district, address, phone, hours, type) VALUES (6, '农行广州天河支行', '广州', '天河区', '广州市天河区体育西路 103 号', '020-8388-4001', '周一至周六 09:00-17:00', '综合网点');
INSERT INTO wang_branches (id, name, city, district, address, phone, hours, type) VALUES (7, '农行深圳福田支行', '深圳', '福田区', '深圳市福田区深南大道 4001 号', '0755-8388-5001', '周一至周五 09:00-17:00', '综合网点');
INSERT INTO wang_branches (id, name, city, district, address, phone, hours, type) VALUES (8, '农行成都锦江支行', '成都', '锦江区', '成都市锦江区红星路三段 1 号', '028-8688-6001', '周一至周五 09:00-17:00', '综合网点');
INSERT INTO wang_branches (id, name, city, district, address, phone, hours, type) VALUES (9, '农行杭州西湖支行', '杭州', '西湖区', '杭州市西湖区文三路 90 号', '0571-8688-7001', '周一至周六 09:00-17:00', '综合网点');
INSERT INTO wang_branches (id, name, city, district, address, phone, hours, type) VALUES (10, '农行武汉江汉支行', '武汉', '江汉区', '武汉市江汉区建设大道 568 号', '027-8588-8001', '周一至周五 09:00-17:00', '综合网点');
INSERT INTO wang_branches (id, name, city, district, address, phone, hours, type) VALUES (11, '农行西安高新支行', '西安', '雁塔区', '西安市雁塔区科技路 48 号', '029-8888-9001', '周一至周五 09:00-17:00', '综合网点');
INSERT INTO wang_branches (id, name, city, district, address, phone, hours, type) VALUES (12, '农行青岛崂山支行', '青岛', '崂山区', '青岛市崂山区香港东路 195 号', '0532-8888-0001', '周一至周五 09:00-17:00', '综合网点');

-- wang_news：6 条
INSERT INTO wang_news (id, title, category, image, summary, content, published_at, views) VALUES (1, '金融活水润泽沃野：农行县域贷款余额稳步增长', '乡村振兴', 'images/news-rural.jpg', '农行持续加大县域信贷投放，支持高标准农田、特色产业与新型农业经营主体发展。', '今年以来，农行围绕乡村全面振兴持续优化金融供给，县域贷款投放保持稳步增长。通过“惠农 e 贷”等线上产品，农户足不出户即可获得生产经营资金支持。下一阶段，农行将继续完善县域服务网络，让金融服务更贴合农业生产节奏。', '2026-11-28', 1286);
INSERT INTO wang_news (id, title, category, image, summary, content, published_at, views) VALUES (2, '绿色金融再提速：风光电项目获专项授信支持', '绿色金融', 'images/news-green.jpg', '聚焦清洁能源与农业绿色转型，农行推出多项绿色信贷与绿色理财方案。', '在“双碳”目标引领下，农行持续完善绿色金融产品体系，为风电、光伏、生态农业等项目提供中长期资金支持。同时，绿色主题理财产品受到稳健型客户关注，资金投向更加透明。', '2026-11-25', 964);
INSERT INTO wang_news (id, title, category, image, summary, content, published_at, views) VALUES (3, '营业网点适老化改造完成，服务体验再升级', '客户服务', 'images/news-service.jpg', '全国多地网点完成适老化改造，增设爱心窗口、无障碍通道与大字版服务指南。', '为提升老年客户服务体验，农行持续推进网点适老化改造。改造后的网点配备爱心专座、老花镜、轮椅与大字版业务指南，并安排专人引导。手机银行同步上线“大字版”，让数字金融更有温度。', '2026-11-21', 738);
INSERT INTO wang_news (id, title, category, image, summary, content, published_at, views) VALUES (4, '智慧农行：AI 客服上线，常见问题秒级响应', '数字金融', 'images/hero-digital.jpg', '新一代智能客服覆盖产品咨询、利率查询、业务指引等场景，7×24 小时在线。', '农行智能客服依托大模型与知识库检索能力，能够理解客户自然语言提问并给出办理指引。对于复杂问题，系统可一键转接人工客服，形成“智能 + 人工”的协同服务模式。', '2026-11-18', 1542);
INSERT INTO wang_news (id, title, category, image, summary, content, published_at, views) VALUES (5, '金穗信用卡推出乡村振兴主题权益', '信用卡', 'images/product-card.jpg', '新增农资采购、乡村文旅等场景优惠，县域客户用卡体验进一步提升。', '金穗信用卡乡村振兴版围绕县域消费场景升级权益体系，客户在指定农资商户、乡村文旅景区消费可享满减优惠。后续还将拓展农产品电商场景，让优惠触达更多乡村用户。', '2026-11-12', 612);
INSERT INTO wang_news (id, title, category, image, summary, content, published_at, views) VALUES (6, '农行发布 2026 年四季度理财产品配置建议', '理财产品', 'images/product-wealth.jpg', '建议稳健型客户以固收类产品为底仓，适度配置短持有期产品以兼顾流动性。', '结合四季度市场环境，农行理财建议客户坚持长期投资、价值投资理念，根据自身风险承受能力做好资产配置。对于短期闲置资金，可关注现金管理类产品；中长期资金可适度配置固收增强型产品。', '2026-11-06', 1035);

-- wang_sessions：0 条
-- （wang_sessions 为动态表，初始无数据）

COMMIT;
PRAGMA foreign_keys = ON;
