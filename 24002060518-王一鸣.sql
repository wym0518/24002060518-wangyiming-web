-- ============================================================
-- 中国农业银行主题网站 数据库导出（SQLite）
-- 姓名：王一鸣    学号：24002060518    时间：2026-12-07
-- 说明：本文件包含建表语句、索引与全部测试数据，可直接重建数据库。
-- 重建：sqlite3 backend/wang.db < 24002060518-王一鸣.sql
-- ============================================================
PRAGMA foreign_keys = OFF;
BEGIN TRANSACTION;
CREATE TABLE wang_branches (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  name     TEXT    NOT NULL,
  city     TEXT    NOT NULL,
  district TEXT    NOT NULL,
  address  TEXT    NOT NULL,
  phone    TEXT    NOT NULL,
  hours    TEXT    NOT NULL,
  type     TEXT    NOT NULL DEFAULT '综合网点'
);
INSERT INTO "wang_branches" VALUES(1,'农行大连高新园区支行','大连','高新园区','大连市高新园区软件园路 18 号','0411-8888-1001','周一至周五 09:00-17:00','综合网点');
INSERT INTO "wang_branches" VALUES(2,'农行大连中山广场支行','大连','中山区','大连市中山区中山广场 6 号','0411-8888-1002','周一至周六 09:00-17:30','综合网点');
INSERT INTO "wang_branches" VALUES(3,'农行大连开发区支行','大连','金普新区','大连市金普新区金马路 128 号','0411-8888-1003','周一至周五 09:00-17:00','综合网点');
INSERT INTO "wang_branches" VALUES(4,'农行北京金融街支行','北京','西城区','北京市西城区金融大街 9 号','010-6688-2001','周一至周五 09:00-17:00','综合网点');
INSERT INTO "wang_branches" VALUES(5,'农行上海陆家嘴支行','上海','浦东新区','上海市浦东新区陆家嘴环路 1000 号','021-5888-3001','周一至周五 09:00-17:00','综合网点');
INSERT INTO "wang_branches" VALUES(6,'农行广州天河支行','广州','天河区','广州市天河区体育西路 103 号','020-8388-4001','周一至周六 09:00-17:00','综合网点');
INSERT INTO "wang_branches" VALUES(7,'农行深圳福田支行','深圳','福田区','深圳市福田区深南大道 4001 号','0755-8388-5001','周一至周五 09:00-17:00','综合网点');
INSERT INTO "wang_branches" VALUES(8,'农行成都锦江支行','成都','锦江区','成都市锦江区红星路三段 1 号','028-8688-6001','周一至周五 09:00-17:00','综合网点');
INSERT INTO "wang_branches" VALUES(9,'农行杭州西湖支行','杭州','西湖区','杭州市西湖区文三路 90 号','0571-8688-7001','周一至周六 09:00-17:00','综合网点');
INSERT INTO "wang_branches" VALUES(10,'农行武汉江汉支行','武汉','江汉区','武汉市江汉区建设大道 568 号','027-8588-8001','周一至周五 09:00-17:00','综合网点');
INSERT INTO "wang_branches" VALUES(11,'农行西安高新支行','西安','雁塔区','西安市雁塔区科技路 48 号','029-8888-9001','周一至周五 09:00-17:00','综合网点');
INSERT INTO "wang_branches" VALUES(12,'农行青岛崂山支行','青岛','崂山区','青岛市崂山区香港东路 195 号','0532-8888-0001','周一至周五 09:00-17:00','综合网点');
CREATE TABLE wang_categories (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT    NOT NULL UNIQUE,
  slug        TEXT    NOT NULL UNIQUE,
  icon        TEXT    NOT NULL DEFAULT '',
  description TEXT    NOT NULL DEFAULT '',
  sort        INTEGER NOT NULL DEFAULT 0
);
INSERT INTO "wang_categories" VALUES(1,'储蓄存款','savings','icon-vault','安全稳健的存款产品，本息有保障',1);
INSERT INTO "wang_categories" VALUES(2,'理财产品','wealth','icon-chart','覆盖稳健到进取的多层次净值型理财',2);
INSERT INTO "wang_categories" VALUES(3,'贷款服务','loan','icon-loan','服务个人消费、经营与乡村产业融资',3);
INSERT INTO "wang_categories" VALUES(4,'信用卡','card','icon-card','金穗信用卡，覆盖出行、消费与商旅权益',4);
INSERT INTO "wang_categories" VALUES(5,'乡村振兴','rural','icon-field','面向县域乡村的专属金融产品与服务',5);
CREATE TABLE wang_favorites (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  created_at TEXT    NOT NULL,
  UNIQUE (user_id, product_id),
  FOREIGN KEY (user_id)    REFERENCES wang_users(id)    ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES wang_products(id) ON DELETE CASCADE
);
INSERT INTO "wang_favorites" VALUES(1,2,1,'2026-12-02 15:35:40');
INSERT INTO "wang_favorites" VALUES(2,2,4,'2026-12-03 15:35:40');
INSERT INTO "wang_favorites" VALUES(3,2,8,'2026-12-04 15:35:40');
INSERT INTO "wang_favorites" VALUES(4,3,2,'2026-12-03 15:35:40');
INSERT INTO "wang_favorites" VALUES(5,3,6,'2026-12-05 15:35:40');
INSERT INTO "wang_favorites" VALUES(6,4,11,'2026-12-04 15:35:40');
INSERT INTO "wang_favorites" VALUES(7,5,9,'2026-12-05 15:35:40');
INSERT INTO "wang_favorites" VALUES(8,6,14,'2026-12-06 15:35:40');
CREATE TABLE wang_messages (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER,
  nickname   TEXT    NOT NULL DEFAULT '访客',
  question   TEXT    NOT NULL,
  answer     TEXT    NOT NULL,
  intent     TEXT    NOT NULL DEFAULT '综合咨询',
  source     TEXT    NOT NULL DEFAULT 'local',
  created_at TEXT    NOT NULL
);
INSERT INTO "wang_messages" VALUES(1,2,'wangyiming','有哪些适合短期闲置资金的低风险理财？','可以关注现金管理类产品「农银安心·天天利」（R1，T+1 赎回）以及「农银稳健·90 天持有」（R2，90 天最短持有期）。前者流动性更好，后者收益空间相对更高。','产品推荐','local','2026-12-03 15:35:40');
INSERT INTO "wang_messages" VALUES(2,3,'zhaolei','惠农 e 贷最高能贷多少？需要抵押吗？','「惠农 e 贷」最高额度 30 万元，属于纯信用贷款，无需抵押。可通过手机银行全流程线上申请，随借随还、按日计息。','贷款咨询','local','2026-12-04 15:35:40');
INSERT INTO "wang_messages" VALUES(3,2,'wangyiming','现在一年期存款利率是多少？','根据最新挂牌利率，一年期整存整取年利率为 1.10%。具体执行利率以当地网点公示为准，可在「利率工具」页面查看完整利率表。','利率查询','local','2026-12-05 15:35:40');
INSERT INTO "wang_messages" VALUES(4,5,'lina','信用卡消费后最晚什么时候还款？','金穗信用卡最长可享受 56 天免息期，具体还款日以账单日与账单显示为准。建议开通自动还款，避免因遗忘产生利息。','信用卡','local','2026-12-05 15:35:40');
INSERT INTO "wang_messages" VALUES(5,6,'chenhao','网点周末营业吗？','多数综合网点周六营业、周日休息，具体营业时间可在「网点查询」页面按城市筛选查看，建议办理前电话确认。','网点服务','local','2026-12-06 15:35:40');
INSERT INTO "wang_messages" VALUES(6,7,'zhoumin','乡村振兴主题理财投向哪些领域？','「农银同心·乡村振兴」重点投向高标准农田、农产品加工、乡村文旅等涉农领域，起购金额 1000 元，风险等级 R2，适合稳健型客户。','产品推荐','local','2026-12-06 15:35:40');
INSERT INTO "wang_messages" VALUES(7,3,'zhaolei','如何开通手机银行？','您可携带本人有效身份证件与银行卡前往任一网点开通，也可在手机应用商店下载农行手机银行客户端后按提示自助注册。','业务指引','local','2026-12-07 15:35:40');
INSERT INTO "wang_messages" VALUES(8,5,'lina','推荐一款适合父母养老的稳健产品','建议优先考虑存款类与 R1—R2 风险的理财产品。例如「安心存·整存整取」本息有保障，「农银匠心·固收增强」以债券为底仓、波动相对可控。请结合长辈的风险承受能力与资金使用计划选择。','产品推荐','local','2026-12-07 15:35:40');
CREATE TABLE wang_news (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  title        TEXT NOT NULL,
  category     TEXT NOT NULL,
  image        TEXT NOT NULL DEFAULT '',
  summary      TEXT NOT NULL DEFAULT '',
  content      TEXT NOT NULL DEFAULT '',
  published_at TEXT NOT NULL,
  views        INTEGER NOT NULL DEFAULT 0
);
INSERT INTO "wang_news" VALUES(1,'金融活水润泽沃野：农行县域贷款余额稳步增长','乡村振兴','images/news-rural.jpg','农行持续加大县域信贷投放，支持高标准农田、特色产业与新型农业经营主体发展。','今年以来，农行围绕乡村全面振兴持续优化金融供给，县域贷款投放保持稳步增长。通过“惠农 e 贷”等线上产品，农户足不出户即可获得生产经营资金支持。下一阶段，农行将继续完善县域服务网络，让金融服务更贴合农业生产节奏。','2026-11-28',1286);
INSERT INTO "wang_news" VALUES(2,'绿色金融再提速：风光电项目获专项授信支持','绿色金融','images/news-green.jpg','聚焦清洁能源与农业绿色转型，农行推出多项绿色信贷与绿色理财方案。','在“双碳”目标引领下，农行持续完善绿色金融产品体系，为风电、光伏、生态农业等项目提供中长期资金支持。同时，绿色主题理财产品受到稳健型客户关注，资金投向更加透明。','2026-11-25',964);
INSERT INTO "wang_news" VALUES(3,'营业网点适老化改造完成，服务体验再升级','客户服务','images/news-service.jpg','全国多地网点完成适老化改造，增设爱心窗口、无障碍通道与大字版服务指南。','为提升老年客户服务体验，农行持续推进网点适老化改造。改造后的网点配备爱心专座、老花镜、轮椅与大字版业务指南，并安排专人引导。手机银行同步上线“大字版”，让数字金融更有温度。','2026-11-21',738);
INSERT INTO "wang_news" VALUES(4,'智慧农行：AI 客服上线，常见问题秒级响应','数字金融','images/hero-digital.jpg','新一代智能客服覆盖产品咨询、利率查询、业务指引等场景，7×24 小时在线。','农行智能客服依托大模型与知识库检索能力，能够理解客户自然语言提问并给出办理指引。对于复杂问题，系统可一键转接人工客服，形成“智能 + 人工”的协同服务模式。','2026-11-18',1542);
INSERT INTO "wang_news" VALUES(5,'金穗信用卡推出乡村振兴主题权益','信用卡','images/product-card.jpg','新增农资采购、乡村文旅等场景优惠，县域客户用卡体验进一步提升。','金穗信用卡乡村振兴版围绕县域消费场景升级权益体系，客户在指定农资商户、乡村文旅景区消费可享满减优惠。后续还将拓展农产品电商场景，让优惠触达更多乡村用户。','2026-11-12',612);
INSERT INTO "wang_news" VALUES(6,'农行发布 2026 年四季度理财产品配置建议','理财产品','images/product-wealth.jpg','建议稳健型客户以固收类产品为底仓，适度配置短持有期产品以兼顾流动性。','结合四季度市场环境，农行理财建议客户坚持长期投资、价值投资理念，根据自身风险承受能力做好资产配置。对于短期闲置资金，可关注现金管理类产品；中长期资金可适度配置固收增强型产品。','2026-11-06',1035);
CREATE TABLE wang_products (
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
INSERT INTO "wang_products" VALUES(1,1,'金穗定活通','ABC-SV-1001','一次存入，灵活支取','images/product-wealth.jpg','随存随取,低门槛','0.95%',0,100,1,0.95,1,1,18620,'兼顾活期便利与定期收益的储蓄产品，支持随时支取，适合日常备用金管理。','金穗定活通是一款兼具流动性与收益性的储蓄存款产品。客户一次存入后，可在需要时随时支取，未支取部分按约定利率计息。产品起存金额低、办理渠道多，可通过网点、手机银行与网上银行办理。存款本息受《存款保险条例》保护。','["随存随取，资金调度灵活","起存金额 100 元，门槛低","本息受存款保险保障","支持网点与电子渠道办理"]','-28.0');
INSERT INTO "wang_products" VALUES(2,1,'安心存·整存整取','ABC-SV-1002','期限灵活，利率上浮','images/hero-digital.jpg','整存整取,稳健','1.50%',1095,50,1,1.5,1,1,24310,'3 年期整存整取储蓄存款，利率较基准上浮，适合中长期闲置资金。','安心存·整存整取面向追求稳健收益的客户，提供三个月至五年多个期限选择。存款到期自动转存，可在手机银行一键查询收益。提前支取按活期利率计息，建议合理规划资金期限。','["期限多样，最长 5 年","到期自动转存","存款保险保障","线上线下一体化办理"]','-26.0');
INSERT INTO "wang_products" VALUES(3,1,'大额存单 2026 年第 18 期','ABC-SV-1003','20 万起存，利率更优','images/product-wealth.jpg','大额存单,可转让','1.90%',730,200000,1,1.9,1,0,5320,'20 万元起存的记账式大额存单，支持转让，适合大额稳健资金配置。','本期大额存单为 2 年期固定利率产品，起存金额 20 万元，额度有限。产品支持在手机银行进行存单转让，兼顾收益与流动性。付息方式为到期一次性还本付息，纳入存款保险保障范围。','["20 万元起存","支持线上转让","固定利率，收益确定","存款保险保障"]','-20.0');
INSERT INTO "wang_products" VALUES(4,2,'农银安心·天天利','ABC-WM-2001','现金管理，日日计息','images/product-wealth.jpg','低风险,现金管理','2.05%',0,1000,1,2.05,1,1,48210,'现金管理类理财产品，T+1 赎回，适合短期资金增值与流动性管理。','农银安心·天天利为现金管理类净值型理财产品，主要投资于货币市场工具与高等级信用债。产品每日计算收益，支持工作日快速赎回，单日快赎额度 1 万元，适合作为活期资金的升级替代方案。','["R1 低风险","T+1 赎回到账","1 元起购，门槛低","每日披露万份收益"]','-18.0');
INSERT INTO "wang_products" VALUES(5,2,'农银匠心·固收增强','ABC-WM-2002','固收打底，稳中求进','images/hero-digital.jpg','中低风险,固收+','3.15%',365,10000,2,3.15,1,1,26870,'以高等级债券为底仓，适度配置权益资产增强收益，1 年期持有。','农银匠心·固收增强采用“固收打底 + 多资产增强”策略，债券资产占比不低于 80%，通过可转债、红利策略等增强收益弹性。产品设 365 天最短持有期，适合风险承受能力稳健的客户中长期配置。','["R2 中低风险","80% 以上配置债券","365 天最短持有期","专业投研团队管理"]','-15.0');
INSERT INTO "wang_products" VALUES(6,2,'农银进取·均衡配置','ABC-WM-2003','多元资产，长期增值','images/hero-city.jpg','中风险,混合策略','4.20%',540,10000,3,4.2,1,0,12450,'股债均衡配置的混合类理财产品，追求中长期资本增值。','农银进取·均衡配置通过大类资产配置模型动态调整股债比例，权益类资产占比 20%—60%。产品适合能够承受一定净值波动的客户，建议持有周期 18 个月以上，以平滑短期市场波动。','["R3 中风险","股债动态配置","18 个月持有体验更佳","定期披露运作报告"]','-12.0');
INSERT INTO "wang_products" VALUES(7,2,'农银同心·乡村振兴','ABC-WM-2004','普惠理财，助力乡村','images/news-rural.jpg','乡村振兴,普惠','3.35%',270,1000,2,3.35,1,1,19780,'面向县域客户发行的普惠型理财产品，部分收益用于支持乡村产业项目。','农银同心·乡村振兴是农行服务县域的普惠理财品牌，产品资金重点投向涉农领域优质资产。起购金额 1000 元，期限 270 天，兼顾客户收益与乡村产业支持，是“金融活水润泽沃野”的生动实践。','["1000 元起购","重点投向涉农资产","R2 中低风险","服务乡村振兴战略"]','-10.0');
INSERT INTO "wang_products" VALUES(8,2,'农银稳健·90 天持有','ABC-WM-2005','短期限，稳收益','images/product-wealth.jpg','短持有期,稳健','2.75%',90,1000,2,2.75,1,0,31560,'90 天最短持有期固收类理财，兼顾收益与资金周转。','农银稳健·90 天持有主要投资于中短久期信用债与同业存单，波动相对可控。持有满 90 天后可随时赎回，适合有阶段性闲置资金的客户进行短期配置。','["90 天最短持有期","中短久期策略","1000 元起购","R2 中低风险"]','-8.0');
INSERT INTO "wang_products" VALUES(9,3,'惠农 e 贷','ABC-LN-3001','线上申请，随借随还','images/product-loan.jpg','农户专属,纯信用','3.45%',365,1000,2,3.45,1,1,42860,'面向农户与新型农业经营主体的线上信用贷款，最高额度 30 万元。','惠农 e 贷依托涉农大数据与信用评价模型，为农户、家庭农场、农民合作社等提供线上化融资服务。客户通过手机银行即可完成申请、签约、提款与还款，随借随还、按日计息，有效降低融资成本。','["纯信用、免抵押","最高 30 万元","随借随还，按日计息","全流程线上办理"]','-25.0');
INSERT INTO "wang_products" VALUES(10,3,'网捷贷','ABC-LN-3002','个人消费，快速到账','images/product-card.jpg','消费贷,线上','3.20%',365,5000,2,3.2,1,1,36540,'面向个人客户的线上消费贷款，审批快、到账快，最高 20 万元。','网捷贷是农行个人线上消费贷款产品，基于客户信用状况与金融资产综合授信。客户可全流程线上申请，资金实时到账，支持分期还款与提前还款，适用于装修、教育、旅行等合理消费场景。','["最高 20 万元","线上秒批秒到账","支持分期与提前还款","按日计息更灵活"]','-22.0');
INSERT INTO "wang_products" VALUES(11,3,'个人住房贷款','ABC-LN-3003','安居乐业，长情陪伴','images/hero-city.jpg','住房贷款,长期','3.10%',3600,100000,1,3.1,1,0,8920,'支持首套与改善型住房需求的个人住房按揭贷款，期限最长 30 年。','个人住房贷款面向购买自住住房的个人客户，提供商业贷款与公积金组合贷款服务。客户可在线预约、查询进度，并选择等额本息或等额本金还款方式。具体利率与首付比例以当地政策为准。','["最长 30 年期限","支持组合贷款","等额本息 / 等额本金","线上预约与进度查询"]','-30.0');
INSERT INTO "wang_products" VALUES(12,3,'助业快 e 贷','ABC-LN-3004','经营周转，额度灵活','images/news-service.jpg','经营贷,小微','3.55%',730,10000,2,3.55,1,0,15670,'面向个体工商户与小微企业经营者的经营类贷款，最高 50 万元。','助业快 e 贷结合收单、结算、纳税等经营数据为客户授信，支持循环使用、随借随还。产品面向小微企业与个体工商户，帮助解决进货、备货、设备更新等经营周转需求。','["最高 50 万元","循环额度，随借随还","经营数据授信","支持线上续贷"]','-19.0');
INSERT INTO "wang_products" VALUES(13,4,'金穗信用卡·悦享版','ABC-CC-4001','消费返现，悦享生活','images/product-card.jpg','消费返现,新户礼','免年费',0,0,1,0.0,1,1,23180,'面向年轻客群的消费信用卡，餐饮、购物、观影多场景返现。','金穗信用卡·悦享版主打日常消费权益，覆盖餐饮、商超、影院等高频场景。新客户达标可享开卡礼，绑定手机银行可参与每月主题活动。年费政策以申请页面公示为准。','["消费返现权益","新户开卡礼","最长 56 天免息期","手机银行一键管理"]','-14.0');
INSERT INTO "wang_products" VALUES(14,4,'金穗信用卡·商旅版','ABC-CC-4002','出行无忧，商旅随行','images/hero-city.jpg','商旅,机场贵宾','首年免年费',0,0,1,0.0,1,0,9840,'面向商旅人群的信用卡，提供机场贵宾厅、酒店与出行优惠。','商旅版信用卡为经常出差的客户设计，提供机场贵宾厅、高铁休息室、酒店预订折扣等权益。境外消费可享货币转换费优惠，并配备 24 小时全球紧急支援服务。','["机场贵宾厅权益","酒店预订折扣","境外消费优惠","全球紧急支援"]','-11.0');
INSERT INTO "wang_products" VALUES(15,4,'金穗信用卡·乡村振兴版','ABC-CC-4003','惠农消费，田间好礼','images/news-rural.jpg','惠农,县域消费','免首年年费',0,0,1,0.0,1,0,6720,'面向县域客户的特色信用卡，农资采购与乡村消费享专属优惠。','乡村振兴版信用卡聚焦县域生活场景，在农资采购、乡村文旅、农产品电商等场景提供满减与返现权益。客户可通过手机银行查询附近优惠商户，享受“家门口”的用卡体验。','["农资采购优惠","乡村文旅权益","县域商户满减","线上快速申请"]','-7.0');
INSERT INTO "wang_products" VALUES(16,5,'乡村振兴主题理财','ABC-RR-5001','金融活水，润泽沃野','images/news-rural.jpg','乡村振兴,普惠金融','3.40%',180,1000,2,3.4,1,1,16240,'专项支持乡村产业发展的主题理财，兼顾普惠性与稳健收益。','乡村振兴主题理财产品募集资金重点投向高标准农田建设、农产品加工、乡村文旅等领域。产品期限 180 天，起购金额 1000 元，让县域客户共享乡村产业发展成果。','["支持乡村产业","1000 元起购","R2 中低风险","定期披露投向"]','-9.0');
INSERT INTO "wang_products" VALUES(17,5,'惠农通服务包','ABC-RR-5002','基础金融，触手可及','images/news-green.jpg','惠农通,基础服务','免费',0,0,1,0.0,1,1,21360,'依托惠农通服务点，为县域客户提供小额存取、转账、缴费等基础金融服务。','惠农通服务包整合助农取款、转账汇款、生活缴费、社保查询等服务，覆盖乡镇与行政村。村民无需进城即可办理基础金融业务，是农行延伸县域服务网络的重要载体。','["覆盖乡镇行政村","小额存取与转账","生活缴费一站式","服务点专人指导"]','-5.0');
CREATE TABLE wang_rates (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  type       TEXT    NOT NULL,          -- deposit / loan
  name       TEXT    NOT NULL,
  term       TEXT    NOT NULL,
  rate       REAL    NOT NULL,
  updated_at TEXT    NOT NULL
);
INSERT INTO "wang_rates" VALUES(1,'deposit','活期存款','活期',0.1,'2026-12-07');
INSERT INTO "wang_rates" VALUES(2,'deposit','整存整取','三个月',0.8,'2026-12-07');
INSERT INTO "wang_rates" VALUES(3,'deposit','整存整取','六个月',1.0,'2026-12-07');
INSERT INTO "wang_rates" VALUES(4,'deposit','整存整取','一年',1.1,'2026-12-07');
INSERT INTO "wang_rates" VALUES(5,'deposit','整存整取','二年',1.2,'2026-12-07');
INSERT INTO "wang_rates" VALUES(6,'deposit','整存整取','三年',1.5,'2026-12-07');
INSERT INTO "wang_rates" VALUES(7,'deposit','整存整取','五年',1.55,'2026-12-07');
INSERT INTO "wang_rates" VALUES(8,'deposit','零存整取','一年',0.8,'2026-12-07');
INSERT INTO "wang_rates" VALUES(9,'loan','短期贷款','一年以内（含）',3.1,'2026-12-07');
INSERT INTO "wang_rates" VALUES(10,'loan','中长期贷款','一至五年（含）',3.6,'2026-12-07');
INSERT INTO "wang_rates" VALUES(11,'loan','个人住房贷款','五年以上',3.1,'2026-12-07');
INSERT INTO "wang_rates" VALUES(12,'loan','个人住房公积金贷款','五年以上',2.6,'2026-12-07');
CREATE TABLE wang_sessions (
  token      TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL,
  created_at TEXT    NOT NULL,
  expires_at TEXT    NOT NULL,
  FOREIGN KEY (user_id) REFERENCES wang_users(id) ON DELETE CASCADE
);
CREATE TABLE wang_users (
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
INSERT INTO "wang_users" VALUES(1,'admin','4ff7e26b88bada21999b8c17b14929d0c7bc96d745fd044c810ddcb1a7339e65ca1199d1f378dd8275bf7d41a92d6f17775570a4dad9e9f72661e565ab639fe9','169ccac4fc24456edd3ad8debc4012f1','王一鸣','13800000001','admin@wangdemo.cn','admin',1,'2026-11-07 15:35:39','2026-11-07 15:35:39');
INSERT INTO "wang_users" VALUES(2,'wangyiming','b0e3658a257beefc4051940cf72bf03d687e5aaa4bfc8b63c0145f029a6b11f8572bc8fe257b765c2b1684d02367059ee556d28842e89ff999b6cda53ea25c36','a35085fe38d9cbdcd193827c37daece9','王一鸣','13800000002','wangyiming@wangdemo.cn','user',1,'2026-12-01 15:35:39','2026-12-01 15:35:39');
INSERT INTO "wang_users" VALUES(3,'zhaolei','a069dafea2c03f77f087d7d0ab17438e715d39097a290ce319eef401dc27218caa857b75f05eb63b5359aec1e7ad36ad2c180a1efce60f7b097253af06c08bdf','6fd055eee57031e04ad93b73016a2560','赵磊','13800000003','zhaolei@wangdemo.cn','user',1,'2026-12-02 15:35:40','2026-12-02 15:35:40');
INSERT INTO "wang_users" VALUES(4,'sunyu','e3cb2031a43a67e9a76ba22f2d57541ca7abb025b53f7628723c5ccec01b7000afe99d1338bedffa3ac3fcdbcc59adc08e3c8f6bf9b501b1f5aec6e5e04d40aa','662282643cc9127c45e80ed342fc9bb7','孙宇','13800000004','sunyu@wangdemo.cn','user',1,'2026-12-03 15:35:40','2026-12-03 15:35:40');
INSERT INTO "wang_users" VALUES(5,'lina','d16ca38064bd088b212f22fe21f57171ad75cfda622cd1eedceac3977318b3f8a6a2600c745ebadd16be466347526f57b1c3c2891f42a3b2fcd2daaabdcaa391','80c382cd7808def8d082650c7d8fbcd8','李娜','13800000005','lina@wangdemo.cn','user',1,'2026-12-04 15:35:40','2026-12-04 15:35:40');
INSERT INTO "wang_users" VALUES(6,'chenhao','f6357e19bc1db10471678bed5a732484aa4f224183be623a6ca0ab286f59598ace1f75a3a766172b039bc9d56ec7d2b13d6ce932bed5799520c2369c5f9eca21','92b81ff303ca8b21082e7a85e60245f0','陈浩','13800000006','chenhao@wangdemo.cn','user',0,'2026-12-05 15:35:40','2026-12-05 15:35:40');
INSERT INTO "wang_users" VALUES(7,'zhoumin','8a99be110b4c035303a50f6c8dad41a24a9d87192949c11968976e2f3bf675f0eea9d995eea8d2cc253f600b2badef13accaec80e6250481141a33076924461b','66659609cc0f9097ffad8eb4a72ba019','周敏','13800000007','zhoumin@wangdemo.cn','user',1,'2026-12-06 15:35:40','2026-12-06 15:35:40');
INSERT INTO "wang_users" VALUES(8,'wuxin','bf15e09e8de9b48272e5c47c373c5823fec13a820e1e7f49af5ff4648638761d754f7137352cfade98c8a1f722494033cae046b672b286d8a012c7e1cd9f6237','ea81ecf5cc2a68e31746b45d79b2a35d','吴欣','13800000008','wuxin@wangdemo.cn','user',1,'2026-12-01 15:35:40','2026-12-01 15:35:40');
INSERT INTO "wang_users" VALUES(9,'xujing','0af15ec7335460eb35711f723144d633547ea0b398e06db8801a3197805dbc2519fd9ec92fd1c11e46ed3207bdf88520082a17538f14593daaf8c4a1cd4f4bb5','2868a76a36f536cec736091158449904','徐静','13800000009','xujing@wangdemo.cn','user',1,'2026-12-02 15:35:40','2026-12-02 15:35:40');
INSERT INTO "wang_users" VALUES(10,'hanmei','24397504039a379186d4242e468ba40e9847763d8d7684351be40dc5e85acda2777e62af2120ca10762c767eb1d886897fb0b53fb472d9b2831208f698b9cb8d','246e0ecf51741397b82ccc614715cb32','韩梅','13800000010','hanmei@wangdemo.cn','user',1,'2026-12-02 15:35:40','2026-12-02 15:35:40');
INSERT INTO "wang_users" VALUES(11,'guoqiang','e4ad3fa752e7aa9befff43245468c0fbfa845738e2025d4faec85cd7ceb9dc75a6d4d9884d33d790ec686e3c07188365423bafc6fcb5736d63db39daf2855900','f6943e7ca714871f7982699d449962d6','郭强','13800000011','guoqiang@wangdemo.cn','user',1,'2026-12-03 15:35:40','2026-12-03 15:35:40');
INSERT INTO "wang_users" VALUES(12,'liuyang','f87f71e0486bcd46019f3e62d7b8e2cb129e77077978e27e69948f86103a9165b28db9a947e53e69c2e426e42b501516bafb214835659db1ea4f397ae5b67320','351fc4092f7b47fb46b488ab11cc8645','刘洋','13800000012','liuyang@wangdemo.cn','user',1,'2026-12-04 15:35:40','2026-12-04 15:35:40');
INSERT INTO "wang_users" VALUES(13,'songjia','0ee5a0151ddf2822190f545ea3a53600918134e694d5a2b2ea74c58ef66eef91a6d4e5c0e6e4587c6590aabc1d28ab64c297d3583303b7392da6dd237cf78f8a','94cd7d21ce60d1667060f88dc0fe972c','宋佳','13800000013','songjia@wangdemo.cn','user',1,'2026-12-04 15:35:40','2026-12-04 15:35:40');
INSERT INTO "wang_users" VALUES(14,'tangrui','a57cd946705f95740124f2a26fd46515b05939db44de5125667feb49ab9905e5f3d6561d1f37444e53681abcdbc3b38d7778b5a78bd154e788fa0104e403bf7f','a8fb199a6499c5d6a1b30132a73314a1','唐睿','13800000014','tangrui@wangdemo.cn','user',1,'2026-12-06 15:35:40','2026-12-06 15:35:40');
INSERT INTO "wang_users" VALUES(15,'fengyu','4a181e38f194f05be0cea70fa43952b46112bd34cab58b52cf45a4e42438661006fc6372f0033a5c2b6eed492c432148938a46f080413bd633c5aa46e5deee01','4791b1375129e9008cfcd5d77f839966','冯宇','13800000015','fengyu@wangdemo.cn','user',1,'2026-12-07 15:35:40','2026-12-07 15:35:40');
CREATE INDEX idx_wang_products_category ON wang_products(category_id);
CREATE INDEX idx_wang_products_status   ON wang_products(status);
CREATE INDEX idx_wang_sessions_user     ON wang_sessions(user_id);
CREATE INDEX idx_wang_favorites_user    ON wang_favorites(user_id);
DELETE FROM "sqlite_sequence";
INSERT INTO "sqlite_sequence" VALUES('wang_users',15);
INSERT INTO "sqlite_sequence" VALUES('wang_categories',5);
INSERT INTO "sqlite_sequence" VALUES('wang_products',17);
INSERT INTO "sqlite_sequence" VALUES('wang_news',6);
INSERT INTO "sqlite_sequence" VALUES('wang_rates',12);
INSERT INTO "sqlite_sequence" VALUES('wang_branches',12);
INSERT INTO "sqlite_sequence" VALUES('wang_messages',8);
INSERT INTO "sqlite_sequence" VALUES('wang_favorites',8);
COMMIT;
PRAGMA foreign_keys = ON;
