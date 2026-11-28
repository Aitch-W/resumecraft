<div align="center">

# 职构 ResumeCraft

**移动端优先的 AI 简历工作台 · 零注册 · 数据只存本机 · 断网可用**

2026 Qoder 高校创造力大赛 · StudyHack 赛道参赛作品

[在线体验](https://resumecraft-lobqr7lajca.qoder.zone) · [产品需求文档](docs/PRD-ai-resume-resumecraft-v1.0.html) · [Prompt Pack](docs/AI-PROMPT-PACK.md) · [参赛文案](docs/community/tianchi-post.md)

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-offline--ready-5A0FC8?logo=pwa&logoColor=white)
![Node](https://img.shields.io/badge/Node.js-20.19%2B%20%7C%2022.12%2B-339933?logo=nodedotjs&logoColor=white)

<p align="center">
  <img src="assets/post-assets/post-home.png" width="300" alt="职构 ResumeCraft 首页" />
</p>

> 界面是为手机设计的 480px 画布：**请用手机打开**在线体验；桌面端会显示「用手机打开」的引导页。
> 如果线上地址失效，可按下文「快速开始」在本地运行。

</div>

---

## 这是什么

职构 ResumeCraft 是一个给大学生和求职者用的 **移动端优先 AI 简历工作台**：

- 打开即用，**不需要注册登录**；简历数据实时写入浏览器 localStorage，只存在你自己的设备上；
- **断网也能编辑、保存、导出 PDF**；AI 功能在无网络/未配置时明确降级为「演示结果」，不冒充真 AI；
- 50 套模板、拖拽排序、30 步撤销重做、A4 自动分页 PDF、分享链接打开即看；
- AI 润色、经历项目化、JD 匹配、简历诊断、模拟面试逐题评分、真实开源项目推荐。

项目从立项到公开发布只有 5 天（2026-11-12 → 2026-11-16），由 3 人小队完成；本作品的全部开发（PRD、前端、AI 网关、回归测试、部署验收）由作者一人完成，代码主要在 Qoder 中生成，作者负责提需求、做取舍、盯验收。

## 截图

<table>
  <tr>
    <td align="center"><img src="assets/post-assets/post-home.png" width="230" alt="首页：多简历画廊与本地已保存徽章" /><br /><sub>首页 · 本地已保存</sub></td>
    <td align="center"><img src="assets/post-assets/post-editor.png" width="230" alt="编辑器：点卡片改内容、拖拽排序、A4 分页预览" /><br /><sub>编辑器 · 拖拽排序 / A4 分页</sub></td>
    <td align="center"><img src="assets/post-assets/post-discover.png" width="230" alt="发现页：50 套模板与开源项目推荐" /><br /><sub>发现 · 50 套模板</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="assets/post-assets/post-interview.png" width="230" alt="模拟面试：小猪面试官逐题评分" /><br /><sub>模拟面试 · 逐题评分</sub></td>
    <td align="center"><img src="assets/post-assets/post-offline.png" width="230" alt="断网实测：离线提示条出现，编辑照常" /><br /><sub>断网 · 仍可编辑导出</sub></td>
    <td align="center"><img src="assets/post-assets/post-ai-gate.png" width="230" alt="AI 网关：算式人机验证与限流说明" /><br /><sub>AI 网关 · 人机验证</sub></td>
  </tr>
</table>

## 为什么做

起因是作者找日常实习的真实经历：岗位基本都在手机上刷到，刷到心仪岗位想立刻按 JD 改一版简历，却发现手边只有手机——而简历工具几乎都是给电脑做的，手机上要么排版崩坏，要么按钮小得点不中，改简历的黄金窗口就这么错过。

顺着这个痛点又看到两件事：简历工具动不动就要注册登录、数据上云，而简历里有手机号、邮箱、教育经历这类最敏感的数据；AI 润色写出来又多是「负责了 / 参与了」式空话，且一断网整个不可用。

所以这个项目的三条底线是：**本地优先、离线可用、零注册打开就用**；AI 只在需要时出现，并且用真实范文教它「怎么写得像人」。

## 核心功能

| 能力 | 说明 |
| --- | --- |
| 新建简历 | 三步流：选模板 → 填基础资料 → 进编辑器；也可「导入旧简历照片」「按 JD 匹配」「修改已有简历」 |
| 模板系统 | 50 套配置化模板（经典 / 居中 / 横幅 / 双栏侧边 4 类筛选 + 搜索）；默认开放 10 套，发现页点加号加入可选；支持导入模板 JSON |
| 编辑器 | 点卡片改内容、长按手柄拖拽排序、三指横滑撤销/重做（30 步）、模块跨页续写、A4 自动分页、一键换模板 |
| AI 工具箱 | 润色、经历项目化、JD 匹配（支持 JD 截图识别）、简历诊断补齐（按范文范式给缺口 + 可用的模块草稿）、GitHub 开源项目推荐 |
| 模拟面试 | 问答模式与模拟面试模式：每轮 5 题、逐题 AI 评分（分数 + 优点 + 改进），按简历归档、可回看/删除 |
| 导出与分享 | PDF 导出与屏幕预览同一套 px 排版、A4 自动分页；分享链接把整份简历 + 模板编码进 URL（Base64URL），服务端零存储、打开即看 |
| 离线 / PWA | Service Worker 分层缓存（页面壳 network-first、哈希资源 cache-first、API 永不缓存），字体以 data URL 内联，可添加到主屏幕 |
| 旧内核兼容 | ES2015 构建 + 运行时 polyfill + CSS fallback，覆盖微信 X5 / 夸克 U4 等老 WebView；桌面端显示手机画布与功能引导 |
| 数据与隐私 | 简历、模板、头像、面试记录全部存 localStorage；「我的」页可导出 JSON 备份；AI 自带 Key 仅存 sessionStorage、关页即清 |

## 技术栈

- **前端**：React 19.3 · TypeScript 7 · Vite 8 · antd-mobile 5.43 · react-router-dom 7（HashRouter）
- **导出**：modern-screenshot（离屏栅格化）+ jsPDF（A4 多页）
- **AI 网关**：零运行时依赖的 `server/core.mjs`，同一份代码同时跑在 **Node 适配器**与 **Qoder Sites Edge Function** 两个运行时
- **语料工程**：50 份简历范文蒸馏为 25 个求职方向 × 150 条脱敏例句，按方向检索后每次只注入 ≤1200 字写作范式（见 [docs/AI-PROMPT-PACK.md](docs/AI-PROMPT-PACK.md)）
- **质量工具**：oxlint（0 error）+ Playwright 回归脚本 + 线上验收脚本
- **字体**：阿里巴巴普惠体（免费商用）子集 woff2，经 `?inline` 以 data URL 打进 bundle，保证离线首访与栅格化不丢字

## 架构

```
┌──────────────────────────── 浏览器（PWA，离线可用） ────────────────────────────┐
│  React 19 页面  ──  localStorage（简历/模板/头像/面试记录）                      │
│  Service Worker（页面壳离线兜底 · 哈希资源 cache-first · API 永不缓存）          │
└───────────────┬──────────────────────────────────────────────────────────────────┘
                │  POST /api/ai/:task（算式人机验证 → 单次凭证 → IP/设备双限流）
┌───────────────▼──────────────────────────────┐
│  server/core.mjs（与运行时无关的安全 + 代理核心）│
│  · SVG 算式 captcha / 单次 passToken / 面试 session │
│  · 任务契约与 JSON 收敛 · OpenAI 兼容代理 · GitHub 检索 │
│  · SSRF 拦截（自带 Key 仅允许公网 HTTPS）            │
└───────┬───────────────────────────┬───────────┘
        │                           │
┌───────▼─────────┐        ┌────────▼──────────────────────────┐
│ server/index.mjs │        │ server/edge/（Qoder Sites 云函数）  │
│ Node 适配器 :8787 │        │ Deno.serve + 平台 DB store + Secrets │
└─────────────────┘        └───────────────────────────────────┘
```

## 目录结构

```
.
├─ src/                  # 前端源码（React 19 + TS，35 个文件 / 约 4500 行）
│  ├─ pages/             # 8 个路由页：首页 / 发现 / 功能 / 我的 / 新建 / 编辑 / 面试 / 分享
│  ├─ components/        # 编辑器、AI 门禁、简历纸、分页预览等复用组件
│  ├─ store/             # localStorage 数据层（ResumeStore）
│  └─ assets/fonts/      # 普惠体子集 woff2
├─ server/               # AI 网关
│  ├─ core.mjs           # 与运行时无关的安全 + 代理核心
│  ├─ index.mjs          # Node 适配器（:8787，零依赖）
│  ├─ edge/              # Qoder Sites Edge Function 入口 + 平台 DB store
│  ├─ prompts/           # Prompt Pack（25 方向 × 150 例句）
│  └─ migrations/        # 平台数据库 DDL
├─ public/               # PWA manifest / Service Worker / 插画
├─ scripts/              # 站点函数打包、字体子集、模板解析脚本
├─ dev/                  # 回归 / 验收脚本（截图与 PDF 产物不入库）
├─ docs/                 # PRD、Prompt Pack、项目说明、社区文案
├─ assets/               # README 与文档用的截图素材
├─ index.html · vite.config.ts · package.json · .env.sites
└─ .gitignore
```

路由（HashRouter）：`#/` 首页 · `#/discover` 模板与开源项目 · `#/features` AI 工具箱与面试记录 · `#/profile` 基础资料与 AI 设置 · `#/create` 新建 · `#/editor/:id` 编辑器 · `#/interview` 模拟面试 · `#/share/:data` 只读分享。

## 快速开始

需要 **Node.js 20.19+ 或 22.12+**（Vite 8 要求）。

```bash
git clone https://github.com/Aitch-W/resumecraft.git
cd resumecraft
npm install
npm run dev          # 前端 http://localhost:5173（/api 已代理到 127.0.0.1:8787）
```

不用 AI 也能跑：没有网关时，AI 相关操作会走本地演示逻辑并标注「演示结果 · 非实时生成」。

### 本地起一个 AI 网关（可选）

`server/index.mjs` 是零依赖 Node 服务，任何 OpenAI 兼容接口都能接：

```bash
export AI_BASE_URL=https://api.openai.com/v1
export AI_API_KEY=sk-...
export AI_MODEL=gpt-4o-mini
export AI_VISION_MODEL=gpt-4o
npm run server:dev     # http://localhost:8787；--dev 会让验证码带答案、并开放 /api/dev/reset
```

PowerShell：

```powershell
$env:AI_BASE_URL='https://api.openai.com/v1'; $env:AI_API_KEY='sk-...'; npm run server:dev
```

平台密钥只存在于服务端环境变量，不会下发到浏览器。前端也可在「我的 → AI 设置」里填自己的 OpenAI 兼容接口（仅存 sessionStorage，经网关转发，服务端强制公网 HTTPS 并拦截内网地址防 SSRF）。

### 构建与自检

```bash
npm run build          # tsc -b + vite build → dist/
npm run lint           # oxlint
npm run test:function  # 无凭证本地回归 Edge Function（假平台 DB + 假上游）
npm run build:sites    # Qoder Sites 产物：dist/ + site-functions/
```

部署说明：线上版本部署在 **Qoder Sites**（静态站点 + 云函数 + 数据库 + Secrets）。`site-functions/` 是 `npm run build:sites` 的**构建产物**（由 `scripts/build-site-function.mjs` 从 `server/` 生成，不入库）；平台部署时由平台注入 `_qoder/backend.mjs` 并读取 Secrets 中的 AI 配置。

## AI 网关

### 环境变量

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `AI_BASE_URL` | — | OpenAI 兼容接口地址（不带 `/chat/completions`） |
| `AI_API_KEY` | — | 平台密钥，仅服务端可见 |
| `AI_MODEL` | `gpt-4o-mini` | 文本模型 |
| `AI_VISION_MODEL` | 同 `AI_MODEL` | 识图模型（简历/JD 截图导入） |
| `RC_DEV` | `0` | 设为 `1` 或加 `--dev` 开启开发模式（验证码带答案、可重置配额） |
| `LIMIT_IP_PER_DAY` / `LIMIT_DEVICE_PER_DAY` | `20` / `5` | 普通 AI 任务每日配额 |
| `LIMIT_INTERVIEW_IP_PER_DAY` / `LIMIT_INTERVIEW_DEVICE_PER_DAY` | `60` / `12` | 模拟面试独立配额池 |
| `GITHUB_API_BASE` | `https://api.github.com` | 开源项目推荐的检索源 |

前端：`VITE_AI_API_BASE`（见 `.env.sites`）指定网关地址，默认同源 `/api`。

### 接口

| 方法 + 路径 | 用途 |
| --- | --- |
| `GET /api/health` | 健康检查：是否已配置、模型、限额、语料统计 |
| `GET /api/captcha` | 生成 SVG 算式人机验证码（dev 模式附带答案） |
| `POST /api/captcha/verify` | 校验算式 → 签发单次 `passToken`（5 分钟有效） |
| `GET /api/usage?deviceId=` | 查询 IP / 设备 / 面试三组当日用量 |
| `POST /api/interview/start` | 用 passToken 换一轮面试 session（30 分钟 / 5 题） |
| `POST /api/ai/:task` | 统一 AI 入口，`task ∈ polish / projectify / jd / interview / grade / analyze / diagnose / opensource / import` |
| `POST /api/dev/reset` | 仅 dev 模式：重置配额与统计 |
| `OPTIONS *` | CORS 预检 |

### 安全模型

- **人机验证**：SVG 算式验证码，答案只存服务端，单次有效，错误也作废；
- **单次凭证**：每个 AI 调用都要一个 5 分钟有效的 passToken，不可重放；
- **面试轮凭证**：一轮面试只验证一次，session 原子扣减 5 次评分机会；
- **双维度限流**：IP + 设备双计数（普通 20/5、面试 60/12 每日）；
- **密钥隔离**：平台 Key 只在服务端；前端「自带 Key」模式也只经网关转发，且强制公网 HTTPS、拦截本机/内网地址；
- **提示注入防护**：用户简历、JD、仓库描述一律按「不可信数据」包裹，任务输出按 JSON 契约收敛字段。

## 离线与兼容

- **Service Worker 三层策略**（`public/sw.js`）：HTML / 导航 network-first（离线回退缓存，保证新版本总能到达手机）；`/assets/` 哈希资源 cache-first；`/api` 与 `/functions` 永不缓存。`main.tsx` 只在生产环境注册，并在 `controllerchange` 时刷新一次。
- **构建目标**（`vite.config.ts`）：`target: es2015`，CSS 目标 chrome80 / safari14 / firefox78 / edge80；关闭动态代码分割，把全部模块内联成单文件，避免老 WebView 的并发请求竞争。
- **polyfill**（`src/polyfills.ts`）：补齐 `crypto.randomUUID`、`Array.at`、`String.replaceAll` 等旧内核缺失 API。
- **字体离线**：普惠体子集以 data URL 内联进 bundle，弱网/离线首访与 PDF 栅格化都不丢字。

## 质量保证

仓库内保留了迭代期的回归与验收脚本（截图、PDF 等产物不入库）：

| 脚本 | 覆盖内容 |
| --- | --- |
| `dev/uitest/verify-glass.mjs` | 毛玻璃材质参数、骨架屏、导航霜化、减少动效 |
| `dev/uitest/verify-avatar.mjs` | 头像上传压缩、缩略图复用、简历专用照片覆盖/移除 |
| `dev/uitest/verify-density.mjs` | 标准/紧凑密度下的分页与 PDF 导出 |
| `dev/uitest/verify-discover.mjs` | 模板筛选 4 类 chips、50 套模板、搜索 |
| `dev/uitest/verify-thumbs.mjs` | 整页 A4 缩略图渲染与网格/选中态 |
| `dev/uitest/verify-legacy.mjs` | 模拟 Chrome 64–91 老内核，验证 polyfill 生效 |
| `dev/uitest/verify-old-kernel.mjs` | 无 `aspect-ratio` 时 padding fallback 的分页高度 |
| `dev/uitest/verify-offline-export.mjs` | 断网重载可渲染、内联字体、离线导出 PDF |
| `dev/uitest/verify-sw-cache.mjs` | 毒缓存场景：旧 index.html 不污染真实构建 |
| `dev/uitest/verify-phone-batch.mjs` | 480px 视口下的卡片玻璃、对比度与缩略图 |
| `dev/uitest/verify-opensource.mjs` | 开源推荐 live/错误/演示三分支 + 面试评分链路 |
| `dev/function-local.mjs` | 无云凭证回归 Edge Function：配额、单次凭证、session、错误分支 |
| `dev/accept-online.mjs` | 线上验收：健康检查 → 算式验证 → 错答 403 → 伪造凭证 403 → 真实润色 |

对应的回归结果保存在 `dev/*-regression.json`（例如 `glass-regression.json`、`offline-export-regression.json`、`opensource-regression.json`），用于断言材质参数、离线导出体积、错误分支等细节。

> 说明：Playwright 回归脚本依赖本地 Edge 浏览器、本地开发服务端口与 `dev/uitest` 的依赖，且未接入 CI，需按脚本内注释手动运行；项目当前没有单元测试。

## 已知限制

- **无单元测试 / CI**：质量保障以 Playwright 回归 + 线上验收脚本为主，且回归脚本硬编码了本地浏览器路径与端口。
- **单文件 bundle**：为兼容老 WebView 关闭了代码分割，`npm run build` 产物约 3.0 MB JS（gzip 约 1.6 MB）；这是兼容性与首屏体积的取舍。
- **AI 需要网关**：未配置网关时 AI 走演示逻辑；线上演示的密钥配置在 Qoder Sites Secrets，不在仓库内。
- **匿名网关**：公网网关仅靠人机验证 + IP/设备限流，Node 适配器直接信任 `x-forwarded-for`，适合比赛演示，不建议直接当正式商用 API。
- **模板来源脚本**：`scripts/` 里的 4 个 `resolve-*.py` / `extract-*.py` 依赖作者本地的 PPT 素材目录（仓库外不可复现），只用于当时生成 `src/data.ts` 的模板元数据。
- **字体子集脚本**：`scripts/subset-fonts.py` 的输出目录与现有 `src/assets/fonts/` 不完全对应，重新生成字体时需自行调整路径。
- **分享链接**：整份简历（含你填写的手机号、邮箱、照片）会被编码进 URL，拿到链接即可读取——分享前请自行确认内容。
- **oxlint** 当前为 0 error / 21 warning（React Compiler 建议类），未逐条处理。

## 文档

| 文档 | 内容 |
| --- | --- |
| [docs/PRD-ai-resume-resumecraft-v1.0.html](docs/PRD-ai-resume-resumecraft-v1.0.html) | 产品需求文档：P0/P1/P2 优先级、交互说明与验收标准 |
| [docs/AI-PROMPT-PACK.md](docs/AI-PROMPT-PACK.md) | Prompt 包：25 个方向的写作范式、五个任务契约、注入规则与事实红线 |
| [docs/project-experience-form.md](docs/project-experience-form.md) | 参赛「项目经历」表单（功能、分工、业绩，数据已核对） |
| [docs/community/](docs/community) | 天池 / 小红书参赛与分享文案（公开仓库中已对队友账号与邮箱脱敏） |

## 团队与致谢

- **Aitch**（河南大学软件工程）：产品负责人兼全栈开发，负责 PRD、前端、AI 网关、回归与部署；
- 两位队友：提供参赛账号与额外 AI token 额度，参与灵感碰撞、需求梳理与头脑风暴；
- 本项目为 **2026 Qoder 高校创造力大赛 · StudyHack 赛道**参赛作品，绝大部分代码在 Qoder 中生成，作者负责需求、取舍与验收；
- 依赖与素材：React / Vite / antd-mobile / jsPDF / modern-screenshot，字体为阿里巴巴普惠体（免费商用），吉祥物插画为 AI 生成素材（原图见 `assets/vibe-images/`）。

## 声明

- 本项目是参赛与学习用途的公开作品，**未附带开源许可证**（默认保留所有权利）；如需引用或二次分发，请先联系作者。
- `src/data.ts` 中 50 套模板的版式与配色参考自作者本地购买的学习用 PPT 模板集，仅用于学习与参赛演示；**如需商用请替换为自制模板**。
- 在线演示地址：<https://resumecraft-lobqr7lajca.qoder.zone>（Qoder Sites 部署；如失效请按上文本地运行）。
