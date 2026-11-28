const iconProps = {
  width: 18,
  height: 18,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.7,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
}

const features = [
  {
    title: '本地离线',
    desc: '数据存在本机，无网也能编辑',
    icon: (
      <svg {...iconProps} aria-hidden="true">
        <path d="M12 3l7 3v5c0 4.4-3 8-7 10-4-2-7-5.6-7-10V6z" />
        <path d="M9.2 12.2l2 2 3.6-3.8" />
      </svg>
    ),
  },
  {
    title: '拖拽编辑',
    desc: '长按模块卡片即可重新排序',
    icon: (
      <svg {...iconProps} aria-hidden="true">
        <path d="M12 3v18M3 12h18" />
        <path d="M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3" />
      </svg>
    ),
  },
  {
    title: 'AI 润色 · JD 匹配',
    desc: '经历一键项目化，按岗位生成',
    icon: (
      <svg {...iconProps} aria-hidden="true">
        <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" />
        <path d="M18.5 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z" />
      </svg>
    ),
  },
  {
    title: '一键导出',
    desc: 'PDF 文档与在线简历链接',
    icon: (
      <svg {...iconProps} aria-hidden="true">
        <path d="M12 4v10" />
        <path d="M8.5 10.5L12 14l3.5-3.5" />
        <path d="M5 17v2h14v-2" />
      </svg>
    ),
  },
]

export function DesktopGutters() {
  return (
    <div className="desktop-gutters" aria-hidden="true">
      <div className="gutter-panel">
        <div className="gutter-card">
          <div className="brand-lockup gutter-logo">
            <span className="brand-mark">职</span>
            <strong>职构</strong>
            <span className="brand-en">RESUMECRAFT</span>
          </div>
          <h2 className="gutter-headline">把每段经历，<br />写成下一次机会。</h2>
          <p className="gutter-sub">移动端优先的简历工作台。当前是桌面预览，用手机打开即可全屏制作。</p>
          <ul className="gutter-features">
            {features.map(item => (
              <li key={item.title}>
                <span className="gf-ico">{item.icon}</span>
                <div>
                  <strong>{item.title}</strong>
                  <small>{item.desc}</small>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="gutter-panel">
        <div className="gutter-card gutter-mobile">
          <div className="phone-mock">
            <span className="phone-notch" />
            <div className="phone-screen">
              <div className="pm-head">
                <span className="pm-name" />
                <span className="pm-avatar" />
              </div>
              <span className="pm-line w70" />
              <span className="pm-line w50" />
              <span className="pm-block" />
              <span className="pm-line w90" />
              <span className="pm-line w80" />
              <span className="pm-line w60" />
              <span className="pm-block" />
              <span className="pm-line w90" />
              <span className="pm-line w70" />
              <span className="pm-tab"><i /><i /><i /></span>
            </div>
          </div>
          <span className="gutter-pill">移动端体验更佳</span>
          <h2 className="gutter-headline">用手机打开，<br />体验更佳。</h2>
          <p className="gutter-sub">在手机上访问同一地址，手势拖拽、拍照上传头像与导出 PDF 都更顺手。</p>
          <div className="gutter-note">
            <svg {...iconProps} width={14} height={14} aria-hidden="true">
              <rect x="6" y="2.5" width="12" height="19" rx="3" />
              <path d="M10.5 18.5h3" />
            </svg>
            本地存储 · 离线可用 · 无需注册
          </div>
        </div>
      </div>
    </div>
  )
}