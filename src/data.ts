import type { OpenSourceProject, Profile, Resume, ResumeModule, ResumeTemplate } from './types'

export const templates: ResumeTemplate[] = [
  { id: 'xu-001', source: 1, name: '模板 001', description: '经典单栏 · 圆照居右 · 中英标题', accent: '#1f2937', layout: 'classic', photo: 'circle-right', sectionEn: 'inline', nameSize: 'sm' },
  { id: 'xu-002', source: 2, name: '模板 002', description: '经典单栏 · 超大姓名 · 中英标题', accent: '#111827', layout: 'classic', photo: 'circle-right', sectionEn: 'inline', nameSize: 'xl' },
  { id: 'xu-003', source: 3, name: '模板 003', description: '经典单栏 · 圆照居左 · 中英标题', accent: '#1f2937', layout: 'classic-left', photo: 'circle-left', sectionEn: 'inline', nameSize: 'sm' },
  { id: 'xu-004', source: 4, name: '模板 004', description: '经典单栏 · 超大姓名 · 圆照居左', accent: '#111827', layout: 'classic-left', photo: 'circle-left', sectionEn: 'inline', nameSize: 'xl' },
  { id: 'xu-005', source: 5, name: '模板 005', description: '高密度经历 · 方照居右 · 英文右标题', accent: '#1f2937', layout: 'classic', photo: 'rect-right', density: 'compact', sectionEn: 'right', nameSize: 'md' },
  { id: 'xu-006', source: 6, name: '模板 006', description: '经典单栏 · 超大姓名 · 方照居右', accent: '#1f2937', layout: 'classic', photo: 'rect-right', sectionEn: 'right', nameSize: 'xl' },
  { id: 'xu-007', source: 7, name: '模板 007', description: '经典单栏 · 方照居左 · 英文右标题', accent: '#111827', layout: 'classic-left', photo: 'rect-left', sectionEn: 'right', nameSize: 'md' },
  { id: 'xu-008', source: 8, name: '模板 008', description: '居中标题 · 超大姓名 · 方照居左', accent: '#1f2937', layout: 'centered', photo: 'rect-left', sectionEn: 'right', nameSize: 'xl' },
  { id: 'xu-009', source: 9, name: '模板 009', description: '浅灰横幅 · 方照居左 · 中英标题', accent: '#4b5563', layout: 'banner', photo: 'rect-left', bannerTone: 'gray', sectionEn: 'inline', nameSize: 'sm' },
  { id: 'xu-010', source: 10, name: '模板 010', description: '浅灰横幅 · 大姓名 · 圆照居左', accent: '#4b5563', layout: 'banner', photo: 'circle-left', bannerTone: 'gray', sectionEn: 'inline', nameSize: 'lg' },
  { id: 'xu-011', source: 11, name: '模板 011', description: '深色横幅+灰条 · 方照居左 · 纯中文', accent: '#3f3f46', layout: 'banner', photo: 'rect-left', bannerTone: 'dark', bannerStrip: true, sectionEn: 'none', nameSize: 'sm' },
  { id: 'xu-012', source: 12, name: '模板 012', description: '灰底联系条 · 圆照居左 · 纯中文', accent: '#4b5563', layout: 'classic-left', photo: 'circle-left', contactBand: true, sectionEn: 'none', nameSize: 'sm' },
  { id: 'xu-013', source: 13, name: '模板 013', description: '浅蓝横幅 · 方照居右 · 中英标题', accent: '#2f6fed', layout: 'banner', photo: 'rect-right', bannerTone: 'blue', sectionEn: 'inline', nameSize: 'sm' },
  { id: 'xu-014', source: 14, name: '模板 014', description: '浅蓝横幅 · 大姓名 · 圆照居右', accent: '#2f6fed', layout: 'banner', photo: 'circle-right', bannerTone: 'blue', sectionEn: 'inline', nameSize: 'lg' },
  { id: 'xu-015', source: 15, name: '模板 015', description: '深色横幅+灰条 · 双栏 · 英文右标题', accent: '#3f3f46', layout: 'banner-split', photo: 'rect-right', columns: 2, bannerTone: 'dark', bannerStrip: true, sectionEn: 'right', nameSize: 'md' },
  { id: 'xu-016', source: 16, name: '模板 016', description: '灰底联系条 · 右侧栏 · 英文右标题', accent: '#1f2937', layout: 'sidebar', photo: 'circle-right', columns: 2, sidebarSide: 'right', contactBand: true, sectionEn: 'right', nameSize: 'sm' },
  { id: 'xu-017', source: 17, name: '模板 017', description: '灰底细标题条 · 方照居右 · 英文右标题大姓名', accent: '#111827', layout: 'centered', photo: 'rect-right', sectionBand: true, headingSize: 'sm', sectionEn: 'right', nameSize: 'lg' },
  { id: 'xu-018', source: 18, name: '模板 018', description: '灰底细标题条 · 圆照居右 · 中英标题', accent: '#1f2937', layout: 'centered', photo: 'circle-right', sectionBand: true, headingSize: 'sm', sectionEn: 'inline', nameSize: 'md' },
  { id: 'xu-019', source: 19, name: '模板 019', description: '灰底细标题条 · 方照居左 · 纯中文超大姓名', accent: '#111827', layout: 'centered', photo: 'rect-left', sectionBand: true, headingSize: 'sm', sectionEn: 'none', nameSize: 'xl' },
  { id: 'xu-020', source: 20, name: '模板 020', description: '灰底细标题条 · 圆照居左 · 英文右标题', accent: '#1f2937', layout: 'centered', photo: 'circle-left', sectionBand: true, sectionEn: 'right', nameSize: 'lg' },
  { id: 'xu-021', source: 21, name: '模板 021', description: '经典单栏 · 方照居左 · 中英标题', accent: '#1f2937', layout: 'classic-left', photo: 'rect-left', sectionEn: 'inline', nameSize: 'sm' },
  { id: 'xu-022', source: 22, name: '模板 022', description: '经典单栏 · 方照居左 · 英文右标题大姓名', accent: '#111827', layout: 'classic-left', photo: 'rect-left', headingSize: 'sm', sectionEn: 'right', nameSize: 'lg' },
  { id: 'xu-023', source: 23, name: '模板 023', description: '经典单栏 · 方照居右 · 纯中文', accent: '#1f2937', layout: 'classic', photo: 'rect-right', sectionEn: 'none', nameSize: 'sm' },
  { id: 'xu-024', source: 24, name: '模板 024', description: '经典单栏 · 圆照居右 · 纯中文', accent: '#111827', layout: 'classic', photo: 'circle-right', sectionEn: 'none', nameSize: 'sm' },
  { id: 'xu-025', source: 25, name: '模板 025', description: '经典单栏 · 方照居左 · 小标题纯中文', accent: '#374151', layout: 'classic-left', photo: 'rect-left', headingSize: 'sm', sectionEn: 'none', nameSize: 'sm' },
  { id: 'xu-026', source: 26, name: '模板 026', description: '经典单栏 · 圆照居左 · 小标题纯中文', accent: '#374151', layout: 'classic-left', photo: 'circle-left', headingSize: 'sm', sectionEn: 'none', nameSize: 'md' },
  { id: 'xu-027', source: 27, name: '模板 027', description: '灰底联系条 · 方照居右 · 小标题纯中文', accent: '#374151', layout: 'classic', photo: 'rect-right', contactBand: true, headingSize: 'sm', sectionEn: 'none', nameSize: 'sm' },
  { id: 'xu-028', source: 28, name: '模板 028', description: '经典单栏 · 方照居右 · 英文右标题中等姓名', accent: '#1f2937', layout: 'classic', photo: 'rect-right', headingSize: 'sm', sectionEn: 'right', nameSize: 'md' },
  { id: 'xu-029', source: 29, name: '模板 029', description: '加高浅灰横幅 · 方照居左 · 小标题', accent: '#4b5563', layout: 'banner', photo: 'rect-left', bannerTone: 'gray', headingSize: 'sm', sectionEn: 'none', nameSize: 'md' },
  { id: 'xu-030', source: 30, name: '模板 030', description: '加高浅灰横幅 · 圆照居左 · 小标题', accent: '#4b5563', layout: 'banner', photo: 'circle-left', bannerTone: 'gray', headingSize: 'sm', sectionEn: 'none', nameSize: 'md' },
  { id: 'xu-031', source: 31, name: '模板 031', description: '灰底细标题条 · 圆照居右 · 英文右标题', accent: '#111827', layout: 'classic', photo: 'circle-right', sectionBand: true, headingSize: 'sm', sectionEn: 'right', nameSize: 'lg' },
  { id: 'xu-032', source: 32, name: '模板 032', description: '大圆照居右 · 小标题 · 纯中文', accent: '#374151', layout: 'classic', photo: 'circle-right', headingSize: 'sm', sectionEn: 'none', nameSize: 'md' },
  { id: 'xu-033', source: 33, name: '模板 033', description: '左侧灰栏 · 方照 · 小标题纯中文', accent: '#374151', layout: 'sidebar', photo: 'rect-left', columns: 2, sidebarSide: 'left', headingSize: 'sm', sectionEn: 'none', nameSize: 'md' },
  { id: 'xu-034', source: 34, name: '模板 034', description: '左侧灰栏 · 圆照 · 中英标题大姓名', accent: '#374151', layout: 'sidebar', photo: 'circle-left', columns: 2, sidebarSide: 'left', sectionEn: 'inline', nameSize: 'lg' },
  { id: 'xu-035', source: 35, name: '模板 035', description: '浅蓝横幅 · 方照居右 · 英文右标题', accent: '#2f6fed', layout: 'banner', photo: 'rect-right', bannerTone: 'blue', sectionEn: 'right', nameSize: 'lg' },
  { id: 'xu-036', source: 36, name: '模板 036', description: '浅蓝横幅 · 圆照居右 · 小标题超大姓名', accent: '#2f6fed', layout: 'banner', photo: 'circle-right', bannerTone: 'blue', headingSize: 'sm', sectionEn: 'inline', nameSize: 'xl' },
  { id: 'xu-037', source: 37, name: '模板 037', description: '浅灰横幅+细标题条 · 方照居左 · 英文右标题', accent: '#4b5563', layout: 'banner', photo: 'rect-left', bannerTone: 'gray', sectionBand: true, sectionEn: 'right', nameSize: 'lg' },
  { id: 'xu-038', source: 38, name: '模板 038', description: '浅灰横幅+细标题条 · 圆照居左 · 小标题中英标题', accent: '#4b5563', layout: 'banner', photo: 'circle-left', bannerTone: 'gray', sectionBand: true, headingSize: 'sm', sectionEn: 'inline', nameSize: 'md' },
  { id: 'xu-039', source: 39, name: '模板 039', description: '经典单栏 · 方照居右 · 英文右标题', accent: '#1f2937', layout: 'classic', photo: 'rect-right', sectionEn: 'right', nameSize: 'lg' },
  { id: 'xu-040', source: 40, name: '模板 040', description: '经典单栏 · 圆照居右 · 英文右标题', accent: '#111827', layout: 'classic', photo: 'circle-right', sectionEn: 'right', nameSize: 'lg' },
  { id: 'xu-041', source: 41, name: '模板 041', description: '方照居左 · 护理经典 · 英文右标题', accent: '#1f2937', layout: 'classic-left', photo: 'rect-left', sectionEn: 'right', nameSize: 'lg' },
  { id: 'xu-042', source: 42, name: '模板 042', description: '圆照居左 · 大姓名 · 英文右标题', accent: '#111827', layout: 'classic-left', photo: 'circle-left', sectionEn: 'right', nameSize: 'lg' },
  { id: 'xu-043', source: 43, name: '模板 043', description: '左侧灰栏 · 方照 · 小标题英文右标题', accent: '#374151', layout: 'sidebar', photo: 'rect-left', columns: 2, sidebarSide: 'left', headingSize: 'sm', sectionEn: 'right', nameSize: 'sm' },
  { id: 'xu-044', source: 44, name: '模板 044', description: '右侧灰栏 · 方照 · 小标题中英标题', accent: '#374151', layout: 'sidebar', photo: 'rect-right', columns: 2, sidebarSide: 'right', headingSize: 'sm', sectionEn: 'inline', nameSize: 'sm' },
  { id: 'xu-045', source: 45, name: '模板 045', description: '左侧灰栏 · 圆照 · 纯中文超大姓名', accent: '#1f2937', layout: 'sidebar', photo: 'circle-left', columns: 2, sidebarSide: 'left', sectionEn: 'none', nameSize: 'xl' },
  { id: 'xu-046', source: 46, name: '模板 046', description: '右侧灰栏 · 圆照 · 纯中文大姓名', accent: '#1f2937', layout: 'sidebar', photo: 'circle-right', columns: 2, sidebarSide: 'right', sectionEn: 'none', nameSize: 'lg' },
  { id: 'xu-047', source: 47, name: '模板 047', description: '经典单栏 · 方照居左 · 中英标题大姓名', accent: '#111827', layout: 'classic-left', photo: 'rect-left', sectionEn: 'inline', nameSize: 'lg' },
  { id: 'xu-048', source: 48, name: '模板 048', description: '经典单栏 · 圆照居右 · 小标题超大姓名', accent: '#1f2937', layout: 'classic-left', photo: 'circle-right', headingSize: 'sm', sectionEn: 'none', nameSize: 'xl' },
  { id: 'xu-049', source: 49, name: '模板 049', description: '经典单栏 · 方照居右 · 中英标题中等姓名', accent: '#1f2937', layout: 'classic', photo: 'rect-right', sectionEn: 'inline', nameSize: 'md' },
  { id: 'xu-050', source: 50, name: '模板 050', description: '经典单栏 · 圆照居左 · 纯中文大姓名', accent: '#111827', layout: 'classic', photo: 'circle-left', sectionEn: 'none', nameSize: 'lg' },
]

export const templateFilters = [
  { id: 'all', label: '全部' },
  { id: 'classic', label: '经典单栏' },
  { id: 'centered', label: '居中标题' },
  { id: 'banner', label: '横幅头部' },
  { id: 'sidebar', label: '双栏侧边' },
] as const

// 编辑/新建页默认可选的 10 套：经典 3 + 居中 2 + 横幅 3 + 侧栏 2。
// 其余 40 套在发现页点加号加入可选列表。
export const DEFAULT_TEMPLATE_IDS = [
  'xu-001', 'xu-005', 'xu-006',
  'xu-008', 'xu-017',
  'xu-009', 'xu-011', 'xu-013',
  'xu-016', 'xu-033',
]

export function templateMatchesFilter(template: ResumeTemplate, filter: string) {
  if (filter === 'all') return true
  if (filter === 'classic') return template.layout === 'classic' || template.layout === 'classic-left'
  if (filter === 'banner') return template.layout === 'banner' || template.layout === 'banner-split'
  if (filter === 'sidebar') return template.layout === 'sidebar' || template.layout === 'banner-split'
  return template.layout === filter
}

export const sampleProfile: Profile = {
  name: '林小满',
  nameEn: 'Xiaoman Lin',
  title: '前端开发实习生',
  phone: '138 0000 2026',
  email: 'xiaoman@example.com',
  gender: '女',
  age: '21',
  salary: '4-6K',
  freshGrad: '是',
  gradYear: '2027',
  workYears: '',
  base: '杭州',
  remote: false,
  arrival: '可立即到岗',
  duration: '6个月以上长期实习',
  daysPerWeek: '一周 4 天',
  website: 'xiaoman.dev',
  github: 'github.com/xiaomanlin',
  summary: '关注用户体验与前端工程化，喜欢把复杂问题拆解成清晰、可靠的解决方案。',
}

export const previewModules = (): ResumeModule[] => [
  { id: 'pv-int', type: 'internship', title: '实习经历', organization: '星河科技 · 前端实习生', role: '核心开发', period: '2026.06 — 2026.09', description: '参与移动端重构，完成 6 个核心页面。\n首屏加载时间缩短 28%。' },
  { id: 'pv-pro', type: 'project', title: '项目经历', organization: '简历工坊 · 个人项目', role: '独立开发者', period: '2026.03 — 2026.05', description: '设计并实现本地优先的简历编辑器。\n12 名同学测试，任务完成率 92%。' },
  { id: 'pv-edu', type: 'education', title: '教育背景', organization: '浙江大学 · 软件工程', school: '浙江大学', degree: '本科', major: '软件工程', period: '2023.09 — 2027.06', description: '主修数据结构、Web 开发、人机交互。' },
  { id: 'pv-ski', type: 'skills', title: '技能与证书', organization: '', period: '', description: 'React / TypeScript / Node.js\nCET-6 · 软件设计师' },
]

export const previewResume = (templateId: string): Resume => ({
  id: `preview-${templateId}`,
  name: '',
  updatedAt: '',
  templateId,
  profile: sampleProfile,
  modules: previewModules(),
})

export const starterModules = (): ResumeModule[] => [
  {
    id: crypto.randomUUID(),
    type: 'education',
    title: '教育背景',
    organization: '你的学校 · 专业',
    period: '2023.09 — 2027.06',
    description: '主修课程、绩点或荣誉，点击卡片补充。',
  },
  {
    id: crypto.randomUUID(),
    type: 'project',
    title: '项目经历',
    organization: '课程设计 / 个人项目',
    role: '核心开发',
    period: '2026.03 — 2026.06',
    description: '说明你负责的部分、采取的行动，以及可量化的项目结果。',
  },
  {
    id: crypto.randomUUID(),
    type: 'skills',
    title: '技能与证书',
    organization: '',
    period: '',
    description: '写下与目标岗位相关的技能、工具和证书。',
  },
]

export const initialResumes: Resume[] = [
  {
    id: 'sample-frontend',
    name: '前端实习 · 秋招版',
    updatedAt: '2026-11-12T09:30:00.000Z',
    templateId: 'xu-001',
    profile: sampleProfile,
    sample: true,
    modules: [
      { id: 'edu-1', type: 'education', title: '教育背景', organization: '浙江大学 · 软件工程', school: '浙江大学', degree: '本科', major: '软件工程', period: '2023.09 — 2027.06', description: '主修：数据结构、Web 开发、人机交互\n学业成绩排名前 15%，获校级优秀学生奖学金。' },
      { id: 'int-1', type: 'internship', title: '实习经历', organization: '星河科技 · 前端开发实习生', period: '2026.06 — 2026.09', description: '参与学习平台移动端重构，完成 6 个核心页面。\n通过组件复用与资源懒加载，将首屏加载时间缩短 28%。' },
      { id: 'pro-1', type: 'project', title: '项目经历', organization: '简历工坊 · 独立开发者', period: '2026.03 — 2026.05', description: '设计并实现本地优先的简历编辑器，支持模块排序和 PDF 导出。\n完成 12 名同学可用性测试，核心任务完成率 92%。' },
      { id: 'ski-1', type: 'skills', title: '技能与证书', organization: '', period: '', description: 'TypeScript / React / CSS / Node.js\n英语 CET-6 · 全国大学生计算机设计大赛二等奖' },
    ],
  },
  {
    id: 'sample-product',
    name: '产品助理 · 通用版',
    updatedAt: '2026-11-10T14:20:00.000Z',
    templateId: 'xu-013',
    profile: { ...sampleProfile, title: '产品助理实习生', base: '杭州', arrival: '到岗时间面议', duration: '3个月以上6个月以内', daysPerWeek: '一周 5 天', website: '', github: '' },
    sample: true,
    modules: [
      { id: 'edu-2', type: 'education', title: '教育背景', organization: '浙江大学 · 软件工程', school: '浙江大学', degree: '本科', major: '软件工程', period: '2023.09 — 2027.06', description: '辅修设计心理学，组织 3 场校园产品工作坊。' },
      { id: 'pro-2', type: 'project', title: '项目经历', organization: '校园二手市集 · 产品负责人', period: '2026.04 — 2026.08', description: '访谈 24 位学生，梳理交易痛点并规划 MVP。\n上线 6 周服务 800+ 用户，完成 312 笔有效发布。' },
      { id: 'ski-2', type: 'skills', title: '技能与证书', organization: '', period: '', description: '用户访谈 / 原型设计 / 数据分析 / Figma' },
    ],
  },
  {
    id: 'sample-data',
    name: '数据分析 · 精简版',
    updatedAt: '2026-11-06T08:15:00.000Z',
    templateId: 'xu-006',
    profile: { ...sampleProfile, title: '数据分析实习生', base: '杭州', remote: true, arrival: '可立即到岗', duration: '6个月以上长期实习', daysPerWeek: '一周 3 天', website: '', github: 'github.com/xiaomanlin' },
    sample: true,
    modules: [
      { id: 'edu-3', type: 'education', title: '教育背景', organization: '浙江大学 · 软件工程', school: '浙江大学', degree: '本科', major: '软件工程', period: '2023.09 — 2027.06', description: '统计学 92 分 · 数据库原理 90 分' },
      { id: 'pro-3', type: 'project', title: '项目经历', organization: '图书馆借阅洞察', period: '2026.02 — 2026.04', description: '清洗并分析 3 万条借阅记录，建立阅读兴趣分群，为图书推荐提供数据依据。' },
    ],
  },
]

export const projects: OpenSourceProject[] = [
  { id: 'p1', name: 'First Contributions', description: '通过一次真实 PR 学会完整开源协作流程。', level: '入门友好', skills: ['Git', '协作'], url: 'https://github.com/firstcontributions/first-contributions', color: '#edf5e8' },
  { id: 'p2', name: 'freeCodeCamp', description: '参与大型非营利教育平台，积累真实产品贡献。', level: '适合进阶', skills: ['JavaScript', '社区'], url: 'https://github.com/freeCodeCamp/freeCodeCamp', color: '#e9effa' },
  { id: 'p3', name: 'React', description: '从文档与 issue 入手，理解现代 UI 框架工程实践。', level: '挑战项目', skills: ['React', 'TypeScript'], url: 'https://github.com/facebook/react', color: '#e7f5f7' },
  { id: 'p4', name: 'Vite', description: '探索下一代前端构建工具与插件生态。', level: '挑战项目', skills: ['Vite', '工程化'], url: 'https://github.com/vitejs/vite', color: '#f1ecfa' },
  { id: 'p5', name: 'VS Code', description: '学习大型桌面产品的编辑器架构与扩展机制。', level: '挑战项目', skills: ['TypeScript', '工具'], url: 'https://github.com/microsoft/vscode', color: '#e9f0f8' },
  { id: 'p6', name: 'Next.js', description: '实践 React 全栈框架、渲染策略与性能优化。', level: '适合进阶', skills: ['React', '全栈'], url: 'https://github.com/vercel/next.js', color: '#eeeeee' },
  { id: 'p7', name: 'Node.js', description: '深入 JavaScript 运行时，理解服务端基础设施。', level: '挑战项目', skills: ['Node.js', '后端'], url: 'https://github.com/nodejs/node', color: '#eaf3e8' },
  { id: 'p8', name: 'Oh My Zsh', description: '从主题和插件开始，打造高效的命令行工作流。', level: '入门友好', skills: ['Shell', '效率'], url: 'https://github.com/ohmyzsh/ohmyzsh', color: '#f7efe7' },
]
