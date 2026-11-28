export type ModuleType = 'education' | 'internship' | 'project' | 'skills' | 'custom'

export interface Profile {
  photo?: string
  name: string
  nameEn: string
  title: string
  phone: string
  email: string
  gender: string
  age: string
  salary: string
  freshGrad: string
  gradYear: string
  workYears: string
  base: string
  remote: boolean
  arrival: string
  duration: string
  daysPerWeek: string
  website: string
  github: string
  summary: string
}

export interface ResumeModule {
  id: string
  type: ModuleType
  title: string
  organization: string
  role?: string
  period: string
  description: string
  school?: string
  degree?: string
  major?: string
}

export interface Resume {
  id: string
  name: string
  updatedAt: string
  templateId: string
  profile: Profile
  modules: ResumeModule[]
  photo?: string
  sample?: boolean
  density?: 'normal' | 'compact'
}

export type TemplateLayout = 'classic' | 'classic-left' | 'centered' | 'banner' | 'banner-split' | 'sidebar'
export type TemplatePhoto = 'none' | 'circle-right' | 'circle-left' | 'rect-right' | 'rect-left'
export type BannerTone = 'plain' | 'dark' | 'gray' | 'blue'

export interface ResumeTemplate {
  id: string
  name: string
  description: string
  accent: string
  layout: TemplateLayout
  imported?: boolean
  source?: number
  photo?: TemplatePhoto
  columns?: 1 | 2
  sidebarSide?: 'left' | 'right'
  bannerTone?: BannerTone
  density?: 'normal' | 'compact'
  sectionBand?: boolean
  contactBand?: boolean
  bannerStrip?: boolean
  headingSize?: 'lg' | 'sm'
  sectionEn?: 'inline' | 'right' | 'none'
  nameSize?: 'xl' | 'lg' | 'md' | 'sm'
}

export interface OpenSourceProject {
  id: string
  name: string
  description: string
  level: string
  skills: string[]
  url: string
  color: string
}

export const emptyProfile: Profile = {
  name: '',
  nameEn: '',
  title: '',
  phone: '',
  email: '',
  gender: '',
  age: '',
  salary: '',
  freshGrad: '',
  gradYear: '',
  workYears: '',
  base: '',
  remote: false,
  arrival: '',
  duration: '',
  daysPerWeek: '',
  website: '',
  github: '',
  summary: '',
}

export const GENDER_OPTIONS = ['男', '女'] as const
export const ARRIVAL_OPTIONS = ['可立即到岗', '到岗时间面议'] as const
export const DURATION_OPTIONS = ['3个月以下', '寒假实习', '暑假实习', '3个月以上6个月以内', '6个月以上长期实习'] as const
export const DEGREE_OPTIONS = ['专科', '本科', '硕士', '博士', '其他'] as const
export const FRESH_GRAD_OPTIONS = ['是', '否'] as const
export const WORK_YEARS_OPTIONS = ['1年以内', '1-3年', '3-5年', '5-10年', '10年以上'] as const
