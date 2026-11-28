import { useState } from 'react'
import { Button, Dialog, Popup, TextArea, Toast } from 'antd-mobile'
import { AddOutline, FileOutline, QuestionCircleOutline, StarOutline } from 'antd-mobile-icons'
import { useNavigate } from 'react-router-dom'
import { projectifyDescription } from '../ai'
import { AiGate, useAiRunner } from '../components/AiGate'
import { JdMatchSheet } from '../components/JdMatchSheet'
import { AnswerReveal, QaList } from '../components/QaList'
import { deleteInterview, loadInterviews, type InterviewRecord } from '../interviewHistory'
import { useResumeStore } from '../store/ResumeStore'
import type { ResumeModule } from '../types'

interface ProjectResult { title: string; organization: string; role: string; period: string; description: string }

const timeLabel = (iso: string) => new Date(iso).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })

export function FeaturesPage() {
  const navigate = useNavigate()
  const { resumes, updateResume } = useResumeStore()
  const [demoNotice, setDemoNotice] = useState<string | null>(null)
  const runner = useAiRunner(label => setDemoNotice(label), () => setDemoNotice(null))
  const [jdOpen, setJdOpen] = useState(false)

  const [interviews, setInterviews] = useState<InterviewRecord[]>(loadInterviews)
  const [historyOpen, setHistoryOpen] = useState<InterviewRecord | null>(null)

  const [projectOpen, setProjectOpen] = useState(false)
  const [projectText, setProjectText] = useState('')
  const [projectResult, setProjectResult] = useState<ProjectResult | null>(null)
  const [projectTarget, setProjectTarget] = useState('')

  const openInterview = () => {
    if (!resumes.length) { Toast.show('先创建一份简历，再来模拟面试'); navigate('/create'); return }
    navigate('/interview')
  }

  const runProjectify = () => {
    if (projectText.trim().length < 8) { Toast.show('先用一两句话描述你做过的事，不用管格式'); return }
    setProjectResult(null)
    runner.run('projectify', { module: { type: 'custom', title: '', organization: '', role: '', period: '', description: projectText } }, {
      label: '经历项目化',
      onResult: result => setProjectResult({
        title: String(result.title || '项目经历'),
        organization: String(result.organization ?? ''),
        role: String(result.role ?? ''),
        period: String(result.period ?? ''),
        description: String(result.description ?? ''),
      }),
      demo: () => setProjectResult({ title: '项目经历', organization: '个人项目', role: '', period: '', description: projectifyDescription(projectText, '个人项目') }),
    })
  }

  const addProjectToResume = () => {
    const target = resumes.find(item => item.id === (projectTarget || resumes[0]?.id))
    if (!target || !projectResult) return
    const module: ResumeModule = {
      id: crypto.randomUUID(),
      type: 'project',
      title: projectResult.title || '项目经历',
      organization: projectResult.organization,
      role: projectResult.role,
      period: projectResult.period,
      description: projectResult.description,
    }
    updateResume({ ...target, modules: [...target.modules, module] })
    Toast.show(`已添加到「${target.name}」`)
    setProjectOpen(false)
    setProjectResult(null)
    setProjectText('')
  }

  return (
    <div className="features-page">
      <header className="features-head"><p className="eyebrow">AI TOOLBOX</p><h1>功能</h1><p>面试、JD 匹配与经历包装，都围绕你的简历展开。</p></header>
      {demoNotice && <div className="demo-chip" role="status">演示结果 · 非实时生成（{demoNotice}）</div>}

      <section className="feat-hero glass glass-light">
        <div className="feat-hero-text">
          <span className="feat-tag">模拟面试</span>
          <h2>先被问倒，<br />再去面试。</h2>
          <p>查看完整问答，或让小猪面试官逐题提问、AI 评分，记录自动归档到对应简历。</p>
          <Button color="primary" onClick={openInterview}>进入面试主页</Button>
        </div>
        <img className="feat-hero-mascot" src="/images/pig-hero.jpg" alt="粉色小猪面试官举着简历提问" />
      </section>
      <p className="mascot-credit">吉祥物「小构」为 AI 生成的原创粉色小猪形象，仅用于 Qoder 高校创造力大赛作品展示。</p>

      <div className="feat-grid">
        <button type="button" className="feat-card glass glass-dark" onClick={() => setJdOpen(true)}>
          <FileOutline /><strong>JD 匹配</strong><small>粘贴或截图 JD，生成匹配简历</small><span className="feat-go">去匹配 <AddOutline /></span>
        </button>
        <button type="button" className="feat-card glass glass-dark" onClick={() => { if (!resumes.length) { Toast.show('先创建一份简历'); navigate('/create'); return } setProjectOpen(true) }}>
          <StarOutline /><strong>经历项目化</strong><small>随手说一段经历，包装成项目成果</small><span className="feat-go">去包装 <AddOutline /></span>
        </button>
      </div>

      <section className="feat-history">
        <div className="feat-history-head"><strong>面试记录</strong><small>{interviews.length} 条 · 按简历归档</small></div>
        {interviews.length === 0
          ? <p className="feat-empty">还没有面试记录。生成一轮模拟面试后，题目与答案会保存在这里，并标注属于哪份简历。</p>
          : interviews.map(record => (
            <button type="button" className="history-item" key={record.id} onClick={() => setHistoryOpen(record)}>
              <span className="history-icon"><QuestionCircleOutline /></span>
              <span className="history-main"><strong>{record.resumeName}</strong><small>{timeLabel(record.createdAt)} · {record.mode === 'mock' ? '模拟面试' : '全部问答'} · {record.questions.length} 题{record.demo ? ' · 演示' : ''}</small></span>
              <span className="history-arrow">›</span>
            </button>
          ))}
      </section>

      <Popup visible={Boolean(historyOpen)} onMaskClick={() => setHistoryOpen(null)} position="bottom" bodyClassName="sheet-body tall-sheet">
        {historyOpen && (
          <>
            <div className="sheet-handle" />
            <div className="sheet-title"><div><span>HISTORY</span><h2>面试记录</h2></div><Button fill="none" onClick={() => setHistoryOpen(null)}>关闭</Button></div>
            <p className="history-meta">{historyOpen.resumeName} · {timeLabel(historyOpen.createdAt)}{historyOpen.demo ? ' · 演示结果 · 非实时生成' : ''}</p>
            {historyOpen.jd.trim() && <div className="history-jd">{historyOpen.jd}</div>}
            {historyOpen.mode === 'mock' && historyOpen.answers?.length ? (
              <ol className="mock-review-list history-review">
                {historyOpen.questions.map((question, index) => {
                  const answer = historyOpen.answers?.[index]
                  return <li key={question.question}>
                    <div className="review-question"><span>{String(index + 1).padStart(2, '0')}</span><p>{question.question}</p><b>{answer?.score ?? 0} 分</b></div>
                    <div className="review-answer"><strong>你的回答</strong><p>{answer?.answer || '未作答'}</p></div>
                    {answer?.feedback && <p className="review-feedback">{answer.feedback}</p>}
                    <AnswerReveal question={question} />
                  </li>
                })}
              </ol>
            ) : <QaList questions={historyOpen.questions} />}
            <Button block fill="outline" color="danger" onClick={() => {
              void Dialog.confirm({ content: '删除这条面试记录？', onConfirm: () => {
                deleteInterview(historyOpen.id)
                setInterviews(loadInterviews())
                setHistoryOpen(null)
                Toast.show('已删除')
              } })
            }}>删除这条记录</Button>
          </>
        )}
      </Popup>

      <Popup visible={projectOpen} onMaskClick={() => setProjectOpen(false)} position="bottom" bodyClassName="sheet-body tall-sheet" destroyOnClose>
        <div className="sheet-handle" />
        <div className="sheet-title"><div><span>PROJECT-IFY</span><h2>经历项目化</h2></div><Button fill="none" onClick={() => setProjectOpen(false)}>关闭</Button></div>
        {!projectResult ? (
          <>
            <p className="sheet-note">不用按格式：直接用自然语言说做过什么，AI 包装成「项目背景 / 我的职责 / 行动与结果」。编辑器里对已有经历卡片也可一键项目化。</p>
            <div className="jd-input"><TextArea value={projectText} onChange={setProjectText} placeholder="比如：我在社团里做了个二手书交换的小程序，拉了两个同学一起，三个月卖了四百多本，后来还加了搜索功能…" rows={5} maxLength={1200} showCount /></div>
            <Button block color="primary" size="large" onClick={runProjectify}>包装成项目经历</Button>
          </>
        ) : (
          <>
            <div className="project-preview">
              <strong>{projectResult.title}{projectResult.organization ? ` · ${projectResult.organization}` : ''}</strong>
              {(projectResult.role || projectResult.period) && <small>{[projectResult.role, projectResult.period].filter(Boolean).join(' · ')}</small>}
              <p>{projectResult.description}</p>
            </div>
            <div className="jd-step-label">添加到哪份简历</div>
            <div className="filter-chips" role="group" aria-label="选择目标简历">
              {resumes.map(item => <button type="button" key={item.id} className={(projectTarget || resumes[0]?.id) === item.id ? 'active' : ''} onClick={() => setProjectTarget(item.id)}>{item.name}</button>)}
            </div>
            <Button block color="primary" size="large" onClick={addProjectToResume}>添加到简历</Button>
            <Button block fill="outline" onClick={() => setProjectResult(null)}>重新输入</Button>
          </>
        )}
      </Popup>

      <JdMatchSheet open={jdOpen} onClose={() => setJdOpen(false)} runner={runner} />
      <AiGate runner={runner} />
    </div>
  )
}
