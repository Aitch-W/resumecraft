import { useMemo } from 'react'
import { Button, Result } from 'antd-mobile'
import { useNavigate, useParams } from 'react-router-dom'
import { ResumePaper } from '../components/ResumePaper'
import { decodeResume } from '../share'

export function SharePage() {
  const navigate = useNavigate()
  const { data = '' } = useParams()
  const shared = useMemo(() => {
    try {
      const value = decodeResume(data)
      if (!value.resume?.profile || !Array.isArray(value.resume.modules) || !value.template?.accent) return null
      return value
    } catch {
      return null
    }
  }, [data])

  if (!shared) return <div className="missing-page"><Result status="error" title="链接无法打开" description="地址可能不完整，请向分享者重新获取完整链接。" /><Button color="primary" onClick={() => navigate('/')}>返回职构</Button></div>

  return (
    <div className="share-page">
      <header className="share-header"><div className="brand-lockup"><span className="brand-mark">职</span><strong>职构</strong></div><span>在线简历 · 只读</span></header>
      <main><div className="share-intro"><p className="eyebrow">SHARED RESUME</p><h1>{shared.resume.profile.name}的简历</h1><p>{shared.resume.name}</p></div><ResumePaper resume={shared.resume} template={shared.template} /><p className="share-disclaimer">此页面为原型演示，简历内容编码在当前链接中。</p></main>
      <footer className="share-footer"><span>也想制作自己的简历？</span><Button color="primary" size="small" onClick={() => navigate('/')}>免费开始</Button></footer>
    </div>
  )
}
