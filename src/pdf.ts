import { createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { domToCanvas } from 'modern-screenshot'
import { jsPDF } from 'jspdf'
import { PaginatedResume } from './components/PaginatedResume'
import type { Resume, ResumeTemplate } from './types'

// 导出与编辑页预览共用同一设计宽度与同一套 px 排版，仅栅格化倍率不同：
// 454 = 默认 480 框宽减去画布左右 padding，保证「预览即导出效果」，
// 避免另设 pt 字号导致页边距 / 照片 / 门头比例与预览不一致。
const DESIGN_WIDTH = 454
const A4_WIDTH = 794

function waitForPages(host: HTMLElement, timeout = 8000): Promise<HTMLElement[]> {
  return new Promise((resolve, reject) => {
    const start = performance.now()
    let lastSig = ''
    let stable = 0
    const tick = () => {
      const measuring = host.querySelector('.resume-page.is-measuring')
      const pages = Array.from(host.querySelectorAll<HTMLElement>('.resume-page:not(.is-measuring)'))
      // 分页测量可能连续多轮（字体/密度切换后的重排），单帧无测量页不代表已定稿；
      // 要求页高度与模块数连续三帧不变，避免栅格化抓到中间态导致文字叠行
      const sig = pages.map(p => `${p.offsetHeight}:${p.querySelectorAll('[data-flow-id]').length}`).join('|')
      if (!measuring && pages.length > 0 && sig === lastSig) stable++
      else stable = 0
      lastSig = sig
      if (!measuring && pages.length > 0 && stable >= 3) { resolve(pages); return }
      if (performance.now() - start > timeout) { reject(new Error('排版超时')); return }
      requestAnimationFrame(tick)
    }
    tick()
  })
}

// foreignObject 栅格化：由浏览器原生排版渲染，grid / flex / color-mix / 子集化字体
// 与屏幕显示完全一致，避免 canvas 重绘引擎丢失现代 CSS 导致导出排版错乱。
export async function exportResumePdf(resume: Resume, template: ResumeTemplate, fallbackPhoto?: string): Promise<void> {
  const host = document.createElement('div')
  host.className = 'pdf-export-host'
  host.style.cssText = `position:fixed;left:-10000px;top:0;width:${DESIGN_WIDTH}px;background:#ffffff;`
  document.body.appendChild(host)
  const root = createRoot(host)
  try {
    root.render(createElement(PaginatedResume, { resume, template, editable: false, fallbackPhoto, still: true }))
    if (document.fonts?.ready) await document.fonts.ready
    const pages = await waitForPages(host)
    const pdf = new jsPDF({ unit: 'pt', format: 'a4', orientation: 'portrait', compress: true })
    const pw = pdf.internal.pageSize.getWidth()
    const ph = pdf.internal.pageSize.getHeight()
    for (let i = 0; i < pages.length; i++) {
      const canvas = await domToCanvas(pages[i], { scale: (A4_WIDTH / DESIGN_WIDTH) * 2, backgroundColor: '#ffffff' })
      if (i > 0) pdf.addPage()
      pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, pw, ph)
    }
    pdf.save(`${resume.name || '简历'}.pdf`)
  } finally {
    root.unmount()
    host.remove()
  }
}