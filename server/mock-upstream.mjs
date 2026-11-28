// Test-only OpenAI-compatible upstream. Counts calls so tests can assert quota gates never reach the model.
import http from 'node:http'
const PORT = Number(process.env.MOCK_PORT || 8788)
export const counter = { calls: 0 }
const server = http.createServer((req, res) => {
  let raw = ''
  req.on('data', c => { raw += c })
  req.on('end', () => {
    counter.calls++
    const body = JSON.parse(raw || '{}')
    const sys = body.messages?.[0]?.content || ''
    const user = body.messages?.[1]?.content || ''
    let payload = {}
    try { payload = JSON.parse(user.split('<<<UNTRUSTED_DATA_BEGIN>>>')[1]?.split('<<<UNTRUSTED_DATA_END>>>')[0] || '{}') } catch {}
    let out
    if (sys.includes('润色')) out = { text: '主导移动端重构，落地 6 个核心页面。\n通过组件复用将首屏加载时间缩短 28%。' }
    else if (sys.includes('项目化')) out = { title: '项目经历', organization: payload.module?.organization || '个人项目', role: '核心开发', period: payload.module?.period || '', description: '项目背景：把经历整理为可展示成果。\n我的职责：拆解任务并推进落地。\n行动与结果：沉淀可复用方法，记录可验证结果。' }
    else if (sys.includes('匹配')) out = { keywords: ['React', 'TypeScript'], score: 88, changes: ['技能模块已对齐 JD 关键词', '模块顺序已按 JD 重点重排'], profile: { title: '前端开发实习生', summary: '关注用户体验与前端工程化。目标岗位：前端开发实习生。' }, modules: [{ type: 'project', title: '项目经历', organization: '简历工坊', role: '核心开发', period: '2026.03 — 2026.05', description: '聚焦 React、TypeScript：实现本地优先简历编辑器。' }, { type: 'skills', title: '技能与证书', organization: '', role: '', period: '', description: 'React / TypeScript / Node.js' }] }
    else if (sys.includes('面试')) out = { questions: ['请介绍一个与前端最相关的项目，你负责哪部分？', 'JD 提到 React，你在哪段经历用过？', '入职第一个月优先解决什么问题？', '描述一次团队意见不一致的经历。', '用哪些指标判断方案有效？'] }
    else out = { weaknesses: ['缺少可量化结果'], recommendations: [{ name: 'freeCodeCamp', reason: '补足前端工程实践', url: 'https://github.com/freeCodeCamp/freeCodeCamp' }] }
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ choices: [{ message: { content: '```json\n' + JSON.stringify(out) + '\n```' } }] }))
  })
})
server.listen(PORT, () => console.log(`[mock-upstream] :${PORT}`))
process.on('SIGTERM', () => server.close())