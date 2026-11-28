/* FLOW: Create & Manage Resume | SCREEN 1 of 4: Projects Gallery | PLATFORM: H5
   ENTRY: App launch or Make tab | EXIT: New Resume → Template Selection; double tap card → Editor */
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ActionSheet, Button, Dialog, Empty, Input, Toast } from 'antd-mobile'
import { AddOutline, CheckCircleOutline, MoreOutline, PictureOutline } from 'antd-mobile-icons'
import { AvatarPhotoSheet } from '../components/AvatarPhotoSheet'
import { TemplateThumb } from '../components/TemplateThumb'
import { ResumeCardSkeleton } from '../components/Skeleton'
import { useProgressive } from '../hooks/useProgressive'
import { useResumeStore } from '../store/ResumeStore'
import { emptyProfile } from '../types'

export function HomePage() {
  const navigate = useNavigate()
  const { resumes, profile, templates, updateResume, duplicateResume, deleteResume, saveProfile } = useResumeStore()
  const [photoOpen, setPhotoOpen] = useState(false)
  const readyCount = useProgressive(resumes.length)
  const templateFor = (id: string) => templates.find(item => item.id === id) ?? templates[0]

  const showResumeActions = (id: string) => {
    const resume = resumes.find(item => item.id === id)
    if (!resume) return
    ActionSheet.show({
      actions: [
        { text: '继续编辑', key: 'edit' },
        { text: '重命名', key: 'rename' },
        { text: '创建副本', key: 'duplicate' },
        { text: '删除简历', key: 'delete', danger: true },
      ],
      cancelText: '取消',
      onAction: action => {
        if (action.key === 'edit') navigate(`/editor/${id}`)
        if (action.key === 'duplicate') {
          duplicateResume(id)
          Toast.show('已创建简历副本')
        }
        if (action.key === 'rename') {
          let name = resume.name
          Dialog.confirm({
            title: '重命名简历',
            content: <Input defaultValue={name} onChange={value => { name = value }} />,
            confirmText: '保存',
            onConfirm: () => {
              if (!name.trim()) return
              updateResume({ ...resume, name: name.trim() })
            },
          })
        }
        if (action.key === 'delete') {
          Dialog.confirm({
            title: '删除这份简历？',
            content: '删除后无法恢复，可以先在个人页备份数据。',
            confirmText: '删除',
            onConfirm: () => {
              deleteResume(id)
              Toast.show('简历已删除')
            },
          })
        }
      },
    })
  }

  return (
    <div className="page home-page">
      <header className="home-header">
        <div className="brand-lockup"><span className="brand-mark">职</span><strong>职构</strong><span className="brand-en">RESUMECRAFT</span></div>
        <div className="home-header-right">
          <span className="local-badge"><CheckCircleOutline /> 本地已保存</span>
          <button type="button" className="home-avatar" aria-label="更换个人头像" onClick={() => setPhotoOpen(true)}>
            {profile?.photo ? <img src={profile.photo} alt="" /> : (profile?.name || '职').slice(0, 1)}
            <span className="avatar-cam" aria-hidden="true"><PictureOutline /></span>
          </button>
        </div>
      </header>
      <section className="home-intro">
        <p className="eyebrow">HELLO, {profile?.name || 'CREATOR'}</p>
        <h1>把经历，<br /><em>写成机会。</em></h1>
        <p>随时随地，完成下一份好简历。</p>
      </section>
      <button className="create-hero glass glass-dark" type="button" onClick={() => navigate('/create')}>
        <span className="create-plus"><AddOutline /></span>
        <span className="create-copy"><strong>新建简历</strong><small>从模板开始，约 3 分钟</small></span>
        <span className="create-arrow">↗</span>
        <span className="create-decoration" aria-hidden="true"><i /><i /><i /></span>
      </button>
      <section className="history-section">
        <div className="section-heading">
          <div><h2>我的简历</h2><span className="count-badge">{resumes.length}</span></div>
          <span>双击卡片继续编辑</span>
        </div>
        {resumes.length === 0 ? (
          <div className="empty-state"><Empty description="还没有简历，从第一份开始吧" /><Button color="primary" onClick={() => navigate('/create')}>新建简历</Button></div>
        ) : (
          <div className="resume-masonry" data-ready={readyCount >= resumes.length}>
            {resumes.map((resume, index) => index < readyCount ? (
              <article className="resume-card" key={resume.id}>
                <div
                  className="resume-card-preview glass glass-light"
                  role="button"
                  tabIndex={0}
                  aria-label={`双击编辑${resume.name}`}
                  onDoubleClick={() => navigate(`/editor/${resume.id}`)}
                  onClick={event => { if (event.detail === 2) navigate(`/editor/${resume.id}`) }}
                  onKeyDown={event => { if (event.key === 'Enter') navigate(`/editor/${resume.id}`) }}
                >
                  <TemplateThumb resume={resume} template={templateFor(resume.templateId)} fallbackPhoto={profile?.photo} />
                  <span className="edit-hint">双击编辑</span>
                </div>
                <footer className="resume-card-footer">
                  <div><strong>{resume.name}</strong><span>{new Intl.DateTimeFormat('zh-CN', { month: 'numeric', day: 'numeric' }).format(new Date(resume.updatedAt))} 更新{resume.sample ? ' · 示例' : ''}</span></div>
                  <button type="button" aria-label={`${resume.name}更多操作`} onClick={() => showResumeActions(resume.id)}><MoreOutline /></button>
                </footer>
                <span className={`resume-index tone-${index % 3}`}>0{index + 1}</span>
              </article>
            ) : <ResumeCardSkeleton key={resume.id} />)}
          </div>
        )}
      </section>
      <AvatarPhotoSheet open={photoOpen} onClose={() => setPhotoOpen(false)} photo={profile?.photo} name={profile?.name || ''} onSave={next => saveProfile({ ...(profile ?? emptyProfile), photo: next })} />
    </div>
  )
}
