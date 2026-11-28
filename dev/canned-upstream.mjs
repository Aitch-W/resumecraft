// Canned OpenAI-compatible upstream for local browser testing of the AI gateway.
// Returns fixed, human-reviewed fixtures; never contacts a real model.
import http from 'node:http'

const importResult = {
  profile: {
    name: '林晓满', nameEn: 'Xiaoman Lin', gender: '女', age: '21', title: '前端开发实习生',
    phone: '180-0000-0000', email: 'xiaoman@example.com', salary: '4-6K',
    freshGrad: '是', gradYear: '2027', workYears: '', arrival: '可立即到岗',
    duration: '6个月以上长期实习', daysPerWeek: '一周 4 天',
    summary: '计算机科学与技术专业应届生，熟悉 React 与 TypeScript，有两段完整项目交付经历。',
  },
  modules: [
    { type: 'education', title: '教育背景', organization: '计算机学院', role: '', period: '2023.09 — 2027.06', description: '主修课程：数据结构、操作系统、计算机网络、Web 开发\nGPA 3.6/4.0，获校级奖学金两次', school: '示例大学', degree: '本科', major: '计算机科学与技术' },
    { type: 'project', title: '项目经历', organization: '校园二手交易平台', role: '前端负责人', period: '2025.03 — 2025.06', description: '项目背景：解决校内二手信息分散问题，搭建发布与搜索一体化平台\n我的职责：负责前端架构与组件库，协调 3 人小组排期\n行动与结果：上线 8 周累计发布 1200+ 条商品，搜索响应从 1.4s 降至 0.4s' },
    { type: 'internship', title: '实习经历', organization: '示例科技', role: '前端实习生', period: '2025.07 — 2025.09', description: '参与运营后台改版，独立完成 6 个页面与 12 个通用组件\n推动接口联调清单化，联调返工次数下降约一半' },
    { type: 'skills', title: '技能与证书', organization: '', role: '', period: '', description: '技术：React / TypeScript / Node.js\n工具：Git / Figma / Vite\n证书：CET-6' },
  ],
  template: { accent: '#0f9e8e', layout: 'classic-left', photo: 'rect-right', columns: 1, sectionBand: true, sectionEn: 'right', nameSize: 'lg', headingSize: 'sm' },
}

const githubItems = [
  { name: 'first-contributions', full_name: 'firstcontributions/first-contributions', html_url: 'https://github.com/firstcontributions/first-contributions', stargazers_count: 52000, language: null, description: '🚀✨ Help beginners to contribute to open source projects', topics: ['beginner-friendly', 'good-first-issue', 'hacktoberfest'] },
  { name: 'freeCodeCamp', full_name: 'freeCodeCamp/freeCodeCamp', html_url: 'https://github.com/freeCodeCamp/freeCodeCamp', stargazers_count: 435000, language: 'TypeScript', description: "freeCodeCamp.org's open-source codebase and curriculum. Learn math, programming, and computer science for free.", topics: ['education', 'javascript', 'react', 'nodejs'] },
  { name: 'react', full_name: 'facebook/react', html_url: 'https://github.com/facebook/react', stargazers_count: 240000, language: 'JavaScript', description: 'The library for web and native user interfaces.', topics: ['react', 'javascript', 'frontend', 'ui'] },
  { name: 'vite', full_name: 'vitejs/vite', html_url: 'https://github.com/vitejs/vite', stargazers_count: 78000, language: 'TypeScript', description: 'Next generation frontend tooling. It\'s fast!', topics: ['vite', 'build-tool', 'frontend', 'hmr'] },
  { name: 'vue', full_name: 'vuejs/core', html_url: 'https://github.com/vuejs/core', stargazers_count: 52000, language: 'TypeScript', description: '🖖 Vue.js is a progressive, incrementally-adoptable JavaScript framework.', topics: ['vue', 'framework', 'frontend'] },
  { name: 'next.js', full_name: 'vercel/next.js', html_url: 'https://github.com/vercel/next.js', stargazers_count: 138000, language: 'JavaScript', description: 'The React Framework', topics: ['react', 'ssr', 'framework', 'nodejs'] },
  { name: 'node', full_name: 'nodejs/node', html_url: 'https://github.com/nodejs/node', stargazers_count: 115000, language: 'JavaScript', description: 'Node.js JavaScript runtime ✨🐢🚀✨', topics: ['nodejs', 'javascript', 'runtime'] },
  { name: 'ohmyzsh', full_name: 'ohmyzsh/ohmyzsh', html_url: 'https://github.com/ohmyzsh/ohmyzsh', stargazers_count: 180000, language: 'Shell', description: '🙃 A delightful community-driven framework for managing your zsh configuration.', topics: ['zsh', 'shell', 'cli', 'productivity'] },
]

const opensourceResult = {
  summary: '简历已有两段完整项目交付，但缺少真实开源协作记录与框架级实践。参与以下仓库可补上「协作流程可验证」与「框架工程理解」两块缺口。',
  repos: [
    { url: 'https://github.com/firstcontributions/first-contributions', reason: '简历项目均为校内小组协作，缺少公开可查的开源协作记录。这个仓库用一次真实 PR 走完 fork、分支、评审、合并全流程，贡献记录可直接写进项目经历。', firstStep: '按 README 把自己的名字加入 Contributors 列表，提交第一个 PR，完整体验评审与合并。' },
    { url: 'https://github.com/facebook/react', reason: '技能以 React 为主但项目停留在使用层面。从文档修正与 issue 复现入手参与框架仓库，能补足「理解框架工程实践」这一缺口。', firstStep: '阅读 reactjs.org 文档贡献指南，先提交一处文档修正，再尝试复现一个带步骤的 issue。' },
    { url: 'https://github.com/vitejs/vite', reason: '项目提到搜索响应优化但缺少构建工具链实践。这个仓库的插件生态适合补一段可量化的「工程化优化」经历。', firstStep: '跑通 playground 示例，从 good first issue 认领一个插件或文档类小改动。' },
  ],
}

const server = http.createServer((req, res) => {
  if (req.method === 'GET' && req.url.startsWith('/github/search/repositories')) {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ total_count: githubItems.length, incomplete_results: false, items: githubItems }))
    return
  }
  let body = ''
  req.on('data', chunk => { body += chunk })
  req.on('end', () => {
    let content = '{"text":"本地测试固定返回。"}'
    try {
      const sys = JSON.parse(body).messages[0].content
      if (sys.includes('JD 识图助手')) content = JSON.stringify({ jd: '岗位：前端开发实习生\n岗位职责：\n1. 参与移动端 Web 页面开发与组件维护；\n2. 配合完成性能优化与联调。\n任职要求：\n1. 熟悉 React、TypeScript；\n2. 有项目或实习经历优先。' })
      else if (sys.includes('简历识图导入助手')) content = JSON.stringify(sys.includes('mode=auto') ? { kind: 'resume', ...importResult } : importResult)
      else if (sys.includes('简历润色助手')) content = '{"text":"页面开发：基于 React 独立完成 10 个模块。\\n性能优化：首屏从 4.2 秒缩短至 1.8 秒。"}'
      else if (sys.includes('简历项目化助手')) content = '{"title":"后台管理系统","organization":"示例科技","role":"前端","period":"2025.07 — 2025.09","description":"项目背景：…\\n我的职责：…\\n行动与结果：…"}'
      else if (sys.includes('简历匹配助手')) content = '{"keywords":["React"],"score":86,"changes":["前置实习"],"profile":{"title":"前端开发实习生","summary":"…"},"modules":[]}'
      else if (sys.includes('模拟面试评分官')) content = JSON.stringify({ score: 82, feedback: '回答切题，能够说明自己的职责与行动，项目结果也有事实支撑。若进一步交代方案取舍和验证过程，表达会更有说服力。', strengths: ['职责说明具体', '能够结合真实项目'], improvements: ['补充技术选型的比较过程', '说明结果数据如何验证'] })
      else if (sys.includes('开源项目推荐助手')) content = JSON.stringify(opensourceResult)
      else if (sys.includes('模拟面试官')) content = JSON.stringify({ questions: [
        { question: '请介绍校园二手交易平台中你负责的前端架构，为什么这样拆分组件？', answer: '按「页面-业务组件-通用组件」三层拆分：先说明 12 个通用组件如何覆盖 6 个页面，再举例搜索组件复用减少了重复代码；结尾落到搜索响应从 1.4s 降至 0.4s 的验证方式。', modelAnswer: '这个平台的前端是我主导拆成三层的：最底下是 12 个通用组件，比如搜索框、商品卡片和分页器；中间是按业务组合的业务组件；最上面是 6 个页面。这样拆是因为 3 人小组并行开发时，通用组件先定接口，页面同学就能同时开工，不用互相等。效果上，搜索组件在列表页和详情页复用，少写了约三分之一的重复代码；搜索响应也从 1.4 秒降到 0.4 秒，我是用浏览器 Performance 面板对比优化前后的脚本耗时验证的。' },
        { question: 'JD 要求熟悉 React，你在项目里如何解决列表渲染性能问题？', answer: '结合二手平台商品列表：使用 key 稳定标识、拆分 memo 组件、长列表分页加载；用 Chrome Performance 对比优化前后脚本耗时，说明数据来自项目实测。', modelAnswer: '二手平台的商品列表一开始滚动会卡顿，我做了三件事：一是给每个商品用数据库 id 做稳定 key，避免用数组下标导致整列重渲染；二是把商品卡片拆成 memo 组件，只有价格或状态变化时才更新；三是长列表改成分页加载，首屏只渲染 20 条。优化后我用 Chrome Performance 对比，列表滚动时的脚本耗时明显下降，搜索响应也从 1.4 秒降到 0.4 秒。这些数字都是项目里实测的，不是估算。' },
        { question: '联调返工次数下降约一半，你具体做了什么？', answer: '先描述联调清单化的背景（接口口径不一致），再说明行动：把接口字段、 mock 数据与验收标准列成共享清单，逐条勾验；结果用返工次数变化佐证。', modelAnswer: '当时的问题是前后端接口口径不一致，字段名和空值约定经常对不上，联调反复返工。我做了一份共享联调清单：每个接口列清字段、类型、mock 数据和验收标准，前端按清单先自测，后端按清单交付，联调时逐条勾验。推行之后，联调返工次数下降了约一半，从每周大约 6 次降到 3 次。这件事让我体会到，把约定写成可勾验的清单，比口头对齐更能减少重复劳动。' },
        { question: '描述一次你和团队意见不一致的经历，你如何推进并达成共识？', answer: '用 STAR：情境（组件方案分歧）→ 任务（两周内定稿）→ 行动（做两个方案的小 demo，用加载耗时与维护成本对比）→ 结果（按数据选型并沉淀决策记录）。', modelAnswer: '做二手平台时，我和队友在组件方案上有分歧：他主张按页面各写一套，我主张抽通用组件。当时要求两周内定稿，我没有坚持口头争论，而是各做一个小 demo，用同一份商品数据对比加载耗时和代码行数，再列出后续改需求时两种方案各要动多少文件。数据摆出来后，队友认可通用组件在维护成本上更优，我们按这个方案落地，并把对比结论写进决策记录。后来搜索组件复用确实省了不少重复代码。' },
        { question: '为什么想来做前端开发实习生？入职后第一个月你最想解决什么？', answer: '动机落到已验证的兴趣（两段前端项目交付），首月目标具体化：熟悉代码库与发布流程，先从一个可量化的小痛点入手，如首屏加载或组件复用率。', modelAnswer: '我想做前端实习，是因为兴趣已经被验证过：我完整交付过校园二手交易平台和运营后台改版两段前端经历，从架构拆分到性能优化都亲手做过，确认自己喜欢也擅长这件事。入职第一个月，我计划先熟悉代码库和发布流程，跟着导师走完一次完整上线；同时找一个可量化的小痛点入手，比如首屏加载时间或组件复用率，用实测数据做前后对比，争取在月内交付一个看得见的小改进。' },
      ] })
      else if (sys.includes('简历诊断补齐助手')) content = JSON.stringify({
        summary: '共 4 个模块，结构完整；一段课程实践可整理为项目经历，实习量化与自我评价仍可加强。',
        direction: '计算机科学与技术',
        gaps: [
          { kind: 'project', title: '课程实践可整理为项目经历', detail: '教育背景中的 Web 开发课程可整理为独立项目段，按背景 / 职责 / 结果三行呈现。草稿已按你的课程信息生成，核对后保存。', reference: '方向范式：项目经历＝项目背景／我的职责／行动与结果', severity: 'high', draft: { type: 'project', title: '项目经历', organization: 'Web 开发课程实践', role: '独立完成', period: '2025.09 — 2025.12', description: '项目背景：课程要求完成一个可交互的 Web 应用，自选题目并独立完成\n我的职责：负责需求拆解、页面开发与最终部署演示\n行动与结果：按周迭代完成全部功能，课程答辩获优秀评级' } },
          { kind: 'quantify', title: '实习描述缺少可验证数字', detail: '「联调返工次数下降约一半」建议改为具体前后对比，例如从每周 6 次降至 3 次，只使用真实数据。', reference: '范文量化句式：效率从 X 到 Y／比率提升 N%', severity: 'medium', draft: null },
          { kind: 'profile', title: '自我评价可更聚焦岗位', detail: '当前自我评价偏重经历罗列，可按「知识基础 → 实战能力 → 协作方法 → 价值导向」四段式重写，突出前端岗位匹配。', reference: '方向范式：自我评价四段式 80-120 字', severity: 'low', draft: null },
        ],
      })
      else if (sys.includes('简历诊断助手')) content = '{"weaknesses":["缺少量化"],"recommendations":[{"name":"vuejs/core","reason":"补足框架原理","url":"https://github.com/vuejs/core"}]}'
    } catch {}
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ choices: [{ message: { content: '```json\n' + content + '\n```' } }] }))
  })
})

server.listen(8793, '127.0.0.1', () => console.log('[canned-upstream] listening on :8793'))
