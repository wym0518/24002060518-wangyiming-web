# 中国农业银行主题网站（课程演示）

> 《高级网页设计 I》三级项目 · 网站设计与实现
> 姓名：王一鸣　学号：24002060518　开发时间：2026-11-18 至 2026-12-14

本项目参考中国农业银行品牌气质与信息架构，**自主设计并实现**一个 PC 端金融主题网站，包含 12 个前台页面、7 个后台管理页面、真实 Node.js 后端与 SQLite 数据库、RESTful 接口、智能客服（LLM）、风险测评与数据可视化仪表盘。**本站为课程教学演示站点，非中国农业银行官方网站，所有业务数据均为教学模拟数据。**

## 一、项目概况

| 项目 | 说明 |
| --- | --- |
| 选题 | 中国农业银行主题网站（自拟题目，原创原型路径） |
| 所选端 | PC 端（1440 设计基准，兼顾 1080/860 宽度优雅降级） |
| 后端路径 | **路径 A：真实后端 + 真实数据库**（Node.js 原生 http + SQLite） |
| 前台页面 | 12 个：首页、列表、详情、搜索、登录、注册、个人中心、关于、AI 客服、利率工具、网点查询、风险测评 |
| 后台页面 | 7 个：登录、邀请码注册、仪表盘、产品、分类、用户、咨询记录 |
| 前端接口 | 45 个（公共 / 用户 28 个 + 后台管理 17 个） |
| 数据库实体 | 11 张表（10 张业务表 + sqlite_sequence），其中 4 个业务实体具备后台管理能力 |
| 视觉素材 | 10 张 AI 生成图片（本地）、自绘 logo、自绘 iconfont（26 个图标） |
| 第三方库 | **无**（未使用任何前端框架、UI 库、CDN） |

## 二、技术架构

```
浏览器（HTML5 + CSS3 + 原生 ES6+）
        │  fetch JSON（统一响应 {code,message,data}）
        ▼
Node.js HTTP 服务（backend/server.js，零第三方依赖）
        │  node:sqlite（真实数据库文件 backend/wang.db）
        ▼
SQLite：wang_users / wang_products / wang_categories /
        wang_messages / wang_favorites / wang_rates /
        wang_branches / wang_news / wang_sessions
```

- **布局**：Flex + Grid，设计变量统一配色、字号、间距与动效曲线。
- **动效**：Canvas 粒子背景、CSS `transition` 交互反馈、`@keyframes` 动画、`IntersectionObserver` 滚动进场。
- **图表**：原生 Canvas 绘制环形图、折线图、柱状图、横向条形图，数据全部来自统计接口。
- **图标**：使用 fontTools 将自绘 SVG 路径编译为 `wangicon.woff2` 本地字体，共 26 个图标。
- **安全**：scrypt 加盐密码哈希、图形验证码、token 会话、后台接口角色校验（401/403）、XSS 转义、路径穿越防护。

## 三、目录结构

```
24002060518-王一鸣-三级项目/
├── index.html / list.html / detail.html / search.html
├── login.html / register.html / profile.html / about.html
├── ai.html / rate.html / branch.html / risk.html
├── admin/                 login.html register.html index.html products.html categories.html users.html messages.html
├── css/                   wangyiming.css  wangadmin.css  wangicon.css
├── js/                    wang-common.js  wang-home.js  ...  wang-admin-*.js
├── images/                hero-*.jpg  product-*.jpg  news-*.jpg  favicon.svg
├── fonts/                 wangicon.woff2  wangicon.woff
├── backend/               server.js  db.js  llm.js  util.js  schema.sql  wang.db
├── screenshots/           页面与佐证截图
├── agents.md              项目开发规则
├── README.md              本文件
├── 24002060518-王一鸣-prompt.md       提示词记录（14 条）
├── 24002060518-王一鸣-interface.md    接口文档
├── 24002060518-王一鸣-database.md     数据库文档
├── 24002060518-王一鸣.sql             数据库导出（含测试数据）
└── 24002060518-王一鸣-项目报告.docx / .pdf
```

## 四、本地运行步骤

1. 环境要求：**Node.js ≥ 22.5**（使用内置 `node:sqlite`，项目零第三方依赖）。
2. 进入项目根目录，启动服务：

   ```bash
   node backend/server.js
   ```

3. 浏览器访问：

   - 前台首页：<http://localhost:5173/index.html>
   - 后台入口：<http://localhost:5173/admin/login.html>
   - 管理员注册：<http://localhost:5173/admin/register.html>（需 `.env` 中的邀请码）

4. 首次启动会自动创建 `backend/wang.db` 并写入建表语句与测试数据。
   如需重置数据库：停止服务，删除 `backend/wang.db` 及其 `-wal/-shm` 文件后重新启动。
5. 自定义端口：`PORT=8080 node backend/server.js`（Windows PowerShell：`$env:PORT=8080; node backend/server.js`）。

### 演示账号

| 角色 | 账号 | 密码 |
| --- | --- | --- |
| 个人客户 | `wangyiming` | `Wang@123456` |
| 管理员 | `admin` | `Admin@123456` |
| 其他演示用户 | `zhaolei` / `sunan` 等 | `User@123456` |

> 登录需输入图形验证码（四位以内加减法）。

### 智能客服大模型配置（可选）

默认使用**本地知识库检索**，无需任何密钥即可完整运行。若需接入大模型，复制 `.env.example` 为 `.env` 并填写密钥（服务启动时自动读取；`.env` 已被 Git 忽略，密钥只存在服务端）：

```bash
# .env 示例（OpenAI 兼容接口，默认可直连硅基流动）
LLM_API_KEY=你的密钥
LLM_BASE_URL=https://api.siliconflow.cn/v1
LLM_MODEL=Qwen/Qwen2.5-7B-Instruct
PORT=5173
ADMIN_INVITE_CODE=你的管理员邀请码
```

未配置或调用失败时自动降级为本地知识库回答，保证演示稳定。

### 后台管理员注册（邀请码）

后台不开放公开注册：`admin/register.html` 必须填写 `.env` 中的 `ADMIN_INVITE_CODE` 才能创建管理员账号，避免任何访客自行注册为管理员。未配置邀请码时接口返回 503，邀请码错误返回 403，同一 IP 10 分钟内最多尝试 5 次；注册成功即返回 `admin` 角色的 token，可直接进入仪表盘。

## 五、主要功能

### 前台

- **首页**：3 屏轮播（自动/手动/指示点进度）、Canvas 粒子背景、真实挂牌利率卡、快捷服务、产品选项卡（接口加载）、数字滚动统计、乡村振兴专题、资讯列表、AI 客服入口。
- **列表页**：分类/风险/期限筛选、关键词过滤、排序、分页、空状态与骨架屏，URL 参数同步。
- **详情页**：URL `id` 传参、四组指标、产品详情/收益说明/风险提示/购买须知选项卡、收藏、预约、相关推荐。
- **搜索页**：产品/资讯双类型结果、搜索历史 localStorage、热门词、资讯全文弹窗。
- **登录 / 注册**：图形验证码、正则校验、密码强度、scrypt 加密、token 登录态保持、登录拦截。
- **个人中心**：账户概览、收藏管理、咨询记录、资料修改、修改密码、退出登录。
- **AI 智能客服**：多轮对话、快捷提问、等待动画、会话本地记忆、回答来源标识。
- **利率工具**：存贷款利率表、收益计算器、Canvas 收益曲线。
- **网点查询**：城市筛选、关键词搜索、分页、预约弹窗。
- **风险测评**：6 题问卷、R1-R3 适当性匹配、四维加权评分、Canvas 雷达图、历次测评对比与产品推荐。
- **关于农行**：品牌简介、发展历程、FAQ 手风琴、联系方式。

### 后台

- 管理员登录与角色校验，未登录访问管理接口返回 401。
- 邀请码注册：管理员注册页需校验 `ADMIN_INVITE_CODE`，错误邀请码 403、未配置 503，注册成功直接获得 `admin` 角色。
- 仪表盘：4 个 KPI + 分类环形图 + 注册趋势 + 风险分布 + 热门产品 + 咨询意图，全部来自 `/api/admin/stats/overview`。
- 产品 / 分类 / 用户 / 咨询记录四个实体：列表、搜索、分页、新增、编辑、删除，所有改动实时反映到前台。

## 六、接口一览（详见接口文档）

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/products?page=&size=&category=&risk=&term=&kw=&sort=` | 产品分页列表 |
| GET | `/api/products/:id` | 产品详情 |
| GET | `/api/products/:id/related` | 相关推荐 |
| GET | `/api/search?kw=&page=&size=` | 产品 + 资讯搜索 |
| GET | `/api/categories` | 分类列表 |
| GET | `/api/news?page=&size=` | 资讯分页 |
| GET | `/api/rates` | 存贷款利率 |
| GET | `/api/branches?city=&kw=&page=` | 网点分页 |
| GET | `/api/stats/public` | 首页统计 |
| GET | `/api/captcha` | 图形验证码（返回 SVG） |
| POST | `/api/user/register` / `login` / `logout` | 注册 / 登录 / 退出 |
| POST | `/api/admin/register` | 管理员邀请码注册（无需登录，需邀请码） |
| GET/PUT | `/api/user/me`、`/api/user/profile`、`/api/user/password` | 当前用户与资料 |
| GET/POST/DELETE | `/api/user/favorites` | 收藏 |
| POST | `/api/ai/chat` | 智能客服 |
| GET | `/api/admin/stats/overview` | 仪表盘统计 |
| CRUD | `/api/admin/products` `/categories` `/users` `/messages` | 后台管理 |

## 七、项目发布

- **Gitee 公开仓库**：<https://gitee.com/sxywym/24002060518-wangyiming-web>（所有人可见，无需登录）
- **GitHub 公开仓库**：<https://github.com/wym0518/24002060518-wangyiming-web>（所有人可见，无需登录）
- 两个仓库内容一致，均保留完整提交历史；提交记录见 `screenshots/git-log.png`，发布页面见 `screenshots/publish-online.png`。
- 如需在其他网络平台发布：将前端、后端与数据库部署到支持 Node.js 的平台后，把访问网址补充到此处与项目报告。

```bash
# Gitee
git clone https://gitee.com/sxywym/24002060518-wangyiming-web.git
# GitHub
git clone https://github.com/wym0518/24002060518-wangyiming-web.git
cd 24002060518-wangyiming-web
node backend/server.js
```

## 八、演示视频

演示视频需本人出镜或本人语音讲解（1–3 分钟），录制脚本与分镜见 `24002060518-王一鸣-video-script.md`。视频内容对应真实运行的系统，不做剪辑拼接。

## 九、开发说明与声明

- 本项目为课程作业，参考中国农业银行公开品牌信息进行原创设计，未复制其页面代码与图片。
- 图片由 AI 生成，图标与 logo 为自绘，字体为本地编译，页面文字均由 HTML/CSS 渲染。
- 产品收益率、利率、网点、资讯等均为教学模拟数据，不构成任何投资建议。
- 详细开发过程、提示词记录、接口与数据库设计见根目录三份文档及项目报告。


