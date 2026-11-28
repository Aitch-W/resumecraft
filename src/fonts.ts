import regular from './assets/fonts/puhuiti-regular.woff2?inline'
import bold from './assets/fonts/puhuiti-bold.woff2?inline'

// 字体以 data URL 随 JS  bundle 下发：离线首访不依赖网络与 SW 缓存，
// 且导出栅格化（modern-screenshot）遇到 data URL 会跳过二次 fetch，
// 弱网 / 离线时 SVG foreignObject 不会丢字体导致排版错乱。
const css =
  `@font-face{font-family:"Alibaba PuHuiTi";src:url("${regular}") format("woff2");font-weight:400;font-style:normal;font-display:swap}` +
  `@font-face{font-family:"Alibaba PuHuiTi";src:url("${bold}") format("woff2");font-weight:700;font-style:normal;font-display:swap}`

export function installFonts() {
  const el = document.createElement('style')
  el.dataset.fonts = 'puhuiti-inline'
  el.textContent = css
  document.head.appendChild(el)
}