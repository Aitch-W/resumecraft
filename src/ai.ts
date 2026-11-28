import { projects } from './data'
import type { ModuleType, Profile, Resume, ResumeModule, ResumeTemplate } from './types'

const skillDictionary = [
  'React', 'Vue', 'TypeScript', 'JavaScript', 'Node.js', 'Python', 'Java', 'SQL', 'MySQL',
  '数据分析', '用户研究', '产品设计', 'Figma', 'Axure', '运营', '增长', '营销', '财务', '会计',
  '审计', '供应链', '物流', '人力资源', '招聘', '护理', '临床', '电气', '自动化', 'PLC', '机械',
  'CAD', '英语', 'CET-6', '项目管理', '敏捷', 'Scrum', 'Git', 'Linux', 'Docker', 'Kubernetes',
  'AI', '大模型', '提示词', '测试', '自动化测试', '前端', '后端', '全栈', '移动端', '小程序',
  '可视化', 'Excel', 'PPT', 'Word', '沟通', '协作', '复盘', '文档',
]

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function extractKeywords(jd: string) {
  const lower = jd.toLowerCase()
  return skillDictionary.filter(skill => {
    if (/^[\x20-\x7e]+$/.test(skill)) {
      return new RegExp(`(?<![a-z0-9])${escapeRegExp(skill.toLowerCase())}(?![a-z0-9])`, 'i').test(jd)
    }
    return lower.includes(skill.toLowerCase())
  }).slice(0, 8)
}

export function extractRole(jd: string) {
  const match = jd.match(/(?:岗位|职位|招聘)[:：]\s*([^\n,，。;；]+)/)
  if (match) return match[1].trim().slice(0, 30)
  const firstLine = jd.split('\n').map(line => line.trim()).find(Boolean)
  return firstLine?.slice(0, 30) ?? ''
}

function modulePriority(module: ResumeModule, jd: string) {
  if (jd.includes('实习') && module.type === 'internship') return 0
  if (jd.includes('项目') && module.type === 'project') return 1
  if (module.type === 'project') return 2
  if (module.type === 'internship') return 3
  if (module.type === 'education') return 4
  if (module.type === 'skills') return 5
  return 6
}

export interface JdGenerationResult {
  resume: Resume
  keywords: string[]
  score: number
  changes: string[]
}

export function generateJdResume(resume: Resume, jd: string): JdGenerationResult {
  const keywords = extractKeywords(jd)
  const role = extractRole(jd) || resume.profile.title
  const changes: string[] = []
  let modules = [...resume.modules]

  const skillsIndex = modules.findIndex(module => module.type === 'skills')
  const keywordLine = keywords.length ? keywords.join(' / ') : '岗位相关技能'
  if (skillsIndex >= 0) {
    const skills = modules[skillsIndex]
    modules[skillsIndex] = { ...skills, description: `${keywordLine}\n${skills.description}`.trim() }
    changes.push('技能模块已对齐 JD 关键词')
  } else {
    modules.push({ id: crypto.randomUUID(), type: 'skills', title: '技能与证书', organization: '', period: '', description: keywordLine })
    changes.push('新增技能与证书模块')
  }

  if (jd.includes('项目') && !modules.some(module => module.type === 'project')) {
    const source = modules.find(module => module.type === 'internship' || module.type === 'custom')
    modules.push({
      id: crypto.randomUUID(),
      type: 'project',
      title: '项目经历',
      organization: source?.organization || `${role}相关实践`,
      period: source?.period || '',
      description: projectifyDescription(source?.description || resume.profile.summary, source?.organization || `${role}相关实践`),
    })
    changes.push('补充了一段与 JD 匹配的项目经历')
  }

  modules = modules
    .map((module, index) => ({ module, index }))
    .sort((a, b) => modulePriority(a.module, jd) - modulePriority(b.module, jd) || a.index - b.index)
    .map(item => item.module)
  changes.push('模块顺序已按 JD 重点重排')

  if (keywords.length) {
    modules = modules.map(module => {
      if (module.type === 'skills' || !module.description) return module
      const [first, ...rest] = module.description.split('\n')
      return { ...module, description: [`聚焦 ${keywords.slice(0, 3).join('、')}：${first}`, ...rest].join('\n') }
    })
    changes.push('经历描述已突出匹配关键词')
  }

  const summary = resume.profile.summary
    ? `${resume.profile.summary} 目标岗位：${role}。`
    : `目标岗位：${role}。`
  const score = Math.min(96, 58 + keywords.length * 6 + (modules.some(module => module.type === 'project') ? 8 : 0))

  return {
    resume: {
      ...resume,
      profile: { ...resume.profile, title: role, summary },
      modules,
      updatedAt: new Date().toISOString(),
    },
    keywords,
    score,
    changes,
  }
}

export function polishDescription(text: string) {
  const lines = text.split('\n').map(line => line.trim()).filter(Boolean)
  if (!lines.length) return '负责梳理目标与关键行动，记录可验证的结果。'
  return lines
    .map(line => line
      .replace(/^参与/, '深度参与')
      .replace(/^协助/, '协同推进')
      .replace(/^帮助/, '支持')
      .replace(/\s+/g, ' '))
    .map(line => (/[。.!！?]$/.test(line) ? line : `${line}。`))
    .join('\n')
}

export function projectifyDescription(text: string, organization: string) {
  const lines = text.split('\n').map(line => line.trim()).filter(Boolean)
  const background = `项目背景：${organization || '个人实践'}，把一段经历整理为可展示的项目成果。`
  const duty = `我的职责：${lines[0] || '明确目标、拆解任务并推进落地。'}`
  const result = `行动与结果：${lines.slice(1).join('；') || '梳理关键步骤，沉淀可复用方法，并记录可验证结果。'}`
  return [background, duty, result].join('\n')
}

export function projectifyModule(module: ResumeModule): ResumeModule {
  return {
    ...module,
    type: 'project',
    title: '项目经历',
    organization: module.organization || '个人项目',
    description: projectifyDescription(module.description, module.organization),
  }
}

export interface ImportDemoResult {
  kind?: 'resume' | 'template'
  profile: Partial<Profile>
  modules: Omit<ResumeModule, 'id'>[]
  template: Partial<ResumeTemplate>
}

// 人工审核的固定演示结果：识图接口不可用 / 超限时使用，界面持续标注「演示结果 · 非实时生成」。
export function demoImport(): ImportDemoResult {
  return {
    profile: {
      name: '林晓满',
      nameEn: 'Xiaoman Lin',
      gender: '女',
      age: '21',
      title: '前端开发实习生',
      phone: '180-0000-0000',
      email: 'xiaoman@example.com',
      salary: '4-6K',
      freshGrad: '是',
      gradYear: '2027',
      workYears: '',
      base: '杭州',
      remote: false,
      arrival: '可立即到岗',
      duration: '6个月以上长期实习',
      daysPerWeek: '一周 4 天',
      summary: '计算机科学与技术专业应届生，熟悉 React 与 TypeScript，有两段完整项目交付经历，重视代码质量与复盘。',
    },
    modules: [
      { type: 'education', title: '教育背景', organization: '计算机学院', role: '', period: '2023.09 — 2027.06', description: '主修课程：数据结构、操作系统、计算机网络、Web 开发\nGPA 3.6/4.0，获校级奖学金两次', school: '示例大学', degree: '本科', major: '计算机科学与技术' },
      { type: 'project', title: '项目经历', organization: '校园二手交易平台', role: '前端负责人', period: '2025.03 — 2025.06', description: '项目背景：解决校内二手信息分散问题，搭建发布与搜索一体化平台\n我的职责：负责前端架构与组件库，协调 3 人小组排期\n行动与结果：上线 8 周累计发布 1200+ 条商品，搜索响应从 1.4s 降至 0.4s' },
      { type: 'internship', title: '实习经历', organization: '示例科技', role: '前端实习生', period: '2025.07 — 2025.09', description: '参与运营后台改版，独立完成 6 个页面与 12 个通用组件\n推动接口联调清单化，联调返工次数下降约一半' },
      { type: 'skills', title: '技能与证书', organization: '', role: '', period: '', description: '技术：React / TypeScript / Node.js\n工具：Git / Figma / Vite\n证书：CET-6' },
    ],
    template: { accent: '#0f9e8e', layout: 'classic-left', photo: 'rect-right', columns: 1, sectionBand: true, sectionEn: 'right', nameSize: 'lg', headingSize: 'sm' },
  }
}

export interface InterviewQuestion { question: string; answer: string; modelAnswer?: string }

export function generateInterviewQuestions(resume: Resume, jd: string): InterviewQuestion[] {
  const keywords = extractKeywords(jd)
  const role = extractRole(jd) || resume.profile.title || '目标岗位'
  const keyword = keywords[0] || '岗位核心技能'
  const experience = resume.modules.find(m => m.type === 'project') ?? resume.modules.find(m => m.type === 'internship')
  const org = experience?.organization || '一段课程项目'
  return [
    {
      question: `请介绍一个与「${role}」最相关的项目，你具体负责哪一部分？`,
      answer: '按「背景-职责-结果」三段回答：先一句话说清项目解决的问题，再讲你独立负责的模块与技术选型理由，最后用可验证的结果收尾（性能、规模或用户反馈），避免只罗列工作量。',
      modelAnswer: `我介绍「${org}」这段经历。当时要解决的问题是信息分散、流程靠人工拼接，目标是在有限时间内做出一个能真实使用的完整产品。我负责需求拆解与核心功能实现：先把主流程跑通，再按周迭代补齐细节，遇到方案分歧时用小型验证对比后定稿。最终按期交付全部功能并投入实际使用，上线后根据反馈做了一轮优化，核心流程的完成效率明显提升。这段经历让我完整走过了从需求到交付的全过程，也沉淀了可复用的组件与文档。（示范回答：请替换为你的真实项目与数据）`,
    },
    {
      question: `JD 提到「${keyword}」，你在哪段经历中使用过它？结果如何验证？`,
      answer: `先指出简历中哪段经历真实用过「${keyword}」，描述当时遇到的具体问题与解决步骤，再给出验证方式（测试报告、前后数据对比或上线反馈）；不熟悉的细节直接说明，补充学习计划。`,
      modelAnswer: `我在「${org}」中真实使用过「${keyword}」。当时遇到的具体问题是功能越加越乱、改动容易牵连其他模块，我用它把公共逻辑抽成独立单元，先补上关键路径的测试，再逐步替换旧实现。验证方式有两层：一是自动化测试覆盖核心场景，二是上线前后对比关键操作的耗时与出错率，确认改进真实有效。如果追问更深的底层细节，我会如实说明目前掌握到的程度，并给出正在推进的学习计划。（示范回答：请替换为你的真实经历与验证数据）`,
    },
    {
      question: '如果入职后第一个月只能优先解决一个问题，你会选择什么？为什么？',
      answer: '选一个与岗位目标直接相关、可快速验证的小切口：先复现问题并给出量化基线，再提出两周内可落地的方案与衡量指标，体现优先级判断力，而不是泛泛表达热情。',
      modelAnswer: `我会先花一周熟悉代码库与发布流程，同时收集团队当前最痛的一个小问题，比如某个高频页面的加载耗时或重复的人工操作。选择它的标准是：与「${role}」的核心目标直接相关、两周内可落地、效果能用数据验证。确定后我会先记录量化基线，再给出最小改动方案并和导师对齐，落地后用前后数据复盘。这样第一个月既有可见产出，也建立起对业务的判断依据，而不是泛泛表达热情。（示范回答：请结合目标岗位真实业务调整）`,
    },
    {
      question: '描述一次你和团队意见不一致的经历，你如何推进并达成共识？',
      answer: '用 STAR 结构：一句话交代分歧背景与你的职责，重点讲你如何用数据、原型或小实验对齐评判标准，最后说明达成的结果与沉淀下来的机制（文档、清单或复盘）。',
      modelAnswer: `在「${org}」里，我和队友在实现方案上产生过分歧：一方主张快速上线，一方主张先做完整重构，双方各执一词。我的做法是把争论落到可比较的标准上：用半天时间各做一个最小验证，对比开发耗时、运行表现与后续维护成本，再拉上负责人一起看结果。最终我们选择了折中方案：先上线主流程，把重构拆进后续迭代。事后我把这次决策过程写成简短记录，团队之后遇到类似分歧都会先对齐评判标准再讨论，减少了反复争论。（示范回答：请替换为你的真实分歧与结果）`,
    },
    {
      question: `你会用哪些指标判断「${keyword}」相关方案是否有效？`,
      answer: `给出 2-3 个层次不同的指标：一个结果指标（如转化率、耗时、签约数）、一个过程指标（如覆盖率、错误率、完成率），并说明数据如何采集、多久复盘一次、未达预期时的调整方向。`,
      modelAnswer: `我会分两层设指标。结果指标看最终价值：比如关键流程耗时、任务完成率或转化数量，这类指标直接回答「方案有没有用」。过程指标看执行质量：比如测试覆盖率、错误率、复用率，用来定位问题出在哪一环。数据采集上，优先用已有埋点与日志，缺失的先补最小埋点；每周复盘一次趋势，上线后前两周加密观察。如果结果指标未达预期，我会先核对过程指标找瓶颈，再决定是调整方案还是回滚，而不是只看单一数字下结论。（示范回答：请结合你的真实项目指标调整）`,
    },
  ]
}

export interface InterviewGrade {
  score: number
  feedback: string
  strengths: string[]
  improvements: string[]
}

export function gradeInterviewAnswer(answer: string): InterviewGrade {
  const text = answer.trim()
  const hasResult = /\d|结果|提升|降低|完成|上线|获得|验证/.test(text)
  const hasAction = /负责|主导|独立|推动|搭建|拆解|协调|复盘|使用|通过/.test(text)
  const score = Math.min(92, (text.length < 12 ? 32 : 48) + Math.min(18, Math.floor(text.length / 12)) + (hasAction ? 12 : 0) + (hasResult ? 14 : 0))
  return {
    score,
    feedback: text.length < 12
      ? '当前回答较短，尚未交代完整情境与你的具体行动。建议补充你负责的部分、关键做法和最终结果。'
      : hasResult
        ? '回答说明了你的行动与结果，结构比较完整。可以进一步补充方案取舍和结果验证方式，让面试官更容易判断你的贡献。'
        : '回答已经描述了主要行动，但结果还不够具体。建议补充交付物、验证方式或前后变化，只使用真实经历与数据。',
    strengths: [
      ...(hasAction ? ['说明了个人承担的具体行动'] : ['回答了问题涉及的主题']),
      ...(hasResult ? ['包含结果或验证信息'] : []),
    ],
    improvements: [
      ...(text.length < 60 ? ['按情境、行动、结果补充必要细节'] : []),
      ...(!hasResult ? ['补充真实结果或验证方式'] : ['补充一次关键方案取舍']),
    ],
  }
}

export type DiagnoseGapKind = 'project' | 'quantify' | 'skills' | 'profile' | 'education' | 'structure'
export type DiagnoseSeverity = 'high' | 'medium' | 'low'

export interface DiagnoseGap {
  kind: DiagnoseGapKind
  title: string
  detail: string
  reference: string
  severity: DiagnoseSeverity
  draft: Omit<ResumeModule, 'id'> | null
}

export interface DiagnoseResult {
  summary: string
  direction: string
  gaps: DiagnoseGap[]
}

const DIAG_KINDS: DiagnoseGapKind[] = ['project', 'quantify', 'skills', 'profile', 'education', 'structure']
const MODULE_TYPES: ModuleType[] = ['education', 'internship', 'project', 'skills', 'custom']

export function toDiagnoseResult(result: Record<string, unknown>): DiagnoseResult {
  const raw = Array.isArray(result.gaps) ? result.gaps as Record<string, unknown>[] : []
  return {
    summary: String(result.summary ?? ''),
    direction: String(result.direction ?? ''),
    gaps: raw.slice(0, 6).map(g => {
      const d = g.draft as Record<string, unknown> | null | undefined
      const draft = d && typeof d === 'object' && String(d.description ?? '').trim()
        ? {
            type: MODULE_TYPES.includes(d.type as ModuleType) ? d.type as ModuleType : 'custom',
            title: String(d.title ?? ''),
            organization: String(d.organization ?? ''),
            role: String(d.role ?? ''),
            period: String(d.period ?? ''),
            description: String(d.description ?? ''),
          }
        : null
      return {
        kind: DIAG_KINDS.includes(g.kind as DiagnoseGapKind) ? g.kind as DiagnoseGapKind : 'structure',
        title: String(g.title ?? ''),
        detail: String(g.detail ?? ''),
        reference: String(g.reference ?? ''),
        severity: (['high', 'medium', 'low'] as DiagnoseSeverity[]).includes(g.severity as DiagnoseSeverity) ? g.severity as DiagnoseSeverity : 'medium',
        draft,
      }
    }),
  }
}

const demoDirections: [RegExp, string][] = [
  [/前端|Web|React|Vue/i, '计算机科学与技术'],
  [/后端|Java|服务端|算法/, '计算机'],
  [/数据分析|数据科学|统计/, '统计学'],
  [/产品|运营|工商/, '工商管理'],
  [/新媒体|内容|传播|广告/, '网络与新媒体'],
  [/机械|自动化/, '机械自动化'],
  [/土木|结构|建筑/, '土木工程'],
  [/护理|临床|医学/, '护理学'],
  [/会计|审计|财务/, '会计学'],
  [/金融|投资|银行/, '金融学'],
  [/人力|招聘|HR/i, '人力资源管理'],
  [/营销|市场|销售/, '市场营销'],
  [/电气|PLC|电子/i, '电气工程及其自动化'],
  [/英语|翻译|外贸/, '英语'],
  [/法学|法律|律师/, '法学'],
  [/物流|供应链/, '物流管理'],
  [/化学|材料/, '化学'],
]

// 人工审核的固定演示逻辑：超限时按同一套范式规则本地诊断，界面持续标注「演示结果 · 非实时生成」。
export function diagnoseResume(resume: Resume): DiagnoseResult {
  const modules = resume.modules
  const direction = demoDirections.find(([re]) => re.test(`${resume.profile.title} ${resume.profile.summary}`))?.[1] ?? ''
  const gaps: DiagnoseGap[] = []
  const experiences = modules.filter(m => m.type === 'internship' || m.type === 'project' || m.type === 'custom')

  if (!modules.some(m => m.type === 'project')) {
    const source = modules.find(m => (m.type === 'internship' || m.type === 'custom') && m.description.trim())
    gaps.push({
      kind: 'project',
      severity: 'high',
      title: '缺少项目经历',
      detail: source
        ? `范文普遍把完整交付单独成段。可把「${source.title || source.organization || '这段经历'}」整理为项目经历，按背景 / 职责 / 结果三行呈现。`
        : '范文普遍包含独立项目段。建议把课程作业、竞赛或开源实践整理成项目经历，写清背景、职责与可验证的结果。',
      reference: '方向范式：项目经历＝项目背景／我的职责／行动与结果三行',
      draft: source
        ? { type: 'project', title: '项目经历', organization: source.organization || '个人项目', role: source.role ?? '', period: source.period, description: projectifyDescription(source.description, source.organization || '个人项目') }
        : null,
    })
  }

  if (!modules.some(m => m.type === 'skills')) {
    const keywords = extractKeywords(`${modules.map(m => m.description).join('\n')}\n${resume.profile.summary}`)
    gaps.push({
      kind: 'skills',
      severity: 'medium',
      title: '缺少技能与证书模块',
      detail: keywords.length
        ? '范文按组呈现技能。已从你的经历中提取到技能词，核对后补入，只保留确实具备的项。'
        : '范文按「技术 / 工具 / 证书」分组呈现技能。请添加技能模块，只填写你确实具备的技能与已获证书。',
      reference: '方向范式：技能按组呈现，组内按岗位相关度排序',
      draft: keywords.length
        ? { type: 'skills', title: '技能与证书', organization: '', role: '', period: '', description: `技术：${keywords.join(' / ')}` }
        : null,
    })
  }

  const unquantified = experiences.filter(m => m.description.trim() && !/\d/.test(m.description))
  if (unquantified.length) {
    gaps.push({
      kind: 'quantify',
      severity: 'medium',
      title: '经历描述缺少量化结果',
      detail: `「${unquantified.slice(0, 2).map(m => m.title || m.organization || '未命名经历').join('、')}」${unquantified.length > 2 ? ` 等 ${unquantified.length} 段经历` : ''}没有数字支撑。补充规模、效率或比率，只使用真实数据。`,
      reference: '范文量化句式：规模 N+／从 X 到 Y／提升 N%',
      draft: null,
    })
  }

  if (resume.profile.summary.trim().length < 20) {
    gaps.push({
      kind: 'profile',
      severity: 'medium',
      title: '自我评价缺失或过短',
      detail: '门头缺少自我评价。按「知识基础 → 实战能力 → 协作方法 → 价值导向」写 80-120 字，用能力陈述代替形容词堆砌。',
      reference: '方向范式：自我评价四段式，80-120 字',
      draft: null,
    })
  }

  const education = modules.find(m => m.type === 'education')
  if (!education) {
    gaps.push({
      kind: 'education',
      severity: 'high',
      title: '缺少教育背景',
      detail: '应届生范文均以教育背景开头。请添加院校、学历层次、专业与起止时间，这三项在范文中均为加粗行。',
      reference: '方向范式：教育背景前置，院校／学历／专业齐全',
      draft: null,
    })
  } else if (!education.school?.trim() || !education.degree?.trim() || !education.major?.trim()) {
    gaps.push({
      kind: 'education',
      severity: 'low',
      title: '教育背景信息不完整',
      detail: '院校、学历层次或专业仍有空缺，点击教育背景卡片补齐，保持与范文一致的加粗三要素。',
      reference: '方向范式：院校／学历／专业三项齐全',
      draft: null,
    })
  }

  if (modules.length < 3) {
    gaps.push({
      kind: 'structure',
      severity: 'low',
      title: '模块数量偏少',
      detail: '范文通常包含教育、经历、技能等 4 个以上模块。可用右下角加号添加，或先补齐上方诊断出的草稿。',
      reference: '方向范式：模块顺序与完整度',
      draft: null,
    })
  }

  const order: Record<DiagnoseSeverity, number> = { high: 0, medium: 1, low: 2 }
  gaps.sort((a, b) => order[a.severity] - order[b.severity])
  const picked = gaps.slice(0, 6)
  const summary = picked.length
    ? `共 ${modules.length} 个模块，发现 ${picked.length} 处缺口：${picked.slice(0, 2).map(g => g.title).join('、')}${picked.length > 2 ? ' 等' : ''}。补齐后结构更接近范文范式。`
    : `共 ${modules.length} 个模块，结构完整、量化充分，与${direction ? `${direction}方向` : '目标方向'}范文范式基本一致，保持当前内容即可。`
  return { summary, direction, gaps: picked }
}

export interface OpenSourceRepo {
  name: string
  fullName: string
  url: string
  stars: number
  language: string
  reason: string
  firstStep: string
}

export interface OpenSourceResult { summary: string; repos: OpenSourceRepo[] }

export function toOpenSourceResult(result: Record<string, unknown>): OpenSourceResult {
  const repos = Array.isArray(result.repos) ? result.repos : []
  return {
    summary: String(result.summary ?? ''),
    repos: repos.slice(0, 3).map(r => {
      const repo = r as Record<string, unknown>
      return {
        name: String(repo.name ?? ''),
        fullName: String(repo.fullName ?? ''),
        url: String(repo.url ?? ''),
        stars: Number(repo.stars) || 0,
        language: String(repo.language ?? ''),
        reason: String(repo.reason ?? ''),
        firstStep: String(repo.firstStep ?? ''),
      }
    }).filter(repo => repo.url.startsWith('https://github.com/')),
  }
}

const OS_TERM_MAP: Record<string, string> = {
  前端: 'frontend', 后端: 'backend', 全栈: 'fullstack', 移动端: 'mobile', 小程序: 'miniprogram',
  数据分析: 'data-analysis', 可视化: 'visualization', 测试: 'testing', 自动化测试: 'testing',
  自动化: 'automation', 大模型: 'llm', 提示词: 'prompt-engineering', 产品设计: 'product-design',
  用户研究: 'user-research', 项目管理: 'project-management', 文档: 'documentation', 机械: 'mechanical',
}

// GitHub 检索词：优先简历里的英文技术词，中文方向词映射为英文主题词。
export function openSourceTerms(resume: Resume): string[] {
  const text = `${resume.profile.title} ${resume.profile.summary} ${resume.modules.map(m => `${m.organization} ${m.description}`).join(' ')}`
  const picked: string[] = []
  for (const keyword of extractKeywords(text)) {
    const term = /^[\x20-\x7e]+$/.test(keyword) ? keyword : OS_TERM_MAP[keyword]
    if (term && !picked.includes(term)) picked.push(term)
    if (picked.length >= 3) break
  }
  return picked
}

const OS_DEMO_NOTES: Record<string, { reason: string; firstStep: string }> = {
  p1: { reason: '简历缺少可验证的协作经历。这个仓库用一次真实 PR 走完 fork、分支、提交、评审全流程，贡献记录可直接写进项目经历。', firstStep: '按 README 添加自己的名字到 Contributors 列表，提交第一个 PR，熟悉评审与合并流程。' },
  p2: { reason: '课程项目偏练习性质，缺少真实产品贡献。参与这个大型教育平台的文档与课程修复，能积累可写进简历的开源协作事实。', firstStep: '从 contribute 文档跑通本地环境，在 issue 区认领一个标记为 help wanted 的课程内容修复。' },
  p3: { reason: '简历以 React 为主技能但缺少框架级实践。从文档纠错与 issue 复现入手，能补上「理解框架工程实践」这一缺口。', firstStep: '阅读 reactjs.org 文档贡献指南，先提交一处文档修正，再尝试复现一个带复现步骤的 issue。' },
  p4: { reason: '项目经历缺少工程化深度。这个构建工具仓库的插件生态适合补一段「工具链优化」的可量化经历。', firstStep: '跑通 playground 示例，从 good first issue 里认领一个插件或文档类小改动。' },
  p5: { reason: '缺少大型代码库阅读经验。这个编辑器仓库的扩展机制文档完善，适合补一段可验证的工具开发经历。', firstStep: '按 wiki 跑通开发环境，做一个最小扩展（命令或主题），再认领一个 good first issue。' },
  p6: { reason: '简历偏页面开发，缺少全栈与渲染策略实践。这个框架仓库的示例与文档贡献能补足服务端渲染相关经历。', firstStep: '阅读 contributing 指南，从 examples 目录的示例修复或文档改进开始提交 PR。' },
  p7: { reason: '技能写了 Node.js 但缺少运行时层面的实践。从文档与测试入手参与这个仓库，能补上服务端基础设施的真实贡献。', firstStep: '阅读 doc/contributing 指南，先修正一处文档或补充一个测试用例，熟悉提交流程。' },
  p8: { reason: '缺少可展示的效率工具实践。这个命令行框架的主题与插件门槛低，贡献后可写成一段真实的开源经历。', firstStep: '按 wiki 开发一个最小主题或插件，提交到插件目录并走完评审流程。' },
}

// 人工审核的固定演示数据：超限时用精选仓库兜底，界面持续标注「演示结果 · 非实时生成」。
export function demoOpenSource(resume: Resume): OpenSourceResult {
  const terms = openSourceTerms(resume).map(term => term.toLowerCase())
  const scored = projects.map(project => ({
    project,
    hits: project.skills.filter(skill => terms.some(term => skill.toLowerCase().includes(term) || term.includes(skill.toLowerCase()))).length,
  })).sort((a, b) => b.hits - a.hits)
  const repos = scored.slice(0, 3).map(({ project }) => {
    const note = OS_DEMO_NOTES[project.id] ?? { reason: project.description, firstStep: '阅读仓库 README 与贡献指南，认领一个入门级 issue。' }
    return { name: project.name, fullName: project.url.replace('https://github.com/', ''), url: project.url, stars: 0, language: '', reason: note.reason, firstStep: note.firstStep }
  })
  return { summary: '演示数据：来自人工精选的开源仓库清单，非 GitHub 实时检索。次数恢复或配置接口后，将自动切换为实时搜索 + AI 匹配。', repos }
}

export const DEMO_JD_TEXT = '岗位：前端开发实习生\n岗位职责：\n1. 参与移动端 Web 页面开发与通用组件维护；\n2. 配合完成性能优化、联调与上线复盘。\n任职要求：\n1. 熟悉 React、TypeScript，了解 Git 协作流程；\n2. 有完整项目或实习经历者优先，重视代码质量。'

const jdModuleLabels: Record<ModuleType, string> = {
  education: '教育背景', internship: '实习经历', project: '项目经历', skills: '技能与证书', custom: '自定义模块',
}

export function applyJdResult(base: Resume, result: Record<string, unknown>): Resume {
  const rawModules = Array.isArray(result.modules) ? result.modules as Record<string, unknown>[] : []
  const profile = (result.profile ?? {}) as Record<string, unknown>
  const modules = rawModules.length
    ? rawModules.map(m => {
        const type = (['education', 'internship', 'project', 'skills', 'custom'] as ModuleType[]).includes(m.type as ModuleType) ? m.type as ModuleType : 'custom'
        return {
          id: crypto.randomUUID(),
          type,
          title: String(m.title || jdModuleLabels[type]),
          organization: String(m.organization ?? ''),
          role: String(m.role ?? ''),
          period: String(m.period ?? ''),
          description: String(m.description ?? ''),
          school: String(m.school ?? ''),
          degree: String(m.degree ?? ''),
          major: String(m.major ?? ''),
        }
      })
    : base.modules
  return {
    ...base,
    profile: { ...base.profile, title: String(profile.title || base.profile.title), summary: String(profile.summary || base.profile.summary) },
    modules,
    updatedAt: new Date().toISOString(),
  }
}