import { useRef, useState } from 'react'
import { Button, Popup, Toast } from 'antd-mobile'
import { PictureOutline } from 'antd-mobile-icons'
import { readPhotoFile } from '../photo'

export function AvatarPhotoSheet({ open, onClose, photo, name, onSave }: { open: boolean; onClose: () => void; photo?: string; name: string; onSave: (photo?: string) => void }) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)

  const handleFile = async (file: File | null) => {
    if (!file) return
    setBusy(true)
    try {
      const dataUrl = await readPhotoFile(file)
      onSave(dataUrl)
      Toast.show('头像已更新，所有简历自动复用')
    } catch {
      Toast.show('无法读取这张图片，请换一张 JPG / PNG 试试')
    } finally {
      setBusy(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <Popup visible={open} onMaskClick={onClose} position="bottom" bodyClassName="sheet-body">
      <div className="sheet-handle" /><div className="sheet-title"><div><span>AVATAR</span><h2>个人头像</h2></div><Button fill="none" onClick={onClose}>关闭</Button></div>
      <p className="sheet-note">照片仅保存在本机，会自动应用到所有简历模板的头像位，新建简历直接复用；单份简历可在编辑器里单独覆盖。</p>
      <div className="photo-sheet">
        <div className={`photo-preview ${photo ? 'has-photo' : ''}`}>
          {photo ? <img src={photo} alt="个人头像" /> : <span>{(name || '职').slice(0, 1)}</span>}
        </div>
        <div className="photo-meta">
          <strong>{photo ? '已设置头像' : '还没有头像'}</strong>
          <small>建议正面免冠照，自动压缩存储 · 导出 PDF 与在线分享都会带上</small>
        </div>
      </div>
      <div className="photo-actions">
        <Button block color="primary" size="large" loading={busy} onClick={() => fileRef.current?.click()}><PictureOutline />{photo ? '更换头像' : '上传头像'}</Button>
        {photo && <Button block fill="outline" color="danger" onClick={() => { onSave(undefined); Toast.show('头像已移除') }}>移除头像</Button>}
      </div>
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={event => handleFile(event.target.files?.[0] ?? null)} />
    </Popup>
  )
}