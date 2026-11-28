import { useEffect, useRef, useState } from 'react'
import { Button, Popup, TextArea, Toast } from 'antd-mobile'
import { CheckCircleOutline, FileOutline, PictureOutline } from 'antd-mobile-icons'
import { useNavigate } from 'react-router-dom'
import { applyJdResult, DEMO_JD_TEXT, extractRole, generateJdResume } from '../ai'
import { starterModules } from '../data'
import { useResumeStore } from '../store/ResumeStore'
import type { Resume } from '../types'
import { compressImage } from '../utils/image'
import type { useAiRunner } from './AiGate'

interface JdResultState {
  resumeId: string
  score: number
  keywords: string[]
  changes: string[]
  demo: boolean
}

export function JdMatchSheet({ open, onClose, runner }: { open: boolean; onClose: () => void; runner: ReturnType<typeof useAiRunner> }) {
  const { resumes, profile, templates, createResume, updateResume } = useResumeStore()
  const navigate = useNavigate()
  const imageRef = useRef<HTMLInputElement>(null)
  const [jdText, setJdText] = useState('')
  const [choice, setChoice] = useState('')
  const [generating, setGenerating] = useState(false)
  const [result, setResult] = useState<JdResultState | null>(null)
  const effectiveChoice = choice || resumes[0]?.id || 'new'

  useEffect(() => { if (!runner.gate) setGenerating(false) }, [runner.gate])

  const ocrImage = async (file: File | null) => {
    if (!file) return
    try {
      Toast.show({ icon: 'loading', content: '正在读取图片…', duration: 0 })
      const image = await compressImage(file)
      Toast.clear()
      runner.run('import', { mode: 'jd', image }, {
        label: 'JD 截图识别',
        onResult: r => {
          const text = String(r.jd ?? '')
          if (text) setJdText(text)
          Toast.show('JD 已识别，可继续修改')
        },
        demo: () => { setJdText(DEMO_JD_TEXT); Toast.show('演示 JD · 非实时识别') },
      })
    } catch (err) {
      Toast.clear()
      Toast.show((err as Error).message || '图片读取失败')
    } finally {
      if (imageRef.current) imageRef.current.value = ''
    }
  }

  const finish = (next: Resume, score: number, keywords: string[], changes: string[], demo: boolean) => {
    let id = next.id
    if (next.id) updateResume(next)
    else id = createResume(next.name, next.templateId, next.profile, next.modules).id
    setResult({ resumeId: id, score, keywords, changes, demo })
    setGenerating(false)
  }

  const run = () => {
    if (jdText.trim().length < 10) { Toast.show('请先粘贴或截图识别一段完整 JD（至少 10 个字）'); return }
    if (effectiveChoice === 'new' && !profile) { Toast.show('还没有基础资料：请先用模板新建一份简历'); return }
    const base = resumes.find(item => item.id === effectiveChoice) ?? null
    const draft: Resume = base ?? {
      id: '',
      name: `JD 匹配 · ${extractRole(jdText) || '新简历'}`,
      templateId: templates[0].id,
      profile: profile!,
      modules: starterModules(),
      updatedAt: '',
    }
    setGenerating(true)
    setResult(null)
    runner.run('jd', { resume: draft, jd: jdText }, {
      label: 'JD 匹配',
      onResult: r => finish(applyJdResult(draft, r), Number(r.score) || 0, (r.keywords as string[]) ?? [], (r.changes as string[]) ?? [], false),
      demo: () => {
        const r = generateJdResume(draft, jdText)
        finish(r.resume, r.score, r.keywords, r.changes, true)
      },
    })
  }

  return (
    <Popup visible={open} onMaskClick={onClose} position="bottom" bodyClassName="sheet-body tall-sheet" destroyOnClose>
      <div className="sheet-handle" />
      <div className="sheet-title"><div><span>JD MATCH</span><h2>按 JD 生成匹配简历</h2></div><Button fill="none" onClick={onClose}>关闭</Button></div>
      <p className="sheet-note">粘贴 JD 或直接截图识别；可基于旧简历修改，也可用已保存的基础资料新建。实时 AI 需人机验证，超限切换演示结果并明确标注。</p>
      <div className="jd-step-label">1 · 输入 JD</div>
      <div className="jd-input">
        <TextArea value={jdText} onChange={setJdText} placeholder="粘贴目标岗位的 JD，例如：岗位：前端开发实习生，熟悉 React、TypeScript…" rows={5} maxLength={2000} showCount />
      </div>
      <button type="button" className="jd-ocr-btn" onClick={() => imageRef.current?.click()}><PictureOutline /><span><strong>截图识别 JD</strong><small>招聘页截图 → 自动转文字，可再修改</small></span></button>
      <input ref={imageRef} type="file" accept="image/*" hidden onChange={event => ocrImage(event.target.files?.[0] ?? null)} />
      <div className="jd-step-label">2 · 选择基础简历</div>
      <div className="filter-chips jd-resume-chips" role="group" aria-label="选择基础简历">
        {resumes.map(item => <button type="button" key={item.id} className={effectiveChoice === item.id ? 'active' : ''} onClick={() => setChoice(item.id)}>{item.name}</button>)}
        <button type="button" className={effectiveChoice === 'new' ? 'active' : ''} onClick={() => setChoice('new')} disabled={!profile}>用基础资料新建</button>
      </div>
      {!profile && <p className="jd-new-hint">还没有保存基础资料时，只能基于已有简历修改。</p>}
      <Button block color="primary" size="large" loading={generating} onClick={run}>{generating ? '正在分析 JD…' : '一键生成匹配简历'}</Button>
      {result && (
        <div className="jd-result">
          <div className="jd-score"><b>{result.score}</b><span>JD 匹配度<br /><small>{result.demo ? '演示估算 · 非实时' : 'AI 估算'}</small></span></div>
          {result.keywords.length > 0 && <div className="jd-keywords">{result.keywords.map(keyword => <span key={keyword}>{keyword}</span>)}</div>}
          <ul>{result.changes.map(change => <li key={change}>{change}</li>)}</ul>
          <Button block fill="outline" onClick={() => { onClose(); navigate(`/editor/${result.resumeId}`) }}><CheckCircleOutline /> 打开生成的简历</Button>
        </div>
      )}
      <p className="gate-foot"><FileOutline /> 生成结果保存在本机，可随时继续编辑或导出</p>
    </Popup>
  )
}
