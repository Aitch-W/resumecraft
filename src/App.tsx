import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { HashRouter, Navigate, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { SafeArea } from 'antd-mobile'
import { AddOutline, AppOutline, AppstoreOutline, CompassOutline, UserOutline } from 'antd-mobile-icons'
import { ResumeStoreProvider } from './store/ResumeStore'
import { PageSkeleton } from './components/Skeleton'

const HomePage = lazy(() => import('./pages/HomePage').then(m => ({ default: m.HomePage })))
const DiscoverPage = lazy(() => import('./pages/DiscoverPage').then(m => ({ default: m.DiscoverPage })))
const FeaturesPage = lazy(() => import('./pages/FeaturesPage').then(m => ({ default: m.FeaturesPage })))
const ProfilePage = lazy(() => import('./pages/ProfilePage').then(m => ({ default: m.ProfilePage })))
const CreatePage = lazy(() => import('./pages/CreatePage').then(m => ({ default: m.CreatePage })))
const EditorPage = lazy(() => import('./pages/EditorPage').then(m => ({ default: m.EditorPage })))
const InterviewPage = lazy(() => import('./pages/InterviewPage').then(m => ({ default: m.InterviewPage })))
const SharePage = lazy(() => import('./pages/SharePage').then(m => ({ default: m.SharePage })))
import { DesktopGutters } from './components/DesktopGutters'
import './App.css'

const tabs = [
  { key: '/', title: '制作', icon: <AppOutline /> },
  { key: '/discover', title: '发现', icon: <CompassOutline /> },
  { key: '/features', title: '功能', icon: <AppstoreOutline /> },
  { key: '/profile', title: '我的', icon: <UserOutline /> },
]

function NetworkStatus() {
  const [online, setOnline] = useState(navigator.onLine)
  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])
  if (online) return null
  return <div className="offline-notice" role="status">当前离线，编辑、保存和 PDF 导出仍可使用</div>
}

function AppShell() {
  const location = useLocation()
  const navigate = useNavigate()
  const activeIndex = Math.max(0, tabs.findIndex(item => item.key === location.pathname))
  const pillRef = useRef<HTMLDivElement>(null)
  const prevIndex = useRef(activeIndex)
  const slideDir = useRef<'from-right' | 'from-left'>('from-right')

  useLayoutEffect(() => {
    const pill = pillRef.current
    if (!pill) return
    const col = activeIndex >= 2 ? activeIndex + 1 : activeIndex
    if (pill.style.left && prevIndex.current !== activeIndex) {
      const forward = activeIndex > prevIndex.current
      slideDir.current = forward ? 'from-right' : 'from-left'
      const leftDur = forward ? '.3s' : '.48s'
      const rightDur = forward ? '.48s' : '.3s'
      pill.style.transition = `left ${leftDur} cubic-bezier(.22,1,.36,1), right ${rightDur} cubic-bezier(.3,1.2,.4,1)`
      pill.classList.remove('squish')
      void pill.offsetWidth
      pill.classList.add('squish')
    } else {
      pill.style.transition = 'none'
    }
    pill.style.left = `calc(${col * 20}% + 10px)`
    pill.style.right = `calc(${(4 - col) * 20}% + 10px)`
    prevIndex.current = activeIndex
  }, [activeIndex])

  return (
    <div className="app-shell">
      <main className="app-content">
        <div className={`page-slide ${slideDir.current}`} key={location.pathname}><Suspense fallback={<PageSkeleton />}><Outlet /></Suspense></div>
      </main>
      <nav className="bottom-nav" aria-label="主导航">
        <div className="tab-inner">
          <div className="tab-pill" ref={pillRef} aria-hidden="true" />
          {tabs.slice(0, 2).map(item => <TabItem key={item.key} item={item} active={location.pathname === item.key} path={location.pathname} onSelect={navigate} />)}
          <div className="tab-plus-wrap">
            <button type="button" className="tab-plus" aria-label="新建简历" onClick={() => navigate('/create')}><AddOutline /></button>
          </div>
          {tabs.slice(2).map(item => <TabItem key={item.key} item={item} active={location.pathname === item.key} path={location.pathname} onSelect={navigate} />)}
        </div>
        <SafeArea position="bottom" />
      </nav>
    </div>
  )
}

function TabItem({ item, active, path, onSelect }: { item: (typeof tabs)[number]; active: boolean; path: string; onSelect: (key: string) => void }) {
  return (
    <button type="button" className={`tab-item ${active ? 'active' : ''}`} aria-current={active ? 'page' : undefined} onClick={() => onSelect(item.key)}>
      <span className="tab-ico" key={active ? path : 'idle'}>{item.icon}</span>
      <span className="tab-title">{item.title}</span>
    </button>
  )
}

export default function App() {
  return (
    <HashRouter>
      <ResumeStoreProvider>
        <DesktopGutters />
        <div className="app-frame">
          <NetworkStatus />
          <Routes>
            <Route element={<AppShell />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/discover" element={<DiscoverPage />} />
              <Route path="/features" element={<FeaturesPage />} />
              <Route path="/profile" element={<ProfilePage />} />
            </Route>
            <Route path="/create" element={<CreatePage />} />
            <Route path="/editor/:id" element={<EditorPage />} />
            <Route path="/interview" element={<InterviewPage />} />
            <Route path="/share/:data" element={<SharePage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </ResumeStoreProvider>
    </HashRouter>
  )
}
