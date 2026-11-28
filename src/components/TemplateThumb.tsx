import { useLayoutEffect, useRef, useState } from 'react'
import { PaginatedResume } from './PaginatedResume'
import type { Resume, ResumeTemplate } from '../types'

// 与导出一致的设计宽度：按此宽度排版后整体缩放，缩略图即整页 A4 预览
const DESIGN_WIDTH = 454

export function TemplateThumb({ resume, template, fallbackPhoto }: { resume: Resume; template: ResumeTemplate; fallbackPhoto?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(entries => {
      const next = entries[0].contentRect.width / DESIGN_WIDTH
      setScale(prev => (prev === next ? prev : next))
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  return (
    <div className="template-thumb" ref={ref} aria-hidden="true">
      {scale > 0 ? (
        <div className="template-thumb-page" style={{ width: DESIGN_WIDTH, transform: `scale(${scale})` }}>
          <PaginatedResume resume={resume} template={template} fallbackPhoto={fallbackPhoto} still />
        </div>
      ) : (
        <div className="skeleton thumb-loading" />
      )}
    </div>
  )
}