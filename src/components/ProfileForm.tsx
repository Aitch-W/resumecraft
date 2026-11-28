import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Button, Form, Input, TextArea, Toast } from 'antd-mobile'
import { PictureOutline } from 'antd-mobile-icons'
import { readPhotoFile } from '../photo'
import { ARRIVAL_OPTIONS, DURATION_OPTIONS, FRESH_GRAD_OPTIONS, GENDER_OPTIONS, WORK_YEARS_OPTIONS, type Profile } from '../types'

interface ProfileFormProps {
  initialValue: Profile
  submitLabel: string
  onSubmit: (profile: Profile) => void
  onCancel?: () => void
}

const optionalLabel = (text: string) => (
  <>
    {text}
    <span className="opt-tag">选填</span>
  </>
)

export function ChipSelect({ value = '', onChange, options }: { value?: string; onChange?: (value: string) => void; options: readonly string[] }) {
  return (
    <div className="chip-select" role="group">
      {options.map(option => (
        <button type="button" key={option} className={value === option ? 'active' : ''} onClick={() => onChange?.(value === option ? '' : option)}>{option}</button>
      ))}
    </div>
  )
}

const BASE_CITIES = ['北京', '上海', '广州', '深圳', '杭州', '成都', '武汉', '南京'] as const

function PhotoPicker({ value, onChange }: { value?: string; onChange?: (value?: string) => void }) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)

  const handleFile = async (file: File | null) => {
    if (!file) return
    setBusy(true)
    try {
      onChange?.(await readPhotoFile(file))
    } catch {
      Toast.show('无法读取这张图片，请换一张 JPG / PNG 试试')
    } finally {
      setBusy(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <div className="photo-picker">
      <div className={`photo-preview ${value ? 'has-photo' : ''}`}>
        {value ? <img src={value} alt="简历照片预览" /> : <span>照</span>}
      </div>
      <div className="photo-meta">
        <strong>{value ? '已设置照片' : '还没有照片'}</strong>
        <small>按模板头像位自动适配形状与位置</small>
        <div className="photo-picker-actions">
          <Button size="small" color="primary" loading={busy} onClick={() => fileRef.current?.click()}><PictureOutline />{value ? '更换' : '上传'}</Button>
          {value && <Button size="small" fill="outline" color="danger" onClick={() => onChange?.(undefined)}>移除</Button>}
        </div>
      </div>
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={event => handleFile(event.target.files?.[0] ?? null)} />
    </div>
  )
}

export function BaseCityField({ value = '', onChange }: { value?: string; onChange?: (value: string) => void }) {
  return (
    <div className="base-city-field">
      <div className="chip-select" role="group" aria-label="选择 Base 城市">
        {BASE_CITIES.map(city => (
          <button type="button" key={city} className={value === city ? 'active' : ''} onClick={() => onChange?.(value === city ? '' : city)}>{city}</button>
        ))}
      </div>
      <Input value={value} onChange={next => onChange?.(next.slice(0, 12))} placeholder="或输入其他城市，只填一个，例如：珠海" clearable />
    </div>
  )
}

export function RemoteToggle({ value = false, onChange }: { value?: boolean; onChange?: (value: boolean) => void }) {
  return (
    <button type="button" className={`remote-toggle ${value ? 'active' : ''}`} aria-pressed={value} onClick={() => onChange?.(!value)}>
      <i />远程办公{value ? ' · 已添加' : ' · 可选'}
    </button>
  )
}

export function YearSlider({ value = '', onChange }: { value?: string; onChange?: (value: string) => void }) {
  const current = new Date().getFullYear()
  const min = current - 1
  const max = current + 6
  const year = Number(value) >= min && Number(value) <= max ? Number(value) : current + 1
  useEffect(() => { if (!value) onChange?.(String(current + 1)) }, [value, onChange, current])
  const fill = ((year - min) / (max - min)) * 100
  return (
    <div className="year-slider">
      <div className="year-slider-head"><strong>{year}届</strong><small>预计 {year} 年毕业</small></div>
      <input
        type="range"
        min={min}
        max={max}
        step={1}
        value={year}
        aria-label="选择毕业年份"
        style={{ '--fill': `${fill}%` } as CSSProperties}
        onChange={event => onChange?.(event.target.value)}
      />
      <div className="year-ticks" aria-hidden="true">
        {Array.from({ length: max - min + 1 }, (_, i) => min + i).map(y => <span key={y} className={y === year ? 'active' : ''}>{y}</span>)}
      </div>
    </div>
  )
}

export function ProfileForm({ initialValue, submitLabel, onSubmit, onCancel }: ProfileFormProps) {
  const [form] = Form.useForm()
  const freshGrad = Form.useWatch('freshGrad', form)
  return (
    <Form
      className="profile-form"
      form={form}
      initialValues={initialValue}
      onFinish={values => onSubmit({ ...initialValue, ...values })}
      onFinishFailed={() => Toast.show('请检查标红的必填信息')}
      footer={
        <div className="form-actions">
          {onCancel && <Button block size="large" onClick={onCancel}>取消</Button>}
          <Button block color="primary" size="large" type="submit">{submitLabel}</Button>
        </div>
      }
    >
      <Form.Item name="photo" label={optionalLabel('简历照片')} help="保存后自动复用到所有简历模板；单份简历可在编辑器单独覆盖">
        <PhotoPicker />
      </Form.Item>
      <Form.Item name="name" label="姓名" required rules={[{ required: true, whitespace: true, message: '请输入姓名' }]}>
        <Input placeholder="怎么称呼你" clearable />
      </Form.Item>
      <Form.Item name="nameEn" label={optionalLabel('英文姓名')}>
        <Input placeholder="例如：Xiaoman Lin" clearable />
      </Form.Item>
      <Form.Item name="title" label="求职意向" required rules={[{ required: true, whitespace: true, message: '请输入求职意向' }]}>
        <Input placeholder="例如：前端开发实习生" clearable />
      </Form.Item>
      <Form.Item name="phone" label="电话" required rules={[{ required: true, whitespace: true, message: '请输入电话' }]}>
        <Input placeholder="用于简历展示" clearable />
      </Form.Item>
      <Form.Item name="email" label="邮箱" required rules={[{ required: true, message: '请输入邮箱' }, { pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: '邮箱格式不正确' }]}>
        <Input placeholder="name@example.com" clearable />
      </Form.Item>
      <Form.Item name="gender" label={optionalLabel('性别')}>
        <ChipSelect options={GENDER_OPTIONS} />
      </Form.Item>
      <Form.Item name="age" label={optionalLabel('年龄')}>
        <Input placeholder="例如：19" clearable />
      </Form.Item>
      <Form.Item name="freshGrad" label={optionalLabel('是否应届生')} help="选择后显示在简历门头，再点一次可取消">
        <ChipSelect options={FRESH_GRAD_OPTIONS} />
      </Form.Item>
      {freshGrad === '是' && (
        <Form.Item name="gradYear" label="毕业年份（届）" help="拖动滑块选择你的毕业届">
          <YearSlider />
        </Form.Item>
      )}
      {freshGrad === '否' && (
        <Form.Item name="workYears" label={optionalLabel('工作年限')} help="选中后才显示在简历上，再点一次可取消">
          <ChipSelect options={WORK_YEARS_OPTIONS} />
        </Form.Item>
      )}
      <Form.Item name="salary" label={optionalLabel('期望薪资')}>
        <Input placeholder="例如：2-7K" clearable />
      </Form.Item>
      <Form.Item name="base" label={optionalLabel('期望 Base')} help="只选一个城市，点击已选城市可取消">
        <BaseCityField />
      </Form.Item>
      <Form.Item name="remote" label={optionalLabel('远程办公')} help="开启后在 Base 标签后追加「远程办公」">
        <RemoteToggle />
      </Form.Item>
      <Form.Item name="arrival" label={optionalLabel('到岗时间')} help="选中后才显示在简历上，再点一次可取消">
        <ChipSelect options={ARRIVAL_OPTIONS} />
      </Form.Item>
      <Form.Item name="duration" label={optionalLabel('实习时长')} help="选中后才显示在简历上，再点一次可取消">
        <ChipSelect options={DURATION_OPTIONS} />
      </Form.Item>
      <Form.Item name="daysPerWeek" label={optionalLabel('每周出勤')}>
        <Input placeholder="例如：一周 4 天" clearable />
      </Form.Item>
      <Form.Item name="website" label={optionalLabel('个人网站')}>
        <Input placeholder="例如：xiaoman.dev" clearable />
      </Form.Item>
      <Form.Item name="github" label={optionalLabel('GitHub')}>
        <Input placeholder="例如：github.com/username" clearable />
      </Form.Item>
      <Form.Item name="summary" label="个人简介" required rules={[{ required: true, whitespace: true, message: '请填写个人简介' }]}>
        <TextArea placeholder="用 2–3 句话介绍你的方向与优势" rows={3} maxLength={120} showCount />
      </Form.Item>
    </Form>
  )
}