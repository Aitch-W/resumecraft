import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react'
import { PictureOutline, StarOutline } from 'antd-mobile-icons'
import type { Profile, Resume, ResumeModule, ResumeTemplate } from '../types'

export interface PaperHandlers {
  editable?: boolean
  draggingId?: string | null
  onEditModule?: (module: ResumeModule) => void
  onEditProfile?: () => void
  onEditPhoto?: () => void
  onAiModule?: (module: ResumeModule) => void
  onDragStart?: (event: ReactPointerEvent<HTMLButtonElement>, id: string) => void
}

interface ResumePaperProps extends PaperHandlers {
  resume: Resume
  template: ResumeTemplate
  mini?: boolean
  print?: boolean
  fallbackPhoto?: string
}

export const moduleEnglish: Record<ResumeModule['type'], string> = {
  education: 'Education',
  internship: 'Experience',
  project: 'Projects',
  skills: 'Skills',
  custom: 'Highlights',
}

const sidebarTypes = new Set<ResumeModule['type']>(['skills', 'education', 'custom'])

export function splitModules(modules: ResumeModule[], twoColumns: boolean) {
  if (!twoColumns) return { main: modules, side: [] as ResumeModule[] }
  return {
    main: modules.filter(module => !sidebarTypes.has(module.type)),
    side: modules.filter(module => sidebarTypes.has(module.type)),
  }
}

export function sidebarSideOf(template: ResumeTemplate): 'left' | 'right' {
  return template.sidebarSide ?? 'right'
}

// 用户手动选择的密度优先于模板自带密度；编辑、预览、导出、分享共用这一判定
export function effectiveDensity(resume: Resume, template: ResumeTemplate): 'normal' | 'compact' {
  return resume.density ?? template.density ?? 'normal'
}

export function templateDetailClass(template: ResumeTemplate): string {
  return [
    template.sectionBand ? 'band-on' : '',
    template.contactBand ? 'contact-band' : '',
    template.bannerStrip ? 'banner-strip' : '',
    template.headingSize === 'sm' ? 'head-sm' : '',
    template.sectionEn === 'right' ? 'en-right' : template.sectionEn === 'none' ? 'en-none' : '',
    template.nameSize ? `name-${template.nameSize}` : '',
  ].filter(Boolean).join(' ')
}

// Only source templates with a section band get the dark left bar + light band;
// every other template keeps its slim underlined heading.
export function paperStyleVars(template: ResumeTemplate): CSSProperties {
  const vars: Record<string, string> = { '--resume-accent': template.accent }
  if (template.sectionBand) {
    vars['--mod-pad'] = '3px 8px'
    vars['--mod-band'] = '#efefef'
    vars['--mod-rule'] = '0px'
    vars['--mod-bar-w'] = '3px'
    vars['--mod-bar'] = template.accent
    vars['--mod-ink'] = '#2b2f33'
  }
  return vars as CSSProperties
}

function contactRowsFor(profile: Profile) {
  const compact = (items: (ContactItem | '' | false)[]) => items.filter((item): item is ContactItem => Boolean(item))
  const basic = compact([
    profile.gender && { key: 'gender', value: profile.gender },
    profile.age && { key: 'age', label: '年龄', value: `${profile.age}岁` },
    { key: 'phone', icon: 'phone', value: profile.phone || 'XXX-XXXX-XXXX' },
    { key: 'email', icon: 'mail', value: profile.email || 'name@email.com' },
  ])
  const intent = compact([
    { key: 'intent', label: '求职意向', value: profile.title || '目标职位' },
    profile.salary && { key: 'salary', label: '期望薪资', value: profile.salary },
  ])
  const tags = compact([
    profile.freshGrad === '是' && { key: 'fresh', value: profile.gradYear ? `${profile.gradYear}届应届生` : '应届生' },
    profile.freshGrad === '否' && profile.workYears && { key: 'workYears', value: `${profile.workYears}工作经验` },
    profile.arrival && { key: 'arrival', value: profile.arrival },
    profile.duration && { key: 'duration', value: profile.duration },
    profile.daysPerWeek && { key: 'days', value: profile.daysPerWeek },
    profile.base && { key: 'base', value: `Base ${profile.base}` },
    profile.remote && { key: 'remote', value: '远程办公' },
  ])
  const links = compact([
    profile.website && { key: 'website', icon: 'globe', value: profile.website },
    profile.github && { key: 'github', icon: 'github', value: profile.github },
  ])
  return { basic, intent, tags, links }
}

interface ContactItem { key: string; value: string; label?: string; icon?: 'phone' | 'mail' | 'globe' | 'github' }

function ContactIcon({ kind }: { kind: NonNullable<ContactItem['icon']> }) {
  if (kind === 'phone') return <svg className="c-ico" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M5.4 2.6c.5-.2 1 .1 1.2.6l.7 1.7c.2.4.1.9-.3 1.2l-.9.8a8.6 8.6 0 0 0 3 3l.8-.9c.3-.4.8-.5 1.2-.3l1.7.7c.5.2.8.7.6 1.2l-.4 1.3c-.2.6-.8 1-1.4 1C6.5 12.9 3.1 9.5 3.1 4.4c0-.6.4-1.2 1-1.4l1.3-.4Z"/></svg>
  if (kind === 'mail') return <svg className="c-ico" viewBox="0 0 16 16" aria-hidden="true"><rect x="1.8" y="3.2" width="12.4" height="9.6" rx="1.6" fill="none" stroke="currentColor" strokeWidth="1.4"/><path d="m2.6 4.4 5.4 4 5.4-4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/></svg>
  if (kind === 'globe') return <svg className="c-ico" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.2" fill="none" stroke="currentColor" strokeWidth="1.4"/><path d="M1.8 8h12.4M8 1.8c-2.4 2.5-2.4 9.9 0 12.4 2.4-2.5 2.4-9.9 0-12.4Z" fill="none" stroke="currentColor" strokeWidth="1.2"/></svg>
  return <svg className="c-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>
}

function ContactSpan({ item }: { item: ContactItem }) {
  return (
    <span className={`contact-item contact-${item.key}`}>
      {item.icon && <ContactIcon kind={item.icon} />}
      {item.label && <b>{item.label}:</b>}
      {item.value}
    </span>
  )
}

export function ContactRows({ profile }: { profile: Profile }) {
  const { basic, intent, tags, links } = contactRowsFor(profile)
  return (
    <div className="resume-contact">
      <div className="contact-row contact-basic">{basic.map(item => <ContactSpan key={item.key} item={item} />)}</div>
      <div className="contact-row contact-intent">{intent.map(item => <ContactSpan key={item.key} item={item} />)}</div>
      {tags.length > 0 && <div className="contact-tags">{tags.map(item => <span className="contact-tag" key={item.key}>{item.value}</span>)}</div>}
      {links.length > 0 && <div className="contact-row contact-links">{links.map(item => <ContactSpan key={item.key} item={item} />)}</div>}
    </div>
  )
}

export function Monogram({ resume, template, editable, onEditPhoto, fallbackPhoto }: { resume: Resume; template: ResumeTemplate; editable?: boolean; onEditPhoto?: () => void; fallbackPhoto?: string }) {
  const photo = template.photo ?? 'circle-right'
  const photoSrc = resume.photo ?? fallbackPhoto
  const letter = (resume.profile.name || '职').slice(0, 1)
  const className = `resume-monogram photo-${photo} ${photoSrc ? 'has-photo' : ''} ${editable ? 'has-photo-trigger' : ''}`
  const face = (
    <span className="monogram-face">
      {photoSrc
        ? <img className="resume-photo-img" src={photoSrc} alt={`${resume.profile.name || '简历'}的照片`} />
        : <span className="monogram-letter">{letter}</span>}
      {editable && !photoSrc && <span className="photo-upload-hint" aria-hidden="true"><PictureOutline /><i>照片</i></span>}
    </span>
  )
  if (editable) {
    return (
      <button type="button" className={className} aria-label={photoSrc ? '更换简历照片' : '上传简历照片'} onClick={event => { event.stopPropagation(); onEditPhoto?.() }}>
        {face}
        {photoSrc && <span className="photo-badge" aria-hidden="true"><PictureOutline /></span>}
      </button>
    )
  }
  return <div className={className} aria-hidden={photoSrc ? undefined : 'true'}>{face}</div>
}

export function ModuleSection({ module, lines, showHead = true, stub = false, continued = false, resumed = false, editable, draggingId, onEditModule, onAiModule, onDragStart }: PaperHandlers & { module: ResumeModule; lines?: [number, number]; showHead?: boolean; stub?: boolean; continued?: boolean; resumed?: boolean }) {
  const allLines = module.description.split('\n')
  const visible = lines ? allLines.slice(lines[0], lines[1]) : allLines
  const eduLine = module.type === 'education' ? [module.school, module.degree, module.major].filter(Boolean).join(' ') : ''
  return (
    <section
      data-flow="module"
      data-flow-id={module.id}
      data-flow-part={lines ? `${lines[0]}:${lines[1]}` : 'all'}
      data-module-id={module.id}
      className={`resume-module ${editable ? 'module-editable' : ''} ${stub ? 'module-stub' : ''} ${continued ? 'module-continued' : ''} ${resumed ? 'module-resumed' : ''} ${draggingId === module.id ? 'is-dragging' : ''}`}
      onClick={() => { if (editable && draggingId !== module.id) onEditModule?.(module) }}
    >
      {showHead && (
        <div className="module-heading">
          <h3>{module.title}<span className="mod-en"><i className="mod-slash">/</i>{moduleEnglish[module.type]}</span></h3>
          {editable && (
            <div className="module-actions">
              {onAiModule && (
                <button type="button" className="module-ai-hint" aria-label={`对${module.title}使用 AI 助手`} onClick={event => { event.stopPropagation(); onAiModule(module) }}>
                  <StarOutline />
                </button>
              )}
              <button
                type="button"
                className="drag-handle"
                aria-label={`长按拖动${module.title}`}
                onClick={event => event.stopPropagation()}
                onPointerDown={event => onDragStart?.(event, module.id)}
              >
                <svg viewBox="0 0 16 20" width="16" height="20" aria-hidden="true"><g fill="currentColor"><circle cx="4" cy="3" r="1.4"/><circle cx="12" cy="3" r="1.4"/><circle cx="4" cy="10" r="1.4"/><circle cx="12" cy="10" r="1.4"/><circle cx="4" cy="17" r="1.4"/><circle cx="12" cy="17" r="1.4"/></g></svg>
              </button>
            </div>
          )}
        </div>
      )}
      {showHead && !stub && (eduLine || module.organization || module.period || module.role) && (
        <div className={`module-meta ${eduLine ? 'edu-line' : ''}`}>
          <span className="meta-main">
            <strong>{eduLine || module.organization}</strong>
            {eduLine && module.organization && <span className="module-role">{module.organization}</span>}
            {!eduLine && module.role && <span className="module-role">{module.role}</span>}
          </span>
          <span className="module-period">{module.period}</span>
        </div>
      )}
      {showHead && !stub && editable && !(eduLine || module.organization || module.period || module.role) && (
        <div className="module-meta meta-placeholder">
          <span className="meta-main"><strong>组织 / 项目名称</strong></span>
          <span className="module-period">起止时间</span>
        </div>
      )}
      <div className="module-description">
        {editable && !module.description.trim()
          ? <p className="module-empty-hint">点击卡片填写行动要点与可量化结果。</p>
          : visible.map((line, index) => <p key={`${module.id}-${lines ? lines[0] : 0}-${index}`}>{line || ' '}</p>)}
      </div>
    </section>
  )
}

export function ProfileHeader({ resume, template, editable, onEditProfile, onEditPhoto, fallbackPhoto }: { resume: Resume; template: ResumeTemplate; editable?: boolean; onEditProfile?: () => void; onEditPhoto?: () => void; fallbackPhoto?: string }) {
  const profile = resume.profile
  const photo = template.photo ?? 'circle-right'
  const isBanner = template.layout === 'banner' || template.layout === 'banner-split'
  const monogram = <Monogram resume={resume} template={template} editable={editable} onEditPhoto={onEditPhoto} fallbackPhoto={fallbackPhoto} />
  return (
    <header className="resume-profile" data-flow="header" onClick={editable ? onEditProfile : undefined}>
      {(photo === 'circle-left' || photo === 'rect-left') && monogram}
      <div className="resume-profile-main">
        <h2 className="resume-name">
          <span className="name-cn">{profile.name || '你的姓名'}</span>
          {profile.nameEn && <span className="name-sep">/</span>}
          {profile.nameEn && <span className="name-en">{profile.nameEn}</span>}
        </h2>
        <ContactRows profile={profile} />
        {isBanner && profile.summary && <p className="resume-summary banner-summary">{profile.summary}</p>}
      </div>
      {(photo === 'circle-right' || photo === 'rect-right') && monogram}
    </header>
  )
}

export function NameOnlyHeader({ profile, editable, onEditProfile }: { profile: Profile; editable?: boolean; onEditProfile?: () => void }) {
  return (
    <header className="name-only-header" data-flow="header" onClick={editable ? onEditProfile : undefined}>
      <h2 className="resume-name">
        <span className="name-cn">{profile.name || '你的姓名'}</span>
        {profile.nameEn && <span className="name-sep">/</span>}
        {profile.nameEn && <span className="name-en">{profile.nameEn}</span>}
      </h2>
      {profile.title && <p className="resume-title-line">{profile.title}</p>}
      {editable && <span className="header-edit-hint">点击编辑门头</span>}
      {profile.summary && (
        <div className="resume-summary-block">
          <h3>自我介绍<span className="mod-en">/Profile</span></h3>
          <p className="resume-summary">{profile.summary}</p>
        </div>
      )}
    </header>
  )
}

export function SidebarIdentity({ resume, template, editable, onEditProfile, onEditPhoto, fallbackPhoto }: { resume: Resume; template: ResumeTemplate; editable?: boolean; onEditProfile?: () => void; onEditPhoto?: () => void; fallbackPhoto?: string }) {
  return (
    <div className="sidebar-identity" data-flow="identity" onClick={editable ? onEditProfile : undefined}>
      <Monogram resume={resume} template={template} editable={editable} onEditPhoto={onEditPhoto} fallbackPhoto={fallbackPhoto} />
      <div className="sidebar-about">
        <h3>关于我<span className="mod-en">/About Me</span></h3>
        <ContactRows profile={resume.profile} />
      </div>
      {editable && <span className="header-edit-hint">点击编辑门头</span>}
    </div>
  )
}

export function ResumePaper({
  resume,
  template,
  mini = false,
  print = false,
  editable = false,
  fallbackPhoto,
  draggingId,
  onEditModule,
  onEditProfile,
  onEditPhoto,
  onAiModule,
  onDragStart,
}: ResumePaperProps) {
  const style = paperStyleVars(template)
  const handlers: PaperHandlers = { editable, draggingId, onEditModule, onAiModule, onDragStart }
  const modules = mini ? resume.modules.slice(0, 4) : resume.modules
  const twoColumns = template.columns === 2
  const { main, side } = splitModules(modules, twoColumns)
  const isBanner = template.layout === 'banner' || template.layout === 'banner-split'
  const className = `resume-paper layout-${template.layout} tone-${template.bannerTone ?? 'plain'} density-${effectiveDensity(resume, template)} ${templateDetailClass(template)} ${mini ? 'is-mini' : ''} ${editable ? 'is-editable' : ''}`

  if (twoColumns) {
    const sideSide = sidebarSideOf(template)
    return (
      <article id={print ? 'print-resume' : undefined} className={className} style={style}>
        <div className={`resume-body has-sidebar side-${sideSide}`}>
          <div className="resume-main-col">
            <NameOnlyHeader profile={resume.profile} editable={editable} onEditProfile={onEditProfile} />
            {main.map(module => <ModuleSection key={module.id} module={module} {...handlers} />)}
          </div>
          <aside className="resume-sidebar">
            <SidebarIdentity resume={resume} template={template} editable={editable} onEditProfile={onEditProfile} onEditPhoto={onEditPhoto} fallbackPhoto={fallbackPhoto} />
            {side.map(module => <ModuleSection key={module.id} module={module} {...handlers} />)}
          </aside>
        </div>
        <footer className="resume-paper-footer">由职构 ResumeCraft 制作</footer>
      </article>
    )
  }

  return (
    <article id={print ? 'print-resume' : undefined} className={className} style={style}>
      <ProfileHeader resume={resume} template={template} editable={editable} onEditProfile={onEditProfile} onEditPhoto={onEditPhoto} fallbackPhoto={fallbackPhoto} />
      {!isBanner && resume.profile.summary && <p className="resume-summary">{resume.profile.summary}</p>}
      <div className="resume-body">
        <div className="resume-modules">{modules.map(module => <ModuleSection key={module.id} module={module} {...handlers} />)}</div>
      </div>
      <footer className="resume-paper-footer">由职构 ResumeCraft 制作</footer>
    </article>
  )
}