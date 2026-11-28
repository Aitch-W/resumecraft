export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`skeleton ${className}`.trim()} aria-hidden="true" />
}

export function ResumeCardSkeleton() {
  return (
    <article className="resume-card is-skeleton" aria-hidden="true">
      <div className="resume-card-preview glass glass-light"><Skeleton className="thumb-skeleton" /></div>
      <footer className="resume-card-footer">
        <div><Skeleton className="sk-line w60" /><Skeleton className="sk-line w40" /></div>
        <Skeleton className="sk-dot" />
      </footer>
    </article>
  )
}

export function TemplateCardSkeleton() {
  return (
    <article className="template-card is-skeleton" aria-hidden="true">
      <div className="template-preview glass glass-light"><Skeleton className="thumb-skeleton" /></div>
      <div className="template-info">
        <div><Skeleton className="sk-line w60" /><Skeleton className="sk-line w40" /></div>
        <Skeleton className="sk-dot" />
      </div>
    </article>
  )
}

export function PageSkeleton() {
  return (
    <div className="page page-skeleton" role="status" aria-label="页面加载中">
      <Skeleton className="sk-eyebrow" />
      <Skeleton className="sk-title" />
      <Skeleton className="sk-sub" />
      <Skeleton className="sk-hero" />
      <div className="sk-grid">{[0, 1, 2, 3, 4, 5].map(i => <Skeleton key={i} className="sk-card" />)}</div>
    </div>
  )
}