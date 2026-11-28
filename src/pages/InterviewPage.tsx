import { useMemo, useState } from 'react'
import { Button, NavBar, TextArea, Toast } from 'antd-mobile'
import { CheckCircleOutline, FileOutline, QuestionCircleOutline, StarOutline } from 'antd-mobile-icons'
import { useNavigate } from 'react-router-dom'
import { generateInterviewQuestions, gradeInterviewAnswer, type InterviewGrade, type InterviewQuestion } from '../ai'
import { AiGate, useAiRunner } from '../components/AiGate'
import { AnswerReveal, QaList } from '../components/QaList'
import { saveInterview, type InterviewAnswer } from '../interviewHistory'
import { useResumeStore } from '../store/ResumeStore'

type InterviewMode = 'qa' | 'mock'
type InterviewView = 'home' | 'setup' | 'qa' | 'mock' | 'result'

function PigInterviewer({ working, line, status }: { working: boolean; line: string; status: string }) {
  return (
    <>
      <section className={`mascot-stage ${working ? 'is-writing' : ''}`} aria-label={working ? '小猪正在记录与思考' : '小猪面试官'}>
        <div className="mascot-speech">{line}</div>
        <div className="mascot-frames">
          <img className="mascot-frame mascot-still" src="/images/pig-interviewer.jpg" alt="穿墨绿西装的小猪面试官坐在桌前" />
          <img className="mascot-frame mascot-write" src="/images/pig-writing.jpg" alt="小猪面试官拿笔在纸上记录" />
        </div>
        <span className="mascot-status"><i />{status}</span>
      </section>
      <p className="mascot-credit interview-mascot-credit">吉祥物「小构」为 AI 生成的原创粉色小猪形象，仅用于 Qoder 高校创造力大赛作品展示。</p>
    </>
  )
}

export function InterviewPage() {
  const navigate = useNavigate()
  const { resumes } = useResumeStore()
  const [view, setView] = useState<InterviewView>('home')
  const [mode, setMode] = useState<InterviewMode>('mock')
  const [resumeChoice, setResumeChoice] = useState('')
  const [jdText, setJdText] = useState('')
  const [questions, setQuestions] = useState<InterviewQuestion[]>([])
  const [answers, setAnswers] = useState<InterviewAnswer[]>([])
  const [current, setCurrent] = useState(0)
  const [answerDraft, setAnswerDraft] = useState('')
  const [answerFocused, setAnswerFocused] = useState(false)
  const [demoNotice, setDemoNotice] = useState<string | null>(null)
  const [demoUsed, setDemoUsed] = useState(false)
  const runner = useAiRunner(label => { setDemoNotice(label); setDemoUsed(true) }, () => {})
  const busy = runner.active

  const resume = resumes.find(item => item.id === (resumeChoice || resumes[0]?.id))
  const currentQuestion = questions[current]
  const currentAnswer = answers[current]
  const average = useMemo(() => answers.length ? Math.round(answers.reduce((sum, item) => sum + item.score, 0) / answers.length) : 0, [answers])

  const openSetup = (nextMode: InterviewMode) => {
    if (!resumes.length) { Toast.show('先创建一份简历，再来面试训练'); navigate('/create'); return }
    setMode(nextMode)
    setQuestions([])
    setAnswers([])
    setCurrent(0)
    setAnswerDraft('')
    setDemoNotice(null)
    setDemoUsed(false)
    setView('setup')
  }

  const acceptQuestions = (list: InterviewQuestion[], demo: boolean) => {
    if (!list.length || !resume) { Toast.show('没有生成有效题目，请重试'); return }
    setQuestions(list)
    setAnswers([])
    setCurrent(0)
    setAnswerDraft('')
    setDemoUsed(value => value || demo)
    if (mode === 'qa') {
      saveInterview({ resumeId: resume.id, resumeName: resume.name, jd: jdText, questions: list, demo, mode: 'qa' })
      setView('qa')
    } else {
      setView('mock')
    }
  }

  const generate = () => {
    if (!resume) return
    runner.run('interview', { resume, jd: jdText }, {
      label: '面试出题',
      onResult: result => acceptQuestions((result.questions as InterviewQuestion[]) ?? [], false),
      demo: () => acceptQuestions(generateInterviewQuestions(resume, jdText), true),
    })
  }

  const applyGrade = (grade: InterviewGrade) => {
    setAnswerFocused(false)
    const answer: InterviewAnswer = {
      answer: answerDraft.trim(),
      score: Math.round(Math.max(0, Math.min(100, grade.score))),
      feedback: grade.feedback,
      strengths: grade.strengths,
      improvements: grade.improvements,
    }
    setAnswers(items => [...items.slice(0, current), answer, ...items.slice(current + 1)])
  }

  const grade = () => {
    if (!resume || !currentQuestion) return
    if (!answerDraft.trim()) { Toast.show('先写下你的回答，再交给小猪评分'); return }
    runner.run('grade', { resume, question: currentQuestion.question, answer: answerDraft.trim(), jd: jdText }, {
      label: '面试评分',
      onResult: result => applyGrade({
        score: Number(result.score) || 0,
        feedback: String(result.feedback ?? ''),
        strengths: Array.isArray(result.strengths) ? result.strengths.map(String) : [],
        improvements: Array.isArray(result.improvements) ? result.improvements.map(String) : [],
      }),
      demo: () => applyGrade(gradeInterviewAnswer(answerDraft)),
    })
  }

  const nextQuestion = () => {
    if (current < questions.length - 1) {
      setCurrent(value => value + 1)
      setAnswerDraft('')
      setAnswerFocused(false)
      return
    }
    if (resume) saveInterview({ resumeId: resume.id, resumeName: resume.name, jd: jdText, questions, demo: demoUsed, mode: 'mock', answers })
    setView('result')
  }

  return (
    <div className="interview-page app-stack-page">
      <NavBar className="stack-nav" onBack={() => view === 'home' ? navigate(-1) : setView('home')}>面试训练</NavBar>
      <main className="interview-content">
        {demoNotice && <div className="demo-chip" role="status">演示结果 · 非实时生成（{demoNotice}）</div>}

        {view === 'home' && (
          <>
            <header className="interview-heading"><p className="eyebrow">QODER INTERVIEW ROOM</p><h1>先在这里，<br />把答案说清楚。</h1><p>围绕你的真实简历练习，题目、回答和评分都会按简历归档。</p></header>
            <PigInterviewer working={false} line="你好，我是本轮面试官。选择一种方式，我们开始。" status="面试官已就位" />
            <div className="interview-mode-list">
              <button type="button" className="interview-mode qa-mode glass glass-light" onClick={() => openSetup('qa')}>
                <span className="mode-icon"><QuestionCircleOutline /></span>
                <span><strong>查看全部问答</strong><small>一次生成 5 道针对性问题，逐题展开完整标准回答与作答要点。</small></span>
                <b>开始看题</b>
              </button>
              <button type="button" className="interview-mode mock-mode glass glass-dark" onClick={() => openSetup('mock')}>
                <span className="mode-icon"><StarOutline /></span>
                <span><strong>模拟面试</strong><small>小猪逐题提问，你作答后由 AI 评分并给出改进建议。</small></span>
                <b>进入面试</b>
              </button>
            </div>
            <p className="interview-privacy"><FileOutline /> 面试记录仅保存在本机，可在功能页回看</p>
          </>
        )}

        {view === 'setup' && (
          <>
            <PigInterviewer working={busy} line={mode === 'qa' ? '我会把问题和参考思路一次列给你。' : '我会逐题提问。别背模板，说你的真实经历。'} status={busy ? '正在阅读简历并准备问题…' : '正在准备面试'} />
            <section className="interview-setup glass glass-light">
              <p className="eyebrow">{mode === 'qa' ? 'ALL QUESTIONS' : 'LIVE MOCK'}</p>
              <h2>{mode === 'qa' ? '生成本轮问答' : '开始模拟面试'}</h2>
              <div className="jd-step-label">1 · 选择对应简历</div>
              <div className="filter-chips" role="group" aria-label="选择面试简历">
                {resumes.map(item => <button type="button" key={item.id} className={(resumeChoice || resumes[0]?.id) === item.id ? 'active' : ''} onClick={() => setResumeChoice(item.id)}>{item.name}</button>)}
              </div>
              <div className="jd-step-label">2 · 目标 JD（选填）</div>
              <div className="jd-input"><TextArea value={jdText} onChange={setJdText} placeholder="粘贴目标岗位 JD，问题与评分会更贴近岗位要求" rows={4} maxLength={2000} /></div>
              <p className="sheet-note">{mode === 'mock' ? '本轮只需在出题时验证一次，之后 5 题评分直接调用 AI，不再重复弹窗。' : '生成问答需一次人机验证。'}面试与润色次数独立计算，超限切换明确标注的演示结果。</p>
              <Button block color="primary" size="large" loading={busy} onClick={generate}>{busy ? '小猪正在准备问题…' : mode === 'qa' ? '生成全部问答' : '出题并开始面试'}</Button>
            </section>
          </>
        )}

        {view === 'qa' && (
          <>
            <PigInterviewer working={false} line="先自己想一遍，再展开参考答案。" status={`${resume?.name ?? ''} · ${questions.length} 题`} />
            <section className="interview-qa">
              <div className="interview-section-head"><div><p className="eyebrow">QUESTIONS & ANSWERS</p><h2>本轮全部问答</h2></div><span>{resume?.name}</span></div>
              <QaList questions={questions} />
              <div className="interview-actions"><Button block color="primary" onClick={() => openSetup('mock')}>用这份简历模拟作答</Button><Button block fill="outline" onClick={() => openSetup('qa')}>换一轮问题</Button></div>
            </section>
          </>
        )}

        {view === 'mock' && currentQuestion && (
          <>
            <PigInterviewer
              working={busy || answerFocused}
              line={`第 ${current + 1} 题：${currentQuestion.question}`}
              status={busy ? '正在记录并评估你的回答…' : answerFocused ? '正在记录你的思路…' : currentAnswer ? '本题反馈已生成' : '请听题，准备好后作答'}
            />
            {runner.verified && <p className="interview-verified"><CheckCircleOutline /> 本轮已验证 · 接下来评分不再弹出人机验证</p>}
            <div className="mock-progress" aria-label={`第 ${current + 1} 题，共 ${questions.length} 题`}>
              <span>QUESTION {String(current + 1).padStart(2, '0')} / {String(questions.length).padStart(2, '0')}</span>
              <div>{questions.map((_, index) => <i key={index} className={index <= current ? 'active' : ''} />)}</div>
            </div>
            <section className="mock-answer-sheet glass glass-light">
              <label htmlFor="interview-answer">你的回答</label>
              <TextArea id="interview-answer" value={answerDraft} onChange={setAnswerDraft} onFocus={() => setAnswerFocused(true)} onBlur={() => setAnswerFocused(false)} disabled={Boolean(currentAnswer)} placeholder="用自己的话说清楚：当时的情境、你的行动、最后的结果…" rows={6} maxLength={1500} showCount />
              {!currentAnswer ? (
                <Button block color="primary" size="large" loading={busy} onClick={grade}>{busy ? '小猪正在评分…' : '提交回答并评分'}</Button>
              ) : (
                <div className="grade-card">
                  <div className="grade-score"><strong>{currentAnswer.score}</strong><span>本题得分<small>{demoNotice ? '演示评分 · 非实时' : 'AI 评分'}</small></span><CheckCircleOutline /></div>
                  <p className="grade-feedback">{currentAnswer.feedback}</p>
                  {Boolean(currentAnswer.strengths?.length) && <div className="grade-points good"><strong>做得好的地方</strong><ul>{currentAnswer.strengths?.map(item => <li key={item}>{item}</li>)}</ul></div>}
                  {Boolean(currentAnswer.improvements?.length) && <div className="grade-points"><strong>下一题可以改进</strong><ul>{currentAnswer.improvements?.map(item => <li key={item}>{item}</li>)}</ul></div>}
                  <AnswerReveal question={currentQuestion} />
                  <Button block color="primary" size="large" onClick={nextQuestion}>{current === questions.length - 1 ? '完成并保存本轮面试' : '下一题'}</Button>
                </div>
              )}
            </section>
          </>
        )}

        {view === 'result' && (
          <>
            <PigInterviewer working={false} line="本轮结束。保留事实，把没说清楚的地方再练一次。" status="回答与评分已归档到对应简历" />
            <section className="interview-result">
              <div className="result-average glass glass-dark"><span>本轮平均分</span><strong>{average}</strong><small>{demoUsed ? '含演示评分 · 非实时生成' : 'AI 评分'} · {resume?.name}</small></div>
              <ol className="mock-review-list">
                {questions.map((question, index) => {
                  const answer = answers[index]
                  return <li key={question.question}>
                    <div className="review-question"><span>{String(index + 1).padStart(2, '0')}</span><p>{question.question}</p><b>{answer?.score ?? 0} 分</b></div>
                    <div className="review-answer"><strong>你的回答</strong><p>{answer?.answer}</p></div>
                    <p className="review-feedback">{answer?.feedback}</p>
                    <AnswerReveal question={question} />
                  </li>
                })}
              </ol>
              <div className="interview-actions"><Button block color="primary" onClick={() => openSetup('mock')}>再练一轮</Button><Button block fill="outline" onClick={() => navigate('/features')}>查看面试记录</Button></div>
            </section>
          </>
        )}
      </main>
      <AiGate runner={runner} />
    </div>
  )
}
