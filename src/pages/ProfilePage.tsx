import { useEffect, useState } from 'react'
import { Button, List, Popup, Switch, Toast } from 'antd-mobile'
import { CheckCircleOutline, FileOutline, KeyOutline, PictureOutline, SetOutline, UserOutline } from 'antd-mobile-icons'
import { AiSettings } from '../components/AiSettings'
import { AvatarPhotoSheet } from '../components/AvatarPhotoSheet'
import { ProfileForm } from '../components/ProfileForm'
import { emptyProfile } from '../types'
import { useResumeStore } from '../store/ResumeStore'

export function ProfilePage() {
  const { resumes, profile, templates, saveProfile } = useResumeStore()
  const [panel, setPanel] = useState<'profile' | 'privacy' | 'about' | 'ai' | null>(null)
  const [avatarOpen, setAvatarOpen] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(() => localStorage.getItem('resumecraft.reduced-motion') === 'true')
  const moduleCount = resumes.reduce((total, resume) => total + resume.modules.length, 0)

  useEffect(() => {
    document.body.classList.toggle('reduce-motion', reducedMotion)
    localStorage.setItem('resumecraft.reduced-motion', String(reducedMotion))
  }, [reducedMotion])

  const exportBackup = () => {
    const blob = new Blob([JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), profile, resumes, templates }, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `职构备份-${new Date().toISOString().slice(0, 10)}.json`
    anchor.click()
    URL.revokeObjectURL(url)
    Toast.show('本地备份已导出')
  }

  return (
    <div className="page profile-page">
      <header className="profile-hero glass glass-dark">
        <div className="profile-topline"><span className="brand-mark inverse">职</span><span>个人空间</span></div>
        <div className="profile-identity">
          <button type="button" className="profile-avatar" aria-label="更换个人头像" onClick={() => setAvatarOpen(true)}>
            {profile?.photo ? <img src={profile.photo} alt="" /> : (profile?.name || '职').slice(0, 1)}
            <span className="avatar-cam" aria-hidden="true"><PictureOutline /></span>
          </button>
          <div><h1>{profile?.name || '本地创作者'}</h1><p>{profile?.title || '填写资料，让下一份简历更快一步'}</p></div>
          <button type="button" aria-label="编辑个人资料" onClick={() => setPanel('profile')}><UserOutline /></button>
        </div>
        <div className="profile-stats"><div><strong>{resumes.length}</strong><span>我的简历</span></div><div><strong>{moduleCount}</strong><span>经历模块</span></div><div><strong>{templates.length}</strong><span>可用模板</span></div></div>
      </header>
      <section className="profile-content">
        <div className="local-data-card"><span className="local-data-icon"><CheckCircleOutline /></span><div><strong>数据已保存在此设备</strong><p>无需账号，编辑后自动保存</p></div><span className="status-dot">本地</span></div>
        <h2 className="profile-section-title">资料与数据</h2>
        <List className="settings-list">
          <List.Item prefix={<UserOutline />} title="个人基础资料" description={profile?.name ? `${profile.name} · ${profile.title}` : '首次新建时填写，后续可直接复用'} onClick={() => setPanel('profile')} arrow />
          <List.Item prefix={<FileOutline />} title="导出本地备份" description="保存全部简历、资料与模板为 JSON" onClick={exportBackup} arrow />
        </List>
        <h2 className="profile-section-title">AI 能力</h2>
        <List className="settings-list">
          <List.Item prefix={<KeyOutline />} title="AI 接口与用量" description="人机验证 · 每日限流 · 自带接口（仅当前会话）" onClick={() => setPanel('ai')} arrow />
        </List>
        <h2 className="profile-section-title">偏好与说明</h2>
        <List className="settings-list">
          <List.Item prefix={<SetOutline />} title="减少动态效果" extra={<Switch checked={reducedMotion} onChange={setReducedMotion} />} />
          <List.Item title="隐私与离线说明" onClick={() => setPanel('privacy')} arrow />
          <List.Item title="关于职构原型" description="Mobile Web · V1.0" onClick={() => setPanel('about')} arrow />
        </List>
        <p className="profile-footnote">职构 ResumeCraft<br />让每一份努力，都被清晰看见。</p>
      </section>

      <Popup visible={panel === 'profile'} onMaskClick={() => setPanel(null)} position="bottom" bodyClassName="sheet-body tall-sheet">
        <div className="sheet-handle" /><div className="sheet-title"><div><span>PROFILE</span><h2>{profile ? '编辑基础资料' : '完善基础资料'}</h2></div><Button fill="none" onClick={() => setPanel(null)}>关闭</Button></div>
        <ProfileForm key={profile?.name || 'empty'} initialValue={profile ?? emptyProfile} submitLabel="保存资料" onSubmit={value => { saveProfile(value); setPanel(null); Toast.show('基础资料已保存') }} onCancel={() => setPanel(null)} />
      </Popup>
      <Popup visible={panel === 'privacy'} onMaskClick={() => setPanel(null)} position="bottom" bodyClassName="sheet-body">
        <div className="sheet-handle" /><div className="sheet-title"><h2>隐私与离线</h2><Button fill="none" onClick={() => setPanel(null)}>关闭</Button></div>
        <div className="prose"><h3>默认本地存储</h3><p>简历与个人资料仅写入当前浏览器的 localStorage，不会上传到服务器。清除浏览器数据前，请先导出备份。</p><h3>离线继续创作</h3><p>已加载的编辑、模板切换与导出功能不依赖网络，生产版本通过 Service Worker 缓存应用资源。实时 AI 为在线能力，需联网并完成人机验证。</p><h3>实时 AI 与防滥用</h3><p>实时 AI 经服务端代理调用：平台密钥只保存在服务端，不下发浏览器；每次调用需单次人机验证，并受每网络 / 每设备每日次数限制。超限后自动切换为人工审核的固定演示结果，并持续标注「演示结果 · 非实时生成」；网络或模型错误会显示真实原因，不会冒充实时成功。自带接口的密钥仅保存在当前会话，不进入日志、备份或统计。</p><h3>演示分享链接</h3><p>分享链接会把当前简历编码在网址中。任何获得链接的人都能看到其中内容，请勿包含敏感信息。</p></div>
      </Popup>
      <Popup visible={panel === 'about'} onMaskClick={() => setPanel(null)} position="bottom" bodyClassName="sheet-body">
        <div className="sheet-handle" /><div className="about-panel"><span className="brand-mark">职</span><h2>职构 ResumeCraft</h2><p>移动端优先的简历创作工具</p><div className="about-version">交互原型 · V1.0 · 2026.11</div><Button block color="primary" onClick={() => setPanel(null)}>继续创作</Button></div>
      </Popup>
      <Popup visible={panel === 'ai'} onMaskClick={() => setPanel(null)} position="bottom" bodyClassName="sheet-body tall-sheet">
        <div className="sheet-handle" /><div className="sheet-title"><div><span>AI GATEWAY</span><h2>AI 接口与用量</h2></div><Button fill="none" onClick={() => setPanel(null)}>关闭</Button></div>
        <AiSettings />
      </Popup>
      <AvatarPhotoSheet open={avatarOpen} onClose={() => setAvatarOpen(false)} photo={profile?.photo} name={profile?.name || ''} onSave={next => saveProfile({ ...(profile ?? emptyProfile), photo: next })} />
    </div>
  )
}
