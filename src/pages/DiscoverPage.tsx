import { useMemo, useState } from 'react'
import { Button, Empty, SearchBar, Toast } from 'antd-mobile'
import { AddOutline, CheckOutline, LinkOutline } from 'antd-mobile-icons'
import { useNavigate } from 'react-router-dom'
import { previewResume, projects, templateFilters, templateMatchesFilter } from '../data'
import { TemplateThumb } from '../components/TemplateThumb'
import { TemplateCardSkeleton } from '../components/Skeleton'
import { useInView } from '../hooks/useInView'
import { useProgressive } from '../hooks/useProgressive'
import { useResumeStore } from '../store/ResumeStore'
import type { ResumeTemplate } from '../types'

function TemplateCardSlot({ template, active, available, onUse }: { template: ResumeTemplate; active: boolean; available: boolean; onUse: () => void }) {
  const [ref, inView] = useInView<HTMLDivElement>()
  return (
    <div ref={ref}>
      {active && inView ? (
        <article className="template-card">
          <div className={`template-preview glass glass-light template-preview-${template.layout}`}>
            <TemplateThumb template={template} resume={previewResume(template.id)} />
            {template.source && <span className="template-number">{String(template.source).padStart(2, '0')}</span>}
            {available && <span className="template-added"><CheckOutline />已可选</span>}
          </div>
          <div className="template-info"><div><strong>{template.name}</strong><span>{template.description}</span></div><button type="button" aria-label={available ? `使用${template.name}模板` : `添加${template.name}到可选模板`} onClick={onUse}>{available ? <CheckOutline /> : <AddOutline />}</button></div>
        </article>
      ) : <TemplateCardSkeleton />}
    </div>
  )
}

export function DiscoverPage() {
  const navigate = useNavigate()
  const { templates, pickerTemplates, addTemplateById } = useResumeStore()
  const [tab, setTab] = useState<'templates' | 'projects'>('templates')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<string>('all')
  const keyword = query.trim().toLowerCase()
  const availableIds = useMemo(() => new Set(pickerTemplates.map(item => item.id)), [pickerTemplates])
  const filteredTemplates = useMemo(() => templates.filter(item => templateMatchesFilter(item, filter) && `${item.name}${item.description}`.toLowerCase().includes(keyword)), [templates, keyword, filter])
  const filteredProjects = useMemo(() => projects.filter(item => `${item.name}${item.description}${item.skills.join('')}`.toLowerCase().includes(keyword)), [keyword])
  const readyCount = useProgressive(filteredTemplates.length)

  const applyTemplate = (templateId: string, name: string) => {
    if (availableIds.has(templateId)) {
      navigate('/create', { state: { templateId } })
      return
    }
    addTemplateById(templateId)
    Toast.show(`已添加「${name}」，新建简历或切换模板时可选`)
  }

  return (
    <div className="page discover-page">
      <header className="discover-header">
        <p className="eyebrow">EXPLORE & GROW</p>
        <h1>灵感与机会</h1>
        <p>好模板让表达更清晰，好项目让经历更扎实。</p>
      </header>
      <div className="discover-tabs" role="tablist" aria-label="发现内容类型">
        <button type="button" role="tab" aria-selected={tab === 'templates'} className={tab === 'templates' ? 'active' : ''} onClick={() => setTab('templates')}>简历模板 <span>{templates.length}</span></button>
        <button type="button" role="tab" aria-selected={tab === 'projects'} className={tab === 'projects' ? 'active' : ''} onClick={() => setTab('projects')}>开源项目 <span>{projects.length}</span></button>
      </div>
      <SearchBar value={query} onChange={setQuery} placeholder={tab === 'templates' ? '搜索模板风格或名称' : '搜索项目、技能或难度'} className="discover-search" />
      {tab === 'templates' ? (
        <section className="template-gallery">
          <div className="section-heading"><div><h2>选一个表达风格</h2></div><span>{filteredTemplates.length} 款</span></div>
          <p className="section-description">新建与编辑页默认提供 10 套常用模板；点卡片右下角加号，把喜欢的版式加入可选列表，再次点击即可直接使用。</p>
          <div className="filter-chips" role="group" aria-label="模板分类">
            {templateFilters.map(item => <button type="button" key={item.id} className={filter === item.id ? 'active' : ''} onClick={() => setFilter(item.id)}>{item.label}</button>)}
          </div>
          {filteredTemplates.length === 0 ? (
            <div className="empty-state"><Empty description="没有匹配的模板" /><Button onClick={() => { setQuery(''); setFilter('all') }}>清除筛选</Button></div>
          ) : (
            <div className="template-grid" data-ready={readyCount >= filteredTemplates.length}>
              {filteredTemplates.map((template, index) => (
                <TemplateCardSlot key={template.id} template={template} active={index < readyCount} available={availableIds.has(template.id)} onUse={() => applyTemplate(template.id, template.name)} />
              ))}
            </div>
          )}
          <div className="discover-note glass glass-dark"><strong>你的数据，只属于你</strong><span>模板编辑与导出均可离线完成，无需注册。</span></div>
        </section>
      ) : (
        <section className="project-gallery">
          <div className="section-heading"><div><h2>从第一次贡献开始</h2></div><span>{filteredProjects.length} 个</span></div>
          <p className="section-description">选择与你目标岗位相关的项目，从文档、测试或小 issue 开始。</p>
          {filteredProjects.length === 0 ? (
            <div className="empty-state"><Empty description="没有匹配的开源项目" /><Button onClick={() => setQuery('')}>清除搜索</Button></div>
          ) : filteredProjects.map((project, index) => (
            <a className="project-card" href={project.url} target="_blank" rel="noreferrer" key={project.id}>
              <div className="project-logo" style={{ backgroundColor: project.color }}>{project.name.slice(0, 1)}<span>0{index + 1}</span></div>
              <div className="project-copy"><div><strong>{project.name}</strong><LinkOutline /></div><p>{project.description}</p><div className="project-tags"><span>{project.level}</span>{project.skills.map(skill => <span key={skill}>{skill}</span>)}</div></div>
            </a>
          ))}
        </section>
      )}
    </div>
  )
}
