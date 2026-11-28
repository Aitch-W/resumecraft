import { useLayoutEffect, useRef, useState } from 'react'
import { ModuleSection, NameOnlyHeader, ProfileHeader, SidebarIdentity, effectiveDensity, paperStyleVars, sidebarSideOf, splitModules, templateDetailClass, type PaperHandlers } from './ResumePaper'
import type { Resume, ResumeTemplate } from '../types'

interface PaginatedResumeProps extends PaperHandlers {
  resume: Resume
  template: ResumeTemplate
  print?: boolean
  fallbackPhoto?: string
  still?: boolean
}

type FlowItem =
  | { kind: 'header' }
  | { kind: 'summary' }
  | { kind: 'identity' }
  | { kind: 'module'; id: string; from?: number; to?: number; showHead: boolean; stub?: boolean; continued?: boolean; resumed?: boolean }

interface Measured {
  kind: 'header' | 'summary' | 'identity' | 'module'
  id?: string
  outerH: number
  headH: number
  stubH: number
  lineHs: number[]
}

function outerHeight(el: HTMLElement) {
  const cs = getComputedStyle(el)
  return el.offsetHeight + parseFloat(cs.marginTop) + parseFloat(cs.marginBottom)
}

const inPrint = () => typeof window.matchMedia === 'function' && window.matchMedia('print').matches

// stub 与整卡的 chrome（padding+margin）差值按实际计算样式得出，
// 编辑卡片 / 预览净化 / 导出 / 紧凑密度四种 chrome 都适用；--stub-chrome 由 CSS 按上下文声明
function measureColumn(col: Element | null): Measured[] {
  if (!col) return []
  return Array.from(col.querySelectorAll<HTMLElement>(':scope > [data-flow]')).map(el => {
    const kind = el.dataset.flow as Measured['kind']
    const outerH = outerHeight(el)
    if (kind !== 'module') return { kind, outerH, headH: outerH, stubH: outerH, lineHs: [] }
    const lineHs = Array.from(el.querySelectorAll<HTMLElement>('.module-description p')).map(outerHeight)
    const headH = Math.max(0, outerH - lineHs.reduce((sum, h) => sum + h, 0))
    const meta = el.querySelector<HTMLElement>('.module-meta')
    const cs = getComputedStyle(el)
    const chrome = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + parseFloat(cs.marginTop) + parseFloat(cs.marginBottom)
    const stubChrome = parseFloat(cs.getPropertyValue('--stub-chrome')) || 28
    const stubH = Math.max(0, headH - (meta ? outerHeight(meta) : 0) - (chrome - stubChrome))
    return { kind, id: el.dataset.flowId, outerH, headH, stubH, lineHs }
  })
}

function packColumn(measured: Measured[], capacity: number): FlowItem[][] {
  const chunks: FlowItem[][] = []
  let cur: FlowItem[] = []
  let used = 0
  const place = (item: FlowItem, h: number) => {
    if (cur.length && used + h > capacity) { chunks.push(cur); cur = []; used = 0 }
    cur.push(item)
    used += h
  }
  for (const m of measured) {
    if (m.kind !== 'module') { place({ kind: m.kind }, m.outerH); continue }
    const n = m.lineHs.length
    if (cur.length && n >= 2) {
      const avail0 = capacity - used
      if (m.headH + m.lineHs[0] > avail0) {
        if (m.headH <= avail0) {
          place({ kind: 'module', id: m.id!, from: 0, to: 0, showHead: true, continued: true }, m.headH)
          chunks.push(cur); cur = []; used = 0
        } else if (m.stubH <= avail0) {
          place({ kind: 'module', id: m.id!, from: 0, to: 0, showHead: true, stub: true, continued: true }, m.stubH)
          chunks.push(cur); cur = []; used = 0
        }
      }
    }
    let from = 0
    while (from < n) {
      const avail = capacity - used
      let h = m.headH
      let to = from
      while (to < n && h + m.lineHs[to] <= avail) { h += m.lineHs[to]; to++ }
      if (to === from) {
        if (used > 0) { chunks.push(cur); cur = []; used = 0; continue }
        h += m.lineHs[to]
        to++
      }
      // keep at least two lines on the continuation page when the split would orphan one
      if (to < n && n - to === 1 && to - from >= 2) { to--; h -= m.lineHs[to] }
      const whole = from === 0 && to === n
      place({ kind: 'module', id: m.id!, from: whole ? undefined : from, to: whole ? undefined : to, showHead: true, continued: to < n, resumed: from > 0 }, h)
      from = to
    }
  }
  if (cur.length) chunks.push(cur)
  return chunks.length ? chunks : [[]]
}

export function PaginatedResume({ resume, template, print = false, fallbackPhoto, still = false, editable, draggingId, onEditModule, onEditProfile, onEditPhoto, onAiModule, onDragStart }: PaginatedResumeProps) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const measureRef = useRef<HTMLDivElement>(null)
  const flipRects = useRef<Map<string, { left: number; top: number }>>(new Map())
  const [width, setWidth] = useState(0)
  const [pages, setPages] = useState<{ main: FlowItem[]; side: FlowItem[] }[] | null>(null)
  const [needsMeasure, setNeedsMeasure] = useState(true)

  const twoColumns = template.columns === 2
  const isBanner = template.layout === 'banner' || template.layout === 'banner-split'
  const hasSummaryFlow = !twoColumns && !isBanner && Boolean(resume.profile.summary)
  const sideSide = sidebarSideOf(template)
  const { main, side } = splitModules(resume.modules, twoColumns)
  const handlers: PaperHandlers = { editable, draggingId, onEditModule, onAiModule, onDragStart }
  const style = paperStyleVars(template)
  const paperClass = `resume-paper resume-page layout-${template.layout} tone-${template.bannerTone ?? 'plain'} density-${effectiveDensity(resume, template)} ${templateDetailClass(template)} ${editable ? 'is-editable' : ''}`

  useLayoutEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const ro = new ResizeObserver(entries => {
      if (inPrint()) return
      const w = Math.round(entries[0].contentRect.width)
      setWidth(prev => (prev === w ? prev : w))
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useLayoutEffect(() => { if (!inPrint()) setNeedsMeasure(true) }, [resume, template, width])

  useLayoutEffect(() => {
    let cancelled = false
    document.fonts?.ready.then(() => { if (!cancelled && !inPrint()) setNeedsMeasure(true) })
    return () => { cancelled = true }
  }, [])

  useLayoutEffect(() => {
    if (!needsMeasure || inPrint()) return
    const root = measureRef.current
    if (!root || width === 0) return
    const cs = getComputedStyle(root)
    const capacity = root.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)
    if (capacity <= 0) return
    const mainCol = root.querySelector('.resume-main-col') ?? root
    const sideCol = root.querySelector('.resume-sidebar')
    const mainChunks = packColumn(measureColumn(mainCol), capacity)
    const sideChunks = twoColumns ? packColumn(measureColumn(sideCol), capacity) : [[]]
    const count = Math.max(mainChunks.length, sideChunks.length)
    const next = Array.from({ length: count }, (_, i) => ({ main: mainChunks[i] ?? [], side: sideChunks[i] ?? [] }))
    setPages(next)
    setNeedsMeasure(false)
  }, [needsMeasure, resume, template, width, twoColumns])

  useLayoutEffect(() => {
    const root = wrapRef.current
    if (!root || inPrint() || still) return
    const reduce = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const next = new Map<string, { left: number; top: number }>()
    for (const el of Array.from(root.querySelectorAll<HTMLElement>('.resume-page:not(.is-measuring) [data-flow-id]'))) {
      const key = `${el.dataset.flowId}:${el.dataset.flowPart ?? '0'}`
      const rect = el.getBoundingClientRect()
      next.set(key, { left: rect.left, top: rect.top })
      const prev = flipRects.current.get(key)
      if (!prev || reduce) continue
      const dx = prev.left - rect.left
      const dy = prev.top - rect.top
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
        el.animate(
          [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }],
          { duration: 240, easing: 'cubic-bezier(.22,.8,.28,1)' },
        )
      }
    }
    flipRects.current = next
  })

  const renderItem = (item: FlowItem) => {
    if (item.kind === 'header') {
      return twoColumns
        ? <NameOnlyHeader key="header" profile={resume.profile} editable={editable} onEditProfile={onEditProfile} />
        : <ProfileHeader key="header" resume={resume} template={template} editable={editable} onEditProfile={onEditProfile} onEditPhoto={onEditPhoto} fallbackPhoto={fallbackPhoto} />
    }
    if (item.kind === 'summary') {
      return <p key="summary" className="resume-summary" data-flow="summary">{resume.profile.summary}</p>
    }
    if (item.kind === 'identity') {
      return <SidebarIdentity key="identity" resume={resume} template={template} editable={editable} onEditProfile={onEditProfile} onEditPhoto={onEditPhoto} fallbackPhoto={fallbackPhoto} />
    }
    const module = resume.modules.find(m => m.id === item.id)
    if (!module) return null
    return <ModuleSection key={`${item.id}-${item.from ?? 0}-${item.to ?? 'all'}`} module={module} lines={item.from != null ? [item.from, item.to!] : undefined} showHead={item.showHead} stub={item.stub} continued={item.continued} resumed={item.resumed} {...handlers} />
  }

  const columns = (mainItems: FlowItem[], sideItems: FlowItem[], withSide: boolean) => (
    twoColumns && withSide ? (
      <div className={`resume-columns side-${sideSide}`}>
        <div className="resume-main-col">{mainItems.map(renderItem)}</div>
        <aside className="resume-sidebar">{sideItems.map(renderItem)}</aside>
      </div>
    ) : (
      <div className="resume-main-col">{mainItems.map(renderItem)}</div>
    )
  )

  return (
    <div className="resume-pages" ref={wrapRef}>
      {pages?.map((page, i) => {
        const withSide = twoColumns && page.side.length > 0
        return (
          <article key={i} id={print && i === 0 ? 'print-resume' : undefined} className={paperClass} style={style}>
            <div className="resume-page-content">
              {columns(page.main, page.side, withSide)}
            </div>
            <div className="resume-page-foot">
              <span>由职构 ResumeCraft 制作</span>
              <span>第 {i + 1} / {pages.length} 页 · A4</span>
            </div>
          </article>
        )
      })}
      {needsMeasure && (
        <article className={`${paperClass} is-measuring`} style={style} aria-hidden="true">
          <div className="resume-page-content" ref={measureRef}>
            {columns(
              [{ kind: 'header' }, ...(hasSummaryFlow ? [{ kind: 'summary' as const }] : []), ...main.map(m => ({ kind: 'module' as const, id: m.id, showHead: true }))],
              twoColumns ? [{ kind: 'identity' as const }, ...side.map(m => ({ kind: 'module' as const, id: m.id, showHead: true }))] : [],
              twoColumns,
            )}
          </div>
        </article>
      )}
    </div>
  )
}