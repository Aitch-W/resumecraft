/* FLOW: Create & Manage Resume | SCREEN 2 of 4: Template & Profile | PLATFORM: H5
   ENTRY: New Resume or Discover template | EXIT: Use Template → Profile → Editor
   BRANCH: Invalid imported JSON stays here with an error; cancel returns to previous page. */
import { useRef, useState } from 'react'
import { Button, NavBar, Popup, Toast } from 'antd-mobile'
import { AddOutline, CheckCircleOutline, FileOutline, PictureOutline, SetOutline } from 'antd-mobile-icons'
import { useLocation, useNavigate } from 'react-router-dom'
import { demoImport, type ImportDemoResult } from '../ai'
import { AiGate, useAiRunner } from '../components/AiGate'
import { JdMatchSheet } from '../components/JdMatchSheet'
import { ProfileForm } from '../components/ProfileForm'
import { TemplateThumb } from '../components/TemplateThumb'
import { previewResume, starterModules, templateFilters, templateMatchesFilter } from '../data'
import { useResumeStore } from '../store/ResumeStore'
import { emptyProfile, type Profile, type ResumeModule, type ResumeTemplate, type TemplateLayout } from '../types'
import { compressImage } from '../utils/image'

const layoutAliases: Record<string, TemplateLayout> = { modern: 'banner', warm: 'sidebar' }
const validLayouts: TemplateLayout[] = ['classic', 'classic-left', 'centered', 'banner', 'banner-split', 'sidebar']

export function CreatePage() {
  const navigate = useNavigate()
  const location = useLocation()
  const fileRef = useRef<HTMLInputElement>(null)
  const imageRef = useRef<HTMLInputElement>(null)
  const { resumes, templates, pickerTemplates, profile, createResume, addTemplate } = useResumeStore()
  const requestedId = (location.state as { templateId?: string } | null)?.templateId
  const [selectedId, setSelectedId] = useState(requestedId ?? pickerTemplates[0].id)
  const [filter, setFilter] = useState('all')
  const [step, setStep] = useState<1 | 2>(1)
  const [editingProfile, setEditingProfile] = useState(!profile)
  const [jdOpen, setJdOpen] = useState(false)
  const [oldOpen, setOldOpen] = useState(false)
  const [demoNotice, setDemoNotice] = useState<string | null>(null)
  const runner = useAiRunner(label => setDemoNotice(label), () => setDemoNotice(null))
  const selectedTemplate = templates.find(item => item.id === selectedId) ?? pickerTemplates[0]
  const visibleTemplates = pickerTemplates.filter(item => templateMatchesFilter(item, filter))

  const importTemplate = async (file: File | null) => {
    if (!file) return
    try {
      const value = JSON.parse(await file.text()) as Partial<ResumeTemplate>
      const rawLayout = value.layout ?? ''
      const layout = layoutAliases[rawLayout] ?? rawLayout
      if (!value.name || !value.accent || !/^#[0-9a-fA-F]{6}$/.test(value.accent) || !validLayouts.includes(layout as TemplateLayout)) {
        throw new Error('invalid')
      }
      const template: ResumeTemplate = {
        id: `imported-${crypto.randomUUID()}`,
        name: value.name.slice(0, 20),
        description: value.description?.slice(0, 40) || '本地导入模板',
        accent: value.accent,
        layout: layout as TemplateLayout,
        imported: true,
      }
      addTemplate(template)
      setSelectedId(template.id)
      Toast.show(`已导入「${template.name}」`)
    } catch {
      Toast.show('模板格式不正确，请使用含 name、accent、layout 的 JSON')
    } finally {
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const applyImport = (raw: ImportDemoResult, demo: boolean) => {
    if (raw.kind === 'template') {
      const t = raw.template ?? {}
      const layout = validLayouts.includes(t.layout as TemplateLayout) ? t.layout as TemplateLayout : 'classic-left'
      const accent = /^#[0-9a-fA-F]{6}$/.test(t.accent ?? '') ? t.accent as string : '#1f2937'
      const template: ResumeTemplate = {
        id: `imported-${crypto.randomUUID()}`,
        name: `${demo ? '演示' : '识图'}模板 · ${String(t.name || '').slice(0, 12) || '自定义版式'}`,
        description: demo ? '演示结果 · 非实时生成' : '图片识别版式 · 可继续微调',
        accent,
        layout,
        imported: true,
        photo: t.photo,
        columns: t.columns,
        sidebarSide: t.sidebarSide,
        bannerTone: t.bannerTone,
        density: t.density,
        sectionBand: t.sectionBand,
        contactBand: t.contactBand,
        bannerStrip: t.bannerStrip,
        headingSize: t.headingSize,
        sectionEn: t.sectionEn,
        nameSize: t.nameSize,
      }
      addTemplate(template)
      setSelectedId(template.id)
      setFilter('all')
      Toast.show(demo ? '已载入演示模板 · 非实时生成' : `已导入模板「${template.name}」`)
      return
    }
    const nextProfile: Profile = { ...emptyProfile, ...(raw.profile ?? {}) }
    const rawModules = raw.modules?.length ? raw.modules : starterModules()
    const modules: ResumeModule[] = rawModules.map(module => ({ ...module, id: crypto.randomUUID() }))
    const resume = createResume(
      `${demo ? '演示导入 · ' : ''}${nextProfile.name || '导入简历'} · ${nextProfile.title || '待完善'}`,
      selectedTemplate.id,
      nextProfile,
      modules,
    )
    Toast.show(demo ? '已载入演示简历 · 非实时生成' : '识图导入完成，正在进入编辑')
    navigate(`/editor/${resume.id}`, { replace: true })
  }

  const importImage = async (file: File | null) => {
    if (!file) return
    try {
      Toast.show({ icon: 'loading', content: '正在读取图片…', duration: 0 })
      const image = await compressImage(file)
      Toast.clear()
      runner.run('import', { mode: 'auto', image }, {
        label: '识图导入',
        onResult: result => applyImport(result as unknown as ImportDemoResult, false),
        demo: () => applyImport({ kind: 'resume', ...demoImport() }, true),
      })
    } catch (err) {
      Toast.clear()
      Toast.show((err as Error).message || '图片读取失败')
    } finally {
      if (imageRef.current) imageRef.current.value = ''
    }
  }

  const startEditing = (nextProfile: Profile) => {
    const resume = createResume(`${nextProfile.title} · ${selectedTemplate.name}`, selectedTemplate.id, nextProfile, starterModules())
    Toast.show('简历已创建，点击卡片即可编辑')
    navigate(`/editor/${resume.id}`, { replace: true })
  }

  return (
    <div className="create-page app-stack-page">
      <NavBar className="stack-nav" onBack={() => step === 2 ? setStep(1) : navigate(-1)}>新建简历</NavBar>
      <div className="create-progress" aria-label={`当前第 ${step} 步，共 3 步`}>
        {['选择模板', '基础资料', '开始创作'].map((label, index) => <div className={index + 1 <= step ? 'active' : ''} key={label}><span>{index + 1 < step ? '✓' : `0${index + 1}`}</span><small>{label}</small></div>)}
      </div>
      {step === 1 ? (
        <main className="create-content template-step">
          <div className="create-title"><p className="eyebrow">QUICK START</p><h1>先处理手头的简历。</h1><p>导入旧简历直接修改，或按 JD 生成匹配版本；也可以从零选模板新建。</p></div>
          {demoNotice && <div className="demo-chip" role="status">演示结果 · 非实时生成（{demoNotice}）</div>}
          <div className="quick-start">
            <button className="import-template quick-primary glass glass-dark" type="button" onClick={() => imageRef.current?.click()}><PictureOutline /><span><strong>导入图片 · 简历或模板</strong><small>旧简历照片 / 截图直接改，版式图片自动生成模板</small></span><AddOutline /></button>
            <button className="import-template glass glass-light" type="button" onClick={() => setJdOpen(true)}><FileOutline /><span><strong>按 JD 匹配简历</strong><small>粘贴或截图 JD，基于旧简历修改或用资料新建</small></span><AddOutline /></button>
            {resumes.length > 0 && <button className="import-template glass glass-light" type="button" onClick={() => setOldOpen(true)}><SetOutline /><span><strong>修改旧简历</strong><small>{resumes.length} 份本机简历，选一份继续编辑</small></span><AddOutline /></button>}
          </div>
          <div className="template-section-title"><strong>制作新简历 · 选模板</strong><small>精选 {pickerTemplates.length} 套常用版式 · 更多模板去发现页点加号添加</small></div>
          <div className="filter-chips" role="group" aria-label="模板筛选">
            {templateFilters.map(item => <button type="button" key={item.id} className={filter === item.id ? 'active' : ''} onClick={() => setFilter(item.id)}>{item.label}</button>)}
          </div>
          <div className="create-template-grid">
            {visibleTemplates.map(template => (
              <button type="button" className={`create-template-card glass glass-light ${selectedId === template.id ? 'selected' : ''}`} key={template.id} onClick={() => setSelectedId(template.id)}>
                <span className="create-template-thumb">
                  <TemplateThumb template={template} resume={previewResume(template.id)} />
                </span>
                <span className="create-template-meta"><strong>{template.name}{template.imported && <span className="imported-label">导入</span>}</strong><small>{template.description}</small></span>
                <span className="select-radio">{selectedId === template.id && <i />}</span>
              </button>
            ))}
          </div>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={event => importTemplate(event.target.files?.[0] ?? null)} />
          <input ref={imageRef} type="file" accept="image/*" hidden onChange={event => importImage(event.target.files?.[0] ?? null)} />
          <div className="import-row">
            <button className="import-template" type="button" onClick={() => fileRef.current?.click()}><FileOutline /><span><strong>导入模板 JSON</strong><small>name / accent / layout 配置 · 仅保存在当前设备</small></span><AddOutline /></button>
          </div>
        </main>
      ) : (
        <main className="create-content profile-step">
          <div className="create-title"><p className="eyebrow">YOUR FOUNDATION</p><h1>{profile && !editingProfile ? '沿用熟悉的自己。' : '先认识一下你。'}</h1><p>{profile && !editingProfile ? '基础资料已保存，可直接带入新简历。' : '这些信息只需填写一次，下次可直接复用。'}</p></div>
          {profile && !editingProfile ? (
            <div className="reuse-profile-card glass glass-light">
              <div className="reuse-avatar">{profile.photo ? <img src={profile.photo} alt="" /> : profile.name.slice(0, 1)}</div>
              <div className="reuse-main"><span className="saved-label"><CheckCircleOutline /> 已保存资料</span><h2>{profile.name}</h2><p>{profile.title}</p><div>{profile.base || '未填写 Base'}{profile.remote ? ' · 远程办公' : ''} · {profile.email || '未填写邮箱'}</div></div>
              <button type="button" onClick={() => setEditingProfile(true)}>修改资料</button>
            </div>
          ) : (
            <ProfileForm key={profile?.name || 'first'} initialValue={profile ?? emptyProfile} submitLabel="保存并进入编辑" onSubmit={startEditing} onCancel={profile ? () => setEditingProfile(false) : undefined} />
          )}
          {profile && !editingProfile && <Button block color="primary" size="large" className="primary-next" onClick={() => startEditing(profile)}>沿用资料，开始创作</Button>}
        </main>
      )}
      {step === 1 && (
        <div className="create-actionbar">
          <span className="create-actionbar-thumb">
            <TemplateThumb template={selectedTemplate} resume={previewResume(selectedTemplate.id)} />
          </span>
          <span className="create-actionbar-info"><small>已选模板</small><strong>{selectedTemplate.name}</strong></span>
          <Button color="primary" size="large" onClick={() => { setEditingProfile(!profile); setStep(2) }}>使用此模板</Button>
        </div>
      )}
      <JdMatchSheet open={jdOpen} onClose={() => setJdOpen(false)} runner={runner} />
      <Popup visible={oldOpen} onMaskClick={() => setOldOpen(false)} position="bottom" bodyClassName="sheet-body">
        <div className="sheet-handle" />
        <div className="sheet-title"><div><span>CONTINUE</span><h2>选一份旧简历继续修改</h2></div><Button fill="none" onClick={() => setOldOpen(false)}>取消</Button></div>
        <div className="old-resume-list">
          {resumes.map(item => (
            <button type="button" key={item.id} onClick={() => { setOldOpen(false); navigate(`/editor/${item.id}`) }}>
              <span><strong>{item.name}</strong><small>更新于 {new Date(item.updatedAt).toLocaleDateString('zh-CN')}</small></span><AddOutline />
            </button>
          ))}
        </div>
      </Popup>
      <AiGate runner={runner} />
    </div>
  )
}
