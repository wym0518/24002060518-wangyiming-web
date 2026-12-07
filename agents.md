# agents.md · 项目开发规则

> 《高级网页设计 I》三级项目 · 中国农业银行主题网站（课程演示）
> 姓名：王一鸣　学号：24002060518
> 本文件约束本项目的命名、目录、代码风格与协作方式，后续所有改动均遵循本规则。

## 一、命名约定

1. **统一前缀**：所有自定义 CSS 类名、全局变量、全局函数、数据库表名均以本人姓氏拼音 `wang` 开头，例如：
   - CSS：`.wang-header`、`.wang-hero__title`、`.wang-product__meta`
   - JS：`wangApi`、`wangUi`、`wangStore`、`wangRenderPagination`、`wangAdminStats`
   - 数据库：`wang_users`、`wang_products`、`wang_categories`、`wang_messages`、`wang_favorites` 等
2. **类名风格**：采用 BEM 变体（`block__element--modifier`），如 `.wang-product__title`、`.wang-btn--primary`。
3. **文件命名**：全部使用英文小写与连字符，页面脚本统一 `wang-*.js`；禁止中文文件名、空格与拼音缩写混用。
4. **接口路径**：RESTful 风格，资源复数名词；后台接口统一以 `/api/admin/` 开头。
5. **变量含义**：禁止 `a1`、`div1`、`tmp` 等无意义命名；布尔值以 `is/has/can` 开头，集合以复数命名。

## 二、目录约定

```
/
├── index.html            前台页面（英文命名）
├── css/                  wangyiming.css 全站样式、wangadmin.css 后台样式、wangicon.css 图标字体
├── js/                   公共脚本与各页面脚本，统一 wang- 前缀
├── images/               本地图片与站点图标
├── fonts/                本地图标字体（wangicon.woff2 / .woff）
├── backend/              Node.js 服务、SQLite 数据库、建表脚本
├── admin/                后台管理页面
├── screenshots/          项目过程与验收截图
├── agents.md             本文件
├── README.md             项目说明与运行步骤
└── 24002060518-王一鸣-*.md / .sql / .docx   交付文档
```

- 前台与后台代码分离，页面不直接访问数据库，只通过 `fetch` 调用接口。
- 临时脚本、构建脚本放在 `_build/`，不随源码包提交。

## 三、代码风格

1. **HTML**
   - 使用 HTML5 语义标签（`header/nav/main/section/article/footer`），每页必须包含页头、主体、页脚。
   - `head` 中必须设置 `<meta name="viewport" content="width=device-width, initial-scale=1.0">`。
   - 图片必须有 `alt`，装饰性图片使用 `alt=""`；表单控件必须有关联 `label`。
   - 每个 HTML 文件首行注释：姓名、学号、时间。
2. **CSS**
   - 使用自定义属性维护配色、字体、圆角与阴影；不引入任何 CSS 框架。
   - 布局优先 Flex/Grid，禁止 `float`；选择器层级不超过 3 层。
   - 交互过渡统一 `0.3s cubic-bezier(0.22, 0.61, 0.36, 1)`。
   - 每个 CSS/JS 文件头部注释：姓名、学号、时间、功能说明。
3. **JavaScript**
   - 使用 ES6+（`const/let`、箭头函数、模板字符串、`async/await`），严格模式。
   - DOM 查询集中缓存；事件委托优先；避免内联事件属性。
   - 公共能力放 `wang-common.js` 并挂载到 `window.wangApi / window.wangUi`，页面脚本使用 IIFE 隔离。
   - 所有用户输入渲染前必须经 `wangUi.escape` 转义，防止 XSS。

## 四、接口与数据

1. 统一响应结构：`{ "code": 0, "message": "ok", "data": ... }`，失败时 `code` 非 0。
2. 列表接口统一返回 `{ total, page, size, totalPages, list }`。
3. 登录成功后返回 `token`，前端存入 `localStorage` 并在 `Authorization: Bearer <token>` 中携带。
4. 后台接口统一校验 token 与 `admin` 角色，未登录返回 HTTP 401，越权返回 403。
5. 密码使用 `crypto.scryptSync` 加盐哈希存储，数据库中不保存明文。

## 五、资源规范

1. 图片、图标、字体全部本地化，**禁止任何 CDN 外链**。
2. 不使用 Vue/React/jQuery/Bootstrap 等框架；图表、轮播、手风琴等交互均原生实现。
3. 不使用带文字截图充当页面图片；页面文字一律由 HTML + CSS 呈现。
4. 图标使用本地自绘 `wangicon` 字体（fontTools 编译），至少 3 处业务图标使用。

## 六、Git 约定

- 提交信息遵循 Conventional Commits：`feat:`、`fix:`、`docs:`、`style:`、`refactor:`、`chore:`。
- 按功能拆分提交，禁止一次性 push；每个可运行阶段提交一次。
- 提交前自查：无 `node_modules`、无日志与本地数据库、无 `.env`、无测试脚本。

## 七、验收自查清单

- [x] 前台不少于 8 页，包含首页、列表、详情、登录、注册、个人中心
- [x] 8 个以上 JS 效果，覆盖轮播、选项卡、搜索、滚动、本地存储、表单校验、分页、手风琴
- [x] 3 处以上动画，覆盖 Canvas、transition、animation
- [x] 5 个以上接口，含列表、详情、搜索，统一响应结构
- [x] 3 个以上实体后台 CRUD + 搜索 + 分页 + 鉴权
- [x] 仪表盘图表由统计接口真实数据驱动
- [x] 密码加密 + 图形验证码
- [x] LLM 智能客服（服务端密钥 + 本地知识库兜底）
- [x] 全站本地资源，无 CDN
- [x] 每页 viewport 与页头/主体/页脚完整
