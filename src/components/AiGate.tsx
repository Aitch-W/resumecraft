import { useCallback, useRef, useState } from 'react'
import { Button, Input, Popup, Toast } from 'antd-mobile'
import { CheckCircleOutline, LoopOutline } from 'antd-mobile-icons'
import { AiError, fetchCaptcha, runAiTask, startInterviewSession, verifyCaptcha, type Captcha, type InterviewSession } from '../aiService'

export interface AiRunOptions {
  label: string
  onResult: (result: Record<string, unknown>) => void
  demo: () => void
  // Real upstream/GitHub failures: caller shows the actual reason inline with retry.
  onError?: (message: string, code: string) => void
}

interface GateState {
  task: string
  payload: unknown
  opts: AiRunOptions
  captcha: Captcha | null
  answer: string
  busy: boolean
  error: string | null
  renew?: boolean
}

const sessionValid = (s: InterviewSession | null) => Boolean(s && s.expiresAt > Date.now() && s.remaining > 0)

export function useAiRunner(onDemo: (label: string) => void, onLive: () => void) {
  const [gate, setGate] = useState<GateState | null>(null)
  const [directBusy, setDirectBusy] = useState(false)
  const [verified, setVerified] = useState(false)
  const gateRef = useRef<GateState | null>(null)
  gateRef.current = gate
  // Round credential stays in memory only; leaving the page discards it.
  const sessionRef = useRef<InterviewSession | null>(null)

  const loadCaptcha = useCallback(async () => {
    setGate(g => g && { ...g, busy: true, error: null, answer: '' })
    try {
      const captcha = await fetchCaptcha()
      setGate(g => g && { ...g, captcha, busy: false })
    } catch (err) {
      setGate(g => g && { ...g, busy: false, error: (err as Error).message })
    }
  }, [])

  const openGate = useCallback((task: string, payload: unknown, opts: AiRunOptions, renew = false) => {
    setGate({ task, payload, opts, captcha: null, answer: '', busy: false, error: null, renew })
    void loadCaptcha()
  }, [loadCaptcha])

  // Grade with a live round session: no captcha popup. On SESSION_INVALID fall back to
  // the gate so the user re-verifies once and the round continues.
  const runDirect = useCallback(async (task: string, payload: unknown, opts: AiRunOptions, token: string) => {
    setDirectBusy(true)
    try {
      const res = await runAiTask(task, payload, null, token)
      if (res.session) sessionRef.current = { token, expiresAt: sessionRef.current?.expiresAt ?? Date.now() + 1800000, remaining: res.session.remaining }
      setVerified(true)
      onLive()
      opts.onResult(res.result)
    } catch (err) {
      const ai = err as AiError
      if (ai.code === 'RATE_LIMITED') {
        onDemo(opts.label)
        opts.demo()
        Toast.show('今日面试次数已用完 · 演示结果 · 非实时生成')
        return
      }
      if (ai.code === 'SESSION_INVALID') {
        sessionRef.current = null
        setVerified(false)
        openGate(task, payload, opts, true)
        return
      }
      Toast.show(ai.message)
    } finally {
      setDirectBusy(false)
    }
  }, [onDemo, onLive, openGate])

  const run = useCallback((task: string, payload: unknown, opts: AiRunOptions) => {
    const s = sessionRef.current
    if (task === 'grade' && sessionValid(s)) { void runDirect(task, payload, opts, s!.token); return }
    openGate(task, payload, opts, task === 'grade')
  }, [openGate, runDirect])

  const close = useCallback(() => setGate(null), [])
  const setAnswer = useCallback((answer: string) => setGate(g => g && { ...g, answer }), [])

  const useDemo = useCallback(() => {
    const g = gateRef.current
    if (!g) return
    onDemo(g.opts.label)
    g.opts.demo()
    setGate(null)
    Toast.show('演示结果 · 非实时生成')
  }, [onDemo])

  const submit = useCallback(async () => {
    const g = gateRef.current
    if (!g || !g.captcha || g.busy) return
    if (!g.answer.trim()) { Toast.show('请先填写算式答案'); return }
    setGate({ ...g, busy: true, error: null })
    try {
      const passToken = await verifyCaptcha(g.captcha.id, g.answer.trim())
      let result: Record<string, unknown>
      if (g.task === 'interview') {
        // One captcha per round: the response carries the session covering the 5 grades.
        const res = await runAiTask('interview', g.payload, passToken)
        if (res.session?.token) sessionRef.current = { token: res.session.token, expiresAt: res.session.expiresAt ?? Date.now() + 1800000, remaining: res.session.remaining }
        setVerified(Boolean(res.session?.token))
        result = res.result
      } else if (g.task === 'grade') {
        // Renewal path: mint a fresh round session, then grade without another popup.
        const s = await startInterviewSession(passToken)
        sessionRef.current = s
        const res = await runAiTask('grade', g.payload, null, s.token)
        if (res.session) sessionRef.current = { ...s, remaining: res.session.remaining }
        setVerified(true)
        result = res.result
      } else {
        const res = await runAiTask(g.task, g.payload, passToken)
        result = res.result
      }
      onLive()
      g.opts.onResult(result)
      setGate(null)
    } catch (err) {
      const ai = err as AiError
      if (ai.code === 'RATE_LIMITED') {
        onDemo(g.opts.label)
        g.opts.demo()
        setGate(null)
        Toast.show('今日次数已用完 · 演示结果 · 非实时生成')
        return
      }
      if (ai.code === 'CAPTCHA_INVALID' || ai.code === 'PASS_INVALID') {
        setGate(cur => cur && { ...cur, busy: false, error: ai.message })
        void loadCaptcha()
        return
      }
      if (ai.code === 'SESSION_INVALID') {
        sessionRef.current = null
        setVerified(false)
        setGate(cur => cur && { ...cur, busy: false, error: ai.message, renew: true })
        void loadCaptcha()
        return
      }
      if (g.opts.onError) {
        setGate(null)
        g.opts.onError(ai.message, String(ai.code ?? ''))
        return
      }
      setGate(cur => cur && { ...cur, busy: false, error: ai.message })
    }
  }, [loadCaptcha, onDemo, onLive])

  return { gate, active: Boolean(gate) || directBusy, verified, run, submit, close, setAnswer, refresh: loadCaptcha, useDemo }
}

export function AiGate({ runner }: { runner: ReturnType<typeof useAiRunner> }) {
  const { gate, submit, close, setAnswer, refresh, useDemo } = runner
  const quotaError = gate?.error?.includes('次数') ?? false
  const isInterview = gate?.task === 'interview' || gate?.task === 'grade'
  const title = gate?.task === 'interview' ? '验证一次，开始本轮面试' : gate?.renew ? '重新验证，继续本轮评分' : '人机验证后调用实时 AI'
  const submitLabel = gate?.busy ? '正在调用实时 AI…' : gate?.task === 'interview' ? '验证并开始面试' : gate?.renew ? '验证并继续评分' : '验证并生成'
  return (
    <Popup visible={Boolean(gate)} onMaskClick={close} position="bottom" bodyClassName="sheet-body ai-gate-sheet" style={{ '--z-index': '1100' }}>
      {gate && <>
        <div className="sheet-handle" />
        <div className="sheet-title"><div><span>HUMAN CHECK</span><h2>{title}</h2></div><Button fill="none" onClick={close}>取消</Button></div>
        <p className="sheet-note">{isInterview
          ? '本轮面试只需验证一次：出题后，接下来 5 题评分直接调用 AI，不再重复弹窗。面试与润色使用独立的每日次数，超限自动切换为标注清晰的演示结果。'
          : '为保护共享接口不被滥用，每次实时 AI 调用需完成一次人机验证，并受每网络 / 每设备每日次数限制。超限将自动切换为标注清晰的演示结果。'}</p>
        <div className="captcha-row">
          {gate.captcha
            ? <img className="captcha-img" src={`data:image/svg+xml;utf8,${encodeURIComponent(gate.captcha.svg)}`} alt="人机验证算式" />
            : <div className="captcha-img captcha-loading">加载中…</div>}
          <button type="button" className="captcha-refresh" aria-label="换一张验证图" onClick={() => void refresh()}><LoopOutline /></button>
        </div>
        <label className="captcha-answer">算式答案<Input value={gate.answer} onChange={setAnswer} placeholder="填写上面算式的结果" type="number" disabled={gate.busy} /></label>
        {gate.error && <p className={`gate-error ${quotaError ? 'quota' : ''}`}>{gate.error}</p>}
        <Button block color="primary" size="large" loading={gate.busy} onClick={() => void submit()}>{submitLabel}</Button>
        {gate.error && !quotaError && <Button block fill="outline" onClick={useDemo}>改用演示结果（非实时）</Button>}
        <p className="gate-foot"><CheckCircleOutline /> {isInterview ? '本轮凭证仅存当前页面 · 限时有效 · 平台密钥仅存服务端' : '验证凭证单次有效 · 平台密钥仅存服务端 · 自带密钥仅存当前会话'}</p>
      </>}
    </Popup>
  )
}