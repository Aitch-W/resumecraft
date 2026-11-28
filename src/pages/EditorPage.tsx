/* FLOW: Create & Manage Resume | SCREEN 3 of 4: Canvas Editor | PLATFORM: H5
   ENTRY: Profile completed or existing resume opened | EXIT: Export sheet → PDF or read-only link
   BRANCH: Invalid module input stays open; back preserves the locally saved draft. */
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type TouchEvent as ReactTouchEvent } from 'react'
import { createPortal } from 'react-dom'
import { Button, Dialog, Input, NavBar, Popup, Result, TextArea, Toast } from 'antd-mobile'
import { AddOutline, AppstoreOutline, CheckCircleOutline, CheckShieldOutline, DownlandOutline, EditSOutline, ExclamationCircleOutline, EyeOutline, FileOutline, LinkOutline, PictureOutline, SearchOutline, StarOutline } from 'antd-mobile-icons'
import { useNavigate, useParams } from 'react-router-dom'
import { demoOpenSource, diagnoseResume, openSourceTerms, polishDescription, projectifyModule, toDiagnoseResult, toOpenSourceResult, type DiagnoseGap, type DiagnoseResult, type OpenSourceResult } from '../ai'
import { AiGate, useAiRunner } from '../components/AiGate'
import { AvatarPhotoSheet } from '../components/AvatarPhotoSheet'
import { ChipSelect, ProfileForm } from '../components/ProfileForm'
import { PaginatedResume } from '../components/PaginatedResume'
import { ModuleSection, effectiveDensity, paperStyleVars } from '../components/ResumePaper'
import { TemplateThumb } from '../components/TemplateThumb'
import { templateFilters, templateMatchesFilter } from '../data'
import { useProgressive } from '../hooks/useProgressive'
import { readPhotoFile } from '../photo'
import { copyText, createShareUrl } from '../share'
import { useResumeStore } from '../store/ResumeStore'
import { DEGREE_OPTIONS, emptyProfile, type ModuleType, type Resume, type ResumeModule, type ResumeTemplate } from '../types'

const moduleLabels: Record<ModuleType, string> = {
  education: '教育背景', internship: '实习经历', project: '项目经历', skills: '技能与证书', custom: '自定义模块',
}

const gapKindLabels: Record<DiagnoseGap['kind'], string> = {
  project: '项目经历', quantify: '量化表达', skills: '技能证书', profile: '自我评价', education: '教育背景', structure: '模块结构',
}

const gapSeverityLabels: Record<DiagnoseGap['severity'], string> = {
  high: '优先补齐', medium: '建议补齐', low: '可选优化',
}

const formatStars = (count: number) => count >= 1000 ? `${(count / 1000).toFixed(1)}k` : String(count)

// 抽屉打开时按批挂载整页预览：低端机一次性排版十份简历会卡住滑入动画，
// 先给骨架再逐批填充，关闭即销毁（Popup destroyOnClose）。
function TemplateSwitchGrid({ resume, templates, activeId, photo, onPick }: { resume: Resume; templates: ResumeTemplate[]; activeId: string; photo?: string; onPick: (template: ResumeTemplate) => void }) {
  const readyCount = useProgressive(templates.length, 2, 240)
  return (
    <div className="template-switch-grid" data-ready={readyCount >= templates.length}>
      {templates.map((item, index) => (
        <button type="button" key={item.id} className={`template-switch-card ${item.id === activeId ? 'active' : ''}`} onClick={() => onPick(item)}>
          <span className="template-switch-thumb">
            {index < readyCount ? <TemplateThumb resume={resume} template={item} fallbackPhoto={photo} /> : <span className="skeleton thumb-loading" />}
          </span>
          <span className="template-switch-meta"><strong>{item.name}</strong><small>{item.description}</small></span>
          {item.id === activeId && <b className="template-current">使用中</b>}
        </button>
      ))}
    </div>
  )
}

const photoPositionLabels: Record<string, string> = {
  none: '当前模板不显示头像',
  'circle-right': '圆形头像 · 居右',
  'circle-left': '圆形头像 · 居左',
  'rect-right': '方形头像 · 居右',
  'rect-left': '方形头像 · 居左',
}

interface DragRefState {
  id: string
  timer: number | null
  raf: number
  active: boolean
  moved: boolean
  settling: boolean
  rect: { left: number; top: number; width: number } | null
  offsetX: number
  offsetY: number
  x: number
  y: number
  preDrag: Resume | null
  cleanup: (() => void) | null
}

const freshDrag = (): DragRefState => ({
  id: '', timer: null, raf: 0, active: false, moved: false, settling: false,
  rect: null, offsetX: 0, offsetY: 0, x: 0, y: 0, preDrag: null, cleanup: null,
})

function DensityToggle({ value, onChange }: { value: 'normal' | 'compact'; onChange: (value: 'normal' | 'compact') => void }) {
  return (
    <div className="density-toggle" role="group" aria-label="排版密度">
      <button type="button" className={value === 'normal' ? 'active' : ''} aria-pressed={value === 'normal'} title="标准排版：字号与留白更舒展" onClick={() => onChange('normal')}>标准</button>
      <button type="button" className={value === 'compact' ? 'active' : ''} aria-pressed={value === 'compact'} title="紧凑排版：缩小字号与间距，一页装下更多内容" onClick={() => onChange('compact')}>紧凑</button>
    </div>
  )
}

export function EditorPage() {
  const navigate = useNavigate()
  const { id } = useParams()
  const { resumes, templates } = useResumeStore()
  const resume = resumes.find(item => item.id === id)
  if (!resume) return <div className="missing-page"><Result status="error" title="找不到这份简历" description="它可能已被删除，返回首页查看其他简历。" /><Button color="primary" onClick={() => navigate('/')}>返回制作页</Button></div>
  const template = templates.find(item => item.id === resume.templateId) ?? templates[0]
  return <EditorWorkspace key={resume.id} initialResume={resume} initialTemplate={template} />
}

function EditorWorkspace({ initialResume, initialTemplate }: { initialResume: Resume; initialTemplate: ResumeTemplate }) {
  const navigate = useNavigate()
  const { updateResume, saveProfile, profile, templates, pickerTemplates } = useResumeStore()
  const [resume, setResume] = useState(initialResume)
  const template = templates.find(item => item.id === resume.templateId) ?? initialTemplate
  const [past, setPast] = useState<Resume[]>([])
  const [future, setFuture] = useState<Resume[]>([])
  const [saveState, setSaveState] = useState<'saving' | 'saved'>('saved')
  const [addOpen, setAddOpen] = useState(false)
  const [exportOpen, setExportOpen] = useState(false)
  const [exportBusy, setExportBusy] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [draft, setDraft] = useState<ResumeModule | null>(null)
  const [draftMode, setDraftMode] = useState<'new' | 'edit'>('edit')
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [overlay, setOverlay] = useState<{ id: string; width: number } | null>(null)
  const overlayRef = useRef<HTMLDivElement>(null)
  const [shareUrl, setShareUrl] = useState('')
  const [templateOpen, setTemplateOpen] = useState(false)
  const [templateFilter, setTemplateFilter] = useState('all')
  const [diagOpen, setDiagOpen] = useState(false)
  const [diagBusy, setDiagBusy] = useState(false)
  const [diagResult, setDiagResult] = useState<DiagnoseResult | null>(null)
  const [diagFilled, setDiagFilled] = useState<string[]>([])
  const [diagGapKey, setDiagGapKey] = useState<string | null>(null)
  const [diagTab, setDiagTab] = useState<'gaps' | 'opensource'>('gaps')
  const [osResult, setOsResult] = useState<OpenSourceResult | null>(null)
  const [osBusy, setOsBusy] = useState(false)
  const [osError, setOsError] = useState<string | null>(null)
  const [previewMode, setPreviewMode] = useState(false)
  const [draftFromAi, setDraftFromAi] = useState(false)
  const [aiOpen, setAiOpen] = useState(false)
  const [aiTarget, setAiTarget] = useState<ResumeModule | null>(null)
  const [photoOpen, setPhotoOpen] = useState(false)
  const [photoBusy, setPhotoBusy] = useState(false)
  const [avatarOpen, setAvatarOpen] = useState(false)
  const [demoNotice, setDemoNotice] = useState<string | null>(null)
  const runner = useAiRunner(label => setDemoNotice(label), () => setDemoNotice(null))
  const dragRef = useRef<DragRefState>(freshDrag())
  const resumeRef = useRef(resume)
  resumeRef.current = resume
  const lastDragEndRef = useRef(0)
  const threeFingerX = useRef<number | null>(null)
  const photoFileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => setSaveState('saved'), 450)
    return () => window.clearTimeout(timer)
  }, [resume])

  useEffect(() => { if (!runner.gate) { setDiagBusy(false); setOsBusy(false) } }, [runner.gate])

  const commit = (next: Resume) => {
    setSaveState('saving')
    setPast(items => [...items.slice(-29), resume])
    setFuture([])
    setResume(next)
    updateResume(next)
  }

  const undo = () => {
    const previous = past.at(-1)
    if (!previous) return
    setSaveState('saving')
    setPast(items => items.slice(0, -1))
    setFuture(items => [resume, ...items])
    setResume(previous)
    updateResume(previous)
  }

  const redo = () => {
    const next = future[0]
    if (!next) return
    setSaveState('saving')
    setFuture(items => items.slice(1))
    setPast(items => [...items, resume])
    setResume(next)
    updateResume(next)
  }

  const switchTemplate = (next: ResumeTemplate) => {
    if (next.id === resume.templateId) { setTemplateOpen(false); return }
    commit({ ...resume, templateId: next.id })
    setTemplateOpen(false)
    Toast.show(`已切换到「${next.name}」，内容保持不变`)
  }

  const density = effectiveDensity(resume, template)
  const effectivePhoto = resume.photo ?? profile?.photo
  const switchDensity = (value: 'normal' | 'compact') => {
    if (value === density) return
    commit({ ...resume, density: value })
    Toast.show(value === 'compact' ? '已切换紧凑排版：字号与间距更小，尽量一页装下' : '已恢复标准排版')
  }

  const runDiagnose = () => {
    setDiagBusy(true)
    setDiagResult(null)
    setDiagFilled([])
    runner.run('diagnose', { resume }, {
      label: '简历诊断',
      onResult: result => {
        setDiagResult(toDiagnoseResult(result))
        setDiagBusy(false)
        Toast.show('诊断完成（实时 AI），草稿需核对后保存')
      },
      demo: () => {
        setDiagResult(diagnoseResume(resume))
        setDiagBusy(false)
      },
    })
  }

  const runOpenSource = () => {
    setOsBusy(true)
    setOsError(null)
    setOsResult(null)
    runner.run('opensource', { resume, terms: openSourceTerms(resume) }, {
      label: '开源项目推荐',
      onResult: result => {
        setOsResult(toOpenSourceResult(result))
        setOsBusy(false)
        Toast.show('已从 GitHub 实时检索并匹配（实时 AI）')
      },
      demo: () => {
        setOsResult(demoOpenSource(resume))
        setOsBusy(false)
      },
      onError: message => {
        setOsError(message)
        setOsBusy(false)
      },
    })
  }

  const openGapDraft = (gap: DiagnoseGap, key: string) => {
    if (!gap.draft) return
    setDiagGapKey(key)
    setDraftFromAi(true)
    setDraftMode('new')
    setDraft({ id: crypto.randomUUID(), ...gap.draft })
    setDiagOpen(false)
  }

  const openAi = (module?: ResumeModule) => {
    setAiTarget(module ?? null)
    setAiOpen(true)
  }

  const polishTarget = () => {
    if (!aiTarget) return
    const target = aiTarget
    runner.run('polish', { text: target.description, context: { title: target.title, organization: target.organization } }, {
      label: 'AI 润色',
      onResult: result => {
        setAiOpen(false)
        setDraftMode('edit')
        setDraftFromAi(true)
        setDraft({ ...target, description: String(result.text ?? '') })
        Toast.show('AI 润色草稿已生成（实时 AI），确认后保存')
      },
      demo: () => {
        setAiOpen(false)
        setDraftMode('edit')
        setDraftFromAi(true)
        setDraft({ ...target, description: polishDescription(target.description) })
      },
    })
  }

  const projectifyTarget = () => {
    if (!aiTarget) return
    const target = aiTarget
    runner.run('projectify', { module: target }, {
      label: '经历项目化',
      onResult: result => {
        const nextModule: ResumeModule = { ...target, type: 'project', title: String(result.title || '项目经历'), organization: String(result.organization || target.organization), role: String(result.role || target.role || ''), period: String(result.period || target.period), description: String(result.description ?? '') }
        commit({ ...resume, modules: resume.modules.map(item => item.id === target.id ? nextModule : item) })
        setAiOpen(false)
        Toast.show('已转换为项目经历（实时 AI）')
      },
      demo: () => {
        commit({ ...resume, modules: resume.modules.map(item => item.id === target.id ? projectifyModule(target) : item) })
        setAiOpen(false)
      },
    })
  }

  const openNewModule = (type: ModuleType) => {
    setAddOpen(false)
    setDraftMode('new')
    setDraftFromAi(false)
    setDiagGapKey(null)
    setDraft({ id: crypto.randomUUID(), type, title: moduleLabels[type], organization: '', role: '', period: '', description: '' })
  }

  const closeDraft = () => {
    setDraft(null)
    setDiagGapKey(null)
    setDraftFromAi(false)
  }

  const saveDraft = () => {
    if (!draft?.title.trim()) {
      Toast.show('请填写模块标题')
      return
    }
    const nextModules = draftMode === 'new'
      ? [...resume.modules, draft]
      : resume.modules.map(item => item.id === draft.id ? draft : item)
    commit({ ...resume, modules: nextModules })
    const gapKey = diagGapKey
    setDraft(null)
    setDiagGapKey(null)
    setDraftFromAi(false)
    if (gapKey) {
      setDiagFilled(items => [...items, gapKey])
      setDiagOpen(true)
      Toast.show('草稿已补入简历，可继续补齐其他缺口')
    } else {
      Toast.show(draftMode === 'new' ? '模块已添加' : '修改已保存')
    }
  }

  const deleteDraft = () => {
    if (!draft) return
    Dialog.confirm({
      title: `删除「${draft.title}」？`,
      content: '可以通过顶部“撤销”恢复这次操作。',
      confirmText: '删除',
      onConfirm: () => {
        commit({ ...resume, modules: resume.modules.filter(item => item.id !== draft.id) })
        closeDraft()
        Toast.show('模块已删除')
      },
    })
  }

  const startDrag = (event: ReactPointerEvent<HTMLButtonElement>, id: string) => {
    if (event.button !== 0 || dragRef.current.active || dragRef.current.settling) return
    const box = event.currentTarget.closest<HTMLElement>('[data-module-id]')?.getBoundingClientRect()
    dragRef.current = {
      ...freshDrag(),
      id,
      rect: box ? { left: box.left, top: box.top, width: box.width } : null,
      offsetX: box ? event.clientX - box.left : 0,
      offsetY: box ? event.clientY - box.top : 0,
      x: event.clientX,
      y: event.clientY,
      timer: window.setTimeout(() => {
        const d = dragRef.current
        d.active = true
        d.preDrag = resumeRef.current
        const onMove = (e: PointerEvent) => { e.preventDefault(); dragMove(e.clientX, e.clientY) }
        const onUp = () => dragEnd()
        window.addEventListener('pointermove', onMove, { passive: false })
        window.addEventListener('pointerup', onUp)
        window.addEventListener('pointercancel', onUp)
        d.cleanup = () => {
          window.removeEventListener('pointermove', onMove)
          window.removeEventListener('pointerup', onUp)
          window.removeEventListener('pointercancel', onUp)
        }
        setDraggingId(id)
        setOverlay({ id, width: d.rect?.width ?? 320 })
        if (navigator.vibrate) navigator.vibrate(12)
      }, 360),
    }
  }

  const dragMove = (x: number, y: number) => {
    const d = dragRef.current
    if (!d.active || d.settling) return
    d.x = x
    d.y = y
    const el = overlayRef.current
    if (el) {
      // grab point sits on the right-edge handle; clamp so the lifted card never leaves the viewport
      const left = Math.max(8, Math.min(x - d.offsetX, window.innerWidth - (d.rect?.width ?? 0) - 8))
      el.style.transform = `translate3d(${left}px, ${y - d.offsetY}px, 0)`
    }
    if (y < 80) window.scrollBy(0, -14)
    else if (y > window.innerHeight - 80) window.scrollBy(0, 14)
    if (d.raf) return
    d.raf = requestAnimationFrame(() => {
      d.raf = 0
      if (!d.active || d.settling) return
      const current = resumeRef.current
      const target = document.elementFromPoint(d.x, d.y)?.closest<HTMLElement>('[data-module-id]')
      const targetId = target?.dataset.moduleId
      if (!targetId || targetId === d.id) return
      const from = current.modules.findIndex(item => item.id === d.id)
      const to = current.modules.findIndex(item => item.id === targetId)
      if (from < 0 || to < 0 || from === to) return
      const box = target.getBoundingClientRect()
      const mid = box.top + box.height / 2
      if (from < to && d.y < mid) return
      if (from > to && d.y > mid) return
      const modules = [...current.modules]
      const [moved] = modules.splice(from, 1)
      modules.splice(to, 0, moved)
      d.moved = true
      setResume({ ...current, modules })
    })
  }

  const dragEnd = () => {
    const d = dragRef.current
    if (d.timer) window.clearTimeout(d.timer)
    if (d.raf) cancelAnimationFrame(d.raf)
    if (d.cleanup) d.cleanup()
    d.timer = null
    d.raf = 0
    d.cleanup = null
    if (!d.active) { dragRef.current = freshDrag(); return }
    d.active = false
    d.settling = true
    if (d.moved) lastDragEndRef.current = Date.now()
    if (d.moved && d.preDrag) {
      setSaveState('saving')
      setPast(items => [...items.slice(-29), d.preDrag!])
      setFuture([])
      updateResume(resumeRef.current)
    }
    const id = d.id
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const el = overlayRef.current
      const slot = document.querySelector<HTMLElement>(`.resume-page:not(.is-measuring) [data-module-id="${id}"]`)
      if (el && slot) {
        const box = slot.getBoundingClientRect()
        el.classList.add('is-settling')
        el.style.transform = `translate3d(${box.left}px, ${box.top}px, 0)`
      }
      window.setTimeout(() => {
        dragRef.current = freshDrag()
        setDraggingId(null)
        setOverlay(null)
      }, 230)
    }))
  }

  useEffect(() => () => { if (dragRef.current.cleanup) dragRef.current.cleanup() }, [])

  useLayoutEffect(() => {
    if (!overlay) return
    const el = overlayRef.current
    const box = dragRef.current.rect
    if (el && box) el.style.transform = `translate3d(${box.left}px, ${box.top}px, 0)`
  }, [overlay])

  const renameResume = () => {
    let name = resume.name
    Dialog.confirm({
      title: '简历名称',
      content: <Input defaultValue={name} onChange={value => { name = value }} />,
      confirmText: '保存',
      onConfirm: () => { if (name.trim()) commit({ ...resume, name: name.trim() }) },
    })
  }

  const handleThreeFingerStart = (event: ReactTouchEvent) => {
    if (event.touches.length === 3) threeFingerX.current = event.touches[0].clientX
  }

  const handleThreeFingerEnd = (event: ReactTouchEvent) => {
    if (threeFingerX.current === null) return
    const distance = event.changedTouches[0].clientX - threeFingerX.current
    if (distance < -60) undo()
    if (distance > 60) redo()
    threeFingerX.current = null
  }

  const generateShare = () => {
    setShareUrl(createShareUrl({ ...resume, photo: effectivePhoto }, template))
    Toast.show('只读简历地址已生成')
  }

  const downloadPdf = async () => {
    if (exportBusy) return
    setExportBusy(true)
    const loading = Toast.show({ icon: 'loading', content: '正在生成 PDF…', duration: 0 })
    try {
      const { exportResumePdf } = await import('../pdf')
      await exportResumePdf(resume, template, profile?.photo)
      Toast.show('PDF 已生成，开始下载')
    } catch (error) {
      Toast.show(`PDF 生成失败：${error instanceof Error ? error.message : '未知错误'}`)
    } finally {
      loading.close()
      setExportBusy(false)
    }
  }

  const handleExportPdf = () => {
    setExportOpen(false)
    void downloadPdf()
  }

  const handlePhotoFile = async (file: File | null) => {
    if (!file) return
    setPhotoBusy(true)
    try {
      const dataUrl = await readPhotoFile(file)
      commit({ ...resume, photo: dataUrl })
      Toast.show('照片已更新，按当前模板位置显示')
    } catch {
      Toast.show('无法读取这张图片，请换一张 JPG / PNG 试试')
    } finally {
      setPhotoBusy(false)
      if (photoFileRef.current) photoFileRef.current.value = ''
    }
  }

  const removePhoto = () => {
    commit({ ...resume, photo: undefined })
    Toast.show(profile?.photo ? '已移除专用照片，恢复个人头像' : '已移除照片')
  }

  const visibleTemplates = pickerTemplates.filter(item => templateMatchesFilter(item, templateFilter))

  return (
    <div className="editor-page app-stack-page" onTouchStart={handleThreeFingerStart} onTouchEnd={handleThreeFingerEnd}>
      <NavBar
        className="stack-nav editor-nav"
        onBack={() => navigate('/')}
        right={<Button color="primary" size="small" onClick={() => { setShareUrl(''); setExportOpen(true) }}>导出 / 分享</Button>}
      >
        <button className="editor-title" type="button" onClick={renameResume}>{resume.name}<span>点击重命名</span></button>
      </NavBar>
      <div className="editor-statusbar">
        <span className={saveState === 'saved' ? 'saved' : ''}><CheckCircleOutline />{saveState === 'saved' ? '已自动保存' : '正在保存…'}</span>
        <div><button type="button" disabled={!past.length} onClick={undo}>撤销</button><button type="button" disabled={!future.length} onClick={redo}>重做</button></div>
      </div>
      {demoNotice && <div className="demo-banner" role="status">演示结果 · 非实时生成（{demoNotice}）· 次数恢复或配置接口后自动切回实时</div>}
      <main className={`editor-canvas ${previewMode ? 'is-preview' : ''}`}>
        <div className="canvas-toolbar">
          <button type="button" className="template-switch glass glass-light" onClick={() => setTemplateOpen(true)}>
            <PictureOutline /><span><strong>{template.name}</strong><small>一键切换模板</small></span>
          </button>
          <button type="button" className="diagnose-entry" onClick={() => setDiagOpen(true)} aria-label="对照范文诊断简历缺口并补齐">
            <CheckShieldOutline /><span><strong>诊断补齐</strong><small>查缺口 · 开源推荐</small></span>
          </button>
        </div>
        <div className="canvas-caption">
          <span>{previewMode ? '导出预览 · 与 PDF 一致 · 点击内容仍可修改' : 'A4 自动分页 · 点击编辑 · 长按手柄排序'}</span>
          <button type="button" className="canvas-view-toggle" aria-pressed={previewMode} onClick={() => setPreviewMode(mode => !mode)}>
            {previewMode ? <><EditSOutline />返回编辑</> : <><EyeOutline />导出预览</>}
          </button>
        </div>
        <PaginatedResume
          key={previewMode ? 'preview' : 'edit'}
          resume={resume}
          template={template}
          fallbackPhoto={profile?.photo}
          editable
          print
          draggingId={draggingId}
          onEditProfile={() => setProfileOpen(true)}
          onEditPhoto={() => setPhotoOpen(true)}
          onEditModule={module => { if (Date.now() - lastDragEndRef.current < 400) return; setDraftMode('edit'); setDraft({ ...module }) }}
          onAiModule={module => openAi(module)}
          onDragStart={startDrag}
        />
        {previewMode ? (
          <div className="preview-bar glass glass-dark">
            <div className="preview-bar-top">
              <span><EyeOutline />预览即导出效果 · 点击内容可修改</span>
              <DensityToggle value={density} onChange={switchDensity} />
            </div>
            <Button block color="primary" size="small" loading={exportBusy} onClick={() => void downloadPdf()}><DownlandOutline />导出 PDF</Button>
          </div>
        ) : (
          <p className="editor-tip">三指左右滑动可撤销 / 重做 · 实时 AI 经人机验证与限流保护，超限自动切换演示结果</p>
        )}
      </main>
      {!previewMode && <button className="floating-add" type="button" aria-label="添加简历模块" onClick={() => setAddOpen(true)}><AddOutline /><span>模块</span></button>}

      <Popup visible={addOpen} onMaskClick={() => setAddOpen(false)} position="bottom" bodyClassName="sheet-body">
        <div className="sheet-handle" /><div className="sheet-title"><div><span>BUILD YOUR STORY</span><h2>添加一个模块</h2></div><Button fill="none" onClick={() => setAddOpen(false)}>关闭</Button></div>
        <div className="module-options">
          {(['internship', 'project', 'education', 'skills', 'custom'] as ModuleType[]).map((type, index) => (
            <button type="button" key={type} onClick={() => openNewModule(type)}><span className={`module-option-icon option-${type}`}>0{index + 1}</span><span><strong>{moduleLabels[type]}</strong><small>{type === 'custom' ? '自由命名，记录独特经历' : type === 'skills' ? '展示岗位相关技能与成果' : `添加一段${moduleLabels[type]}`}</small></span><AddOutline /></button>
          ))}
        </div>
      </Popup>

      <Popup visible={templateOpen} onMaskClick={() => setTemplateOpen(false)} position="bottom" bodyClassName="sheet-body tall-sheet" destroyOnClose>
        <div className="sheet-handle" /><div className="sheet-title"><div><span>SWITCH TEMPLATE</span><h2>换个版式试试</h2></div><Button fill="none" onClick={() => setTemplateOpen(false)}>关闭</Button></div>
        <p className="sheet-note">切换模板只改变版式与配色，简历内容完整保留，可随时撤销。这里只显示已添加的模板，想要更多版式可去发现页点加号。</p>
        <div className="filter-chips" role="group" aria-label="模板筛选">
          {templateFilters.map(filter => <button type="button" key={filter.id} className={templateFilter === filter.id ? 'active' : ''} onClick={() => setTemplateFilter(filter.id)}>{filter.label}</button>)}
        </div>
        <TemplateSwitchGrid resume={resume} templates={visibleTemplates} activeId={resume.templateId} photo={profile?.photo} onPick={switchTemplate} />
      </Popup>

      <Popup visible={diagOpen} onMaskClick={() => setDiagOpen(false)} position="bottom" bodyClassName="sheet-body tall-sheet">
        <div className="sheet-handle" /><div className="sheet-title"><div><span>RESUME CHECKUP</span><h2>诊断补齐</h2></div><Button fill="none" onClick={() => setDiagOpen(false)}>关闭</Button></div>
        <div className="diag-tabs" role="tablist" aria-label="诊断分支">
          <button type="button" role="tab" aria-selected={diagTab === 'gaps'} className={diagTab === 'gaps' ? 'active' : ''} onClick={() => setDiagTab('gaps')}><CheckShieldOutline />补齐草稿</button>
          <button type="button" role="tab" aria-selected={diagTab === 'opensource'} className={diagTab === 'opensource' ? 'active' : ''} onClick={() => setDiagTab('opensource')}><SearchOutline />开源项目推荐</button>
        </div>
        {demoNotice && <div className="demo-chip">演示结果 · 非实时生成</div>}
        {diagTab === 'gaps' ? <>
          <p className="sheet-note">对照 50 份范文蒸馏的方向范式，检查模块完整度与量化表达。可补齐的缺口会生成草稿，经你核对确认后才写入简历；实时 AI 需人机验证，超限切换标注清晰的演示结果。</p>
          {!diagResult && <Button block color="primary" size="large" loading={diagBusy} onClick={runDiagnose}>{diagBusy ? '正在对照范文分析…' : '开始诊断当前简历'}</Button>}
          {diagResult && <>
            <div className="diag-summary">
              <div className="diag-summary-head"><CheckShieldOutline /><strong>{diagResult.direction ? `${diagResult.direction} · 范式对照` : '范文范式对照'}</strong>{diagResult.gaps.length === 0 && <span className="diag-ok">完整</span>}</div>
              <p>{diagResult.summary}</p>
            </div>
            {diagResult.gaps.length === 0
              ? <p className="diag-clean">未发现明显缺口：模块结构完整，保持当前内容，再针对目标岗位微调关键词即可。</p>
              : <div className="diag-gaps">
                  {diagResult.gaps.map(gap => {
                    const key = `${gap.kind}:${gap.title}`
                    const filled = diagFilled.includes(key)
                    return (
                      <div className={`diag-gap severity-${gap.severity}`} key={key}>
                        <div className="diag-gap-head"><span className="diag-sev">{gapSeverityLabels[gap.severity]}</span><strong>{gap.title}</strong><span className="diag-kind">{gapKindLabels[gap.kind]}</span></div>
                        <p className="diag-detail">{gap.detail}</p>
                        {gap.reference && <p className="diag-ref"><FileOutline />范文依据：{gap.reference}</p>}
                        {filled
                          ? <p className="diag-filled"><CheckCircleOutline />已补入简历，可在顶部撤销</p>
                          : gap.draft
                            ? <button type="button" className="diag-fill" onClick={() => openGapDraft(gap, key)}><AddOutline />生成草稿并核对</button>
                            : <p className="diag-advice">这一项需要你补充真实信息，可在对应模块或门头中编辑。</p>}
                      </div>
                    )
                  })}
                </div>}
            <Button block fill="outline" loading={diagBusy} onClick={runDiagnose}>{diagBusy ? '正在重新分析…' : '重新诊断'}</Button>
          </>}
        </> : <>
          <p className="sheet-note">按你的求职意向与技能实时检索 GitHub 仓库，AI 从中挑出能补足简历缺口的开源项目，并给出第一步贡献建议。仓库名、星数与链接均来自 GitHub 实时结果；需人机验证，超限切换标注清晰的演示结果。</p>
          {!osResult && !osError && <Button block color="primary" size="large" loading={osBusy} onClick={runOpenSource}>{osBusy ? '正在检索 GitHub 并匹配…' : '从 GitHub 实时检索推荐'}</Button>}
          {osError && (
            <div className="os-error" role="alert">
              <p><ExclamationCircleOutline />{osError}</p>
              <Button block fill="outline" loading={osBusy} onClick={runOpenSource}>重试实时检索</Button>
            </div>
          )}
          {osResult && <>
            <div className="diag-summary">
              <div className="diag-summary-head"><SearchOutline /><strong>{osResult.summary.startsWith('演示数据') ? '精选开源清单 · 演示' : 'GitHub 实时检索 · AI 匹配'}</strong></div>
              <p>{osResult.summary}</p>
            </div>
            <div className="os-repos">
              {osResult.repos.map(repo => (
                <div className="os-repo" key={repo.url}>
                  <div className="os-repo-head">
                    <strong>{repo.fullName || repo.name}</strong>
                    {repo.stars > 0 && <span className="os-stars">★ {formatStars(repo.stars)}</span>}
                    {repo.language && <span className="os-lang">{repo.language}</span>}
                  </div>
                  <p className="os-reason">{repo.reason}</p>
                  {repo.firstStep && <p className="os-step"><b>第一步</b>{repo.firstStep}</p>}
                  <button type="button" className="os-link" onClick={() => window.open(repo.url, '_blank', 'noopener,noreferrer')}><LinkOutline />在 GitHub 打开</button>
                </div>
              ))}
            </div>
            <Button block fill="outline" loading={osBusy} onClick={runOpenSource}>{osBusy ? '正在重新检索…' : '重新检索推荐'}</Button>
          </>}
        </>}
      </Popup>

      <Popup visible={aiOpen} onMaskClick={() => setAiOpen(false)} position="bottom" bodyClassName="sheet-body">
        <div className="sheet-handle" /><div className="sheet-title"><div><span>AI ASSIST</span><h2>AI 简历助手</h2></div><Button fill="none" onClick={() => setAiOpen(false)}>关闭</Button></div>
        <p className="sheet-note">实时 AI 经人机验证与每日限流保护；超限或接口不可用时自动切换为标注清晰的演示结果。</p>
        {aiTarget ? (
          <div className="ai-target">
            <div className="ai-target-name"><StarOutline /><span><strong>{aiTarget.title}</strong><small>{aiTarget.organization || moduleLabels[aiTarget.type]}</small></span></div>
            <div className="ai-actions">
              <button type="button" onClick={polishTarget}><StarOutline /><span><strong>AI 润色</strong><small>优化措辞，生成可确认的草稿</small></span></button>
              <button type="button" onClick={projectifyTarget} disabled={aiTarget.type === 'project'}><AppstoreOutline /><span><strong>经历项目化</strong><small>{aiTarget.type === 'project' ? '该模块已是项目经历' : '整理为「背景 / 职责 / 结果」结构'}</small></span></button>
            </div>
          </div>
        ) : (
          <div className="ai-module-list">
            <p>选择一个模块，体验 AI 润色或经历项目化：</p>
            {resume.modules.map(module => (
              <button type="button" key={module.id} onClick={() => setAiTarget(module)}><StarOutline /><span><strong>{module.title}</strong><small>{module.organization || moduleLabels[module.type]}</small></span></button>
            ))}
          </div>
        )}
      </Popup>

      <Popup visible={Boolean(draft)} onMaskClick={closeDraft} position="bottom" bodyClassName="sheet-body tall-sheet">
        {draft && <>
          <div className="sheet-handle" /><div className="sheet-title"><div><span>{draftMode === 'new' ? 'NEW MODULE' : 'EDIT MODULE'}</span><h2>{draftMode === 'new' ? '添加' : '编辑'}{moduleLabels[draft.type]}</h2></div><Button fill="none" onClick={closeDraft}>取消</Button></div>
          <div className="module-form">
            {draftFromAi && <p className="draft-ai-chip"><StarOutline />AI 草稿 · 内容整理自你的简历，请核对事实后再保存</p>}
            <label>模块标题<Input value={draft.title} onChange={value => setDraft({ ...draft, title: value })} placeholder="例如：项目经历" /></label>
            {draft.type !== 'skills' && <>
              {draft.type === 'education' ? <>
                <label>院校<Input value={draft.school ?? ''} onChange={value => setDraft({ ...draft, school: value })} placeholder="例如：示例大学" /></label>
                <label>学历层次<ChipSelect value={draft.degree ?? ''} onChange={value => setDraft({ ...draft, degree: value })} options={DEGREE_OPTIONS} /></label>
                <label>专业<Input value={draft.major ?? ''} onChange={value => setDraft({ ...draft, major: value })} placeholder="例如：软件工程（数智空间）" /></label>
                <label>学院 / 补充说明<Input value={draft.organization} onChange={value => setDraft({ ...draft, organization: value })} placeholder="例如：计算机与信息工程学院（选填）" /></label>
              </> : <>
                <label>组织 / 项目名称<Input value={draft.organization} onChange={value => setDraft({ ...draft, organization: value })} placeholder="例如：星河科技 · 前端实习生" /></label>
                <label>担任职位<Input value={draft.role ?? ''} onChange={value => setDraft({ ...draft, role: value })} placeholder="例如：核心开发 / 项目负责人（选填）" /></label>
              </>}
              <label>起止时间<Input value={draft.period} onChange={value => setDraft({ ...draft, period: value })} placeholder="例如：2026.06 — 2026.09" /></label>
            </>}
            <label>内容描述<TextArea value={draft.description} onChange={value => setDraft({ ...draft, description: value })} placeholder="用行动和结果描述这段经历，换行可创建多个要点" rows={6} maxLength={600} showCount /></label>
            <div className="draft-ai-row">
              <button type="button" onClick={() => runner.run('polish', { text: draft.description, context: { title: draft.title, organization: draft.organization } }, {
                label: 'AI 润色',
                onResult: result => { setDraft(cur => cur && { ...cur, description: String(result.text ?? '') }); Toast.show('AI 润色草稿已生成（实时 AI）') },
                demo: () => setDraft(cur => cur && { ...cur, description: polishDescription(cur.description) }),
              })}><StarOutline />AI 润色</button>
              <button type="button" disabled={draft.type === 'project'} onClick={() => runner.run('projectify', { module: draft }, {
                label: '经历项目化',
                onResult: result => setDraft(cur => cur && { ...cur, type: 'project', title: String(result.title || cur.title), organization: String(result.organization || cur.organization), role: String(result.role || cur.role || ''), period: String(result.period || cur.period), description: String(result.description ?? '') }),
                demo: () => setDraft(cur => cur && projectifyModule(cur)),
              })}><AppstoreOutline />转为项目</button>
            </div>
            <Button block color="primary" size="large" onClick={saveDraft}>{draftMode === 'new' ? '添加到简历' : '保存修改'}</Button>
            {draftMode === 'edit' && <Button block color="danger" fill="none" onClick={deleteDraft}>删除此模块</Button>}
          </div>
        </>}
      </Popup>

      <Popup visible={profileOpen} onMaskClick={() => setProfileOpen(false)} position="bottom" bodyClassName="sheet-body tall-sheet">
        <div className="sheet-handle" /><div className="sheet-title"><div><span>BASIC PROFILE</span><h2>编辑基础资料</h2></div><Button fill="none" onClick={() => setProfileOpen(false)}>取消</Button></div>
        <ProfileForm initialValue={{ ...resume.profile, photo: profile?.photo }} submitLabel="更新到简历" onSubmit={value => { commit({ ...resume, profile: { ...value, photo: undefined } }); saveProfile(value); setProfileOpen(false); Toast.show('基础资料已更新') }} onCancel={() => setProfileOpen(false)} />
      </Popup>

      <Popup visible={photoOpen} onMaskClick={() => setPhotoOpen(false)} position="bottom" bodyClassName="sheet-body">
        <div className="sheet-handle" /><div className="sheet-title"><div><span>PROFILE PHOTO</span><h2>简历照片</h2></div><Button fill="none" onClick={() => setPhotoOpen(false)}>关闭</Button></div>
        <p className="sheet-note">未单独上传时自动复用个人头像；照片仅保存在本机，按当前模板的头像位置与形状显示，导出 PDF 与在线分享都会带上，切换模板自动适配。</p>
        <div className="photo-sheet">
          <div className={`photo-preview photo-${template.photo ?? 'circle-right'} ${effectivePhoto ? 'has-photo' : ''}`}>
            {effectivePhoto ? <img src={effectivePhoto} alt="当前简历照片" /> : <span>{(resume.profile.name || '职').slice(0, 1)}</span>}
          </div>
          <div className="photo-meta">
            <strong>{resume.photo ? '本简历专用照片' : effectivePhoto ? '复用个人头像' : '还没有照片'}</strong>
            <small>{photoPositionLabels[template.photo ?? 'circle-right']} · 建议正面免冠照，自动压缩存储</small>
          </div>
        </div>
        <div className="photo-actions">
          <Button block color="primary" size="large" loading={photoBusy} onClick={() => photoFileRef.current?.click()}><PictureOutline />{resume.photo ? '更换专用照片' : effectivePhoto ? '上传本简历专用照片' : '上传照片'}</Button>
          {resume.photo && <Button block fill="outline" color="danger" onClick={removePhoto}>移除专用照片</Button>}
          {!resume.photo && <Button block fill="outline" onClick={() => { setPhotoOpen(false); setAvatarOpen(true) }}>管理个人头像</Button>}
        </div>
        <input ref={photoFileRef} type="file" accept="image/*" hidden onChange={event => handlePhotoFile(event.target.files?.[0] ?? null)} />
      </Popup>

      <AvatarPhotoSheet open={avatarOpen} onClose={() => setAvatarOpen(false)} photo={profile?.photo} name={profile?.name || resume.profile.name} onSave={next => { saveProfile({ ...(profile ?? emptyProfile), photo: next }); Toast.show(next ? '个人头像已更新，所有简历自动复用' : '个人头像已移除') }} />

      <Popup visible={exportOpen} onMaskClick={() => setExportOpen(false)} position="bottom" bodyClassName="sheet-body">
        <div className="sheet-handle" /><div className="sheet-title"><div><span>READY TO GO</span><h2>让简历出发</h2></div><Button fill="none" onClick={() => setExportOpen(false)}>关闭</Button></div>
        <p className="sheet-note">导出会自动隐藏编辑卡片边框、拖动手柄和 AI 按钮，只保留模板本身的版式。建议先打开「导出预览」边看边改，确认后再导出。</p>
        <div className="export-density">
          <div><strong>排版密度</strong><small>紧凑版缩小字号与间距，尽量把全部内容收进一页；导出与预览同步生效</small></div>
          <DensityToggle value={density} onChange={switchDensity} />
        </div>
        <div className="export-options">
          <button type="button" disabled={exportBusy} onClick={handleExportPdf}><span><DownlandOutline /></span><div><strong>导出 PDF</strong><small>本机直接生成并下载 PDF 文件，效果与导出预览一致</small></div><b>PDF</b></button>
          <button type="button" onClick={() => { setExportOpen(false); setPreviewMode(true) }}><span><EyeOutline /></span><div><strong>打开导出预览</strong><small>在编辑页查看导出效果，点击内容可继续修改</small></div><b>预览</b></button>
          <button type="button" onClick={generateShare}><span><LinkOutline /></span><div><strong>生成在线简历地址</strong><small>创建包含当前内容的只读演示链接</small></div><b>URL</b></button>
        </div>
        {shareUrl && <div className="share-result"><label>只读简历地址<Input value={shareUrl} readOnly onClick={event => event.currentTarget.select()} /></label><p>原型链接内嵌简历数据，获得链接的人均可查看。</p><div><Button block onClick={() => { window.open(shareUrl, '_blank', 'noopener,noreferrer') }}>打开预览</Button><Button block color="primary" onClick={async () => { await copyText(shareUrl); Toast.show('链接已复制') }}>复制地址</Button></div></div>}
      </Popup>

      {overlay && (() => {
        const overlayModule = resume.modules.find(item => item.id === overlay.id)
        if (!overlayModule) return null
        return createPortal(
          <div className="drag-overlay" ref={overlayRef} style={{ width: overlay.width, ...paperStyleVars(template) } as CSSProperties}>
            <div className="drag-lift"><ModuleSection module={overlayModule} editable /></div>
          </div>,
          document.body,
        )
      })()}

      <AiGate runner={runner} />
    </div>
  )
}
