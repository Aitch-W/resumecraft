import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { DEFAULT_TEMPLATE_IDS, initialResumes, templates as builtInTemplates } from '../data'
import { emptyProfile, type Profile, type Resume, type ResumeTemplate } from '../types'

interface ResumeStore {
  resumes: Resume[]
  profile: Profile | null
  templates: ResumeTemplate[]
  pickerTemplates: ResumeTemplate[]
  createResume: (name: string, templateId: string, profile: Profile, modules: Resume['modules']) => Resume
  updateResume: (resume: Resume) => void
  duplicateResume: (id: string) => void
  deleteResume: (id: string) => void
  saveProfile: (profile: Profile) => void
  addTemplate: (template: ResumeTemplate) => void
  addTemplateById: (id: string) => void
}

const StoreContext = createContext<ResumeStore | null>(null)

const legacyTemplateIds: Record<string, string> = {
  forest: 'xu-001',
  azure: 'xu-006',
  apricot: 'xu-013',
}

function readStorage<T>(key: string, fallback: T): T {
  try {
    const value = localStorage.getItem(key)
    return value ? JSON.parse(value) as T : fallback
  } catch {
    return fallback
  }
}

function mergeTemplates(stored: ResumeTemplate[]) {
  const imported = stored.filter(item => item.imported && !builtInTemplates.some(template => template.id === item.id))
  return [...builtInTemplates, ...imported]
}

const legacyArrival: Record<string, string> = {
  '立即到岗': '可立即到岗',
  '一周内到岗': '到岗时间面议',
}
const legacyDuration: Record<string, string> = {
  '6 个月以上': '6个月以上长期实习',
  '6个月以上': '6个月以上长期实习',
  '3 个月以上': '3个月以上6个月以内',
  '3个月以上': '3个月以上6个月以内',
}

function normalizeProfile(raw: Profile): Profile {
  const profile = { ...raw } as Profile & { city?: string }
  delete profile.city
  let base = profile.base ?? ''
  let remote = Boolean(profile.remote)
  if (/远程/.test(base)) { remote = true; base = base.replace(/远程(办公)?/g, '') }
  base = base.split(/[\/／、,，]/).map(part => part.trim()).filter(Boolean)[0] ?? ''
  return {
    ...profile,
    base,
    remote,
    arrival: legacyArrival[profile.arrival] ?? profile.arrival,
    duration: legacyDuration[profile.duration] ?? profile.duration,
  }
}

function migrateResumes(stored: Resume[], available: ResumeTemplate[]) {
  return stored.map(resume => {
    const templateId = legacyTemplateIds[resume.templateId] ?? resume.templateId
    return {
      ...resume,
      templateId: available.some(item => item.id === templateId) ? templateId : available[0].id,
      profile: normalizeProfile({ ...emptyProfile, ...resume.profile }),
    }
  })
}

export function ResumeStoreProvider({ children }: { children: ReactNode }) {
  const [templates, setTemplates] = useState<ResumeTemplate[]>(() => mergeTemplates(readStorage<ResumeTemplate[]>('resumecraft.templates.v1', [])))
  const [addedIds, setAddedIds] = useState<string[]>(() => readStorage<string[]>('resumecraft.addedTemplates.v1', []))
  const [resumes, setResumes] = useState<Resume[]>(() => migrateResumes(readStorage('resumecraft.resumes.v1', initialResumes), templates))
  const [profile, setProfile] = useState<Profile | null>(() => {
    const stored = readStorage<Profile | null>('resumecraft.profile.v1', null)
    return stored ? normalizeProfile({ ...emptyProfile, ...stored }) : null
  })

  useEffect(() => localStorage.setItem('resumecraft.resumes.v1', JSON.stringify(resumes)), [resumes])
  useEffect(() => localStorage.setItem('resumecraft.profile.v1', JSON.stringify(profile)), [profile])
  useEffect(() => localStorage.setItem('resumecraft.templates.v1', JSON.stringify(templates)), [templates])
  useEffect(() => localStorage.setItem('resumecraft.addedTemplates.v1', JSON.stringify(addedIds)), [addedIds])

  // 新建/编辑页的可选模板：默认 10 套 + 发现页加号添加 + 导入 + 简历正在使用的版式。
  const pickerTemplates = useMemo(() => {
    const picked = new Set(DEFAULT_TEMPLATE_IDS)
    for (const id of addedIds) picked.add(id)
    for (const template of templates) if (template.imported) picked.add(template.id)
    for (const resume of resumes) picked.add(resume.templateId)
    return templates.filter(template => picked.has(template.id))
  }, [templates, addedIds, resumes])

  const createResume = useCallback((name: string, templateId: string, nextProfile: Profile, modules: Resume['modules']) => {
    const resume: Resume = {
      id: crypto.randomUUID(),
      name,
      templateId,
      profile: nextProfile,
      modules,
      updatedAt: new Date().toISOString(),
    }
    setResumes(current => [resume, ...current])
    setProfile(nextProfile)
    return resume
  }, [])

  const updateResume = useCallback((resume: Resume) => {
    setResumes(current => current.map(item => item.id === resume.id ? { ...resume, updatedAt: new Date().toISOString() } : item))
  }, [])

  const duplicateResume = useCallback((id: string) => {
    setResumes(current => {
      const source = current.find(item => item.id === id)
      if (!source) return current
      return [{ ...source, id: crypto.randomUUID(), name: `${source.name} · 副本`, sample: false, updatedAt: new Date().toISOString() }, ...current]
    })
  }, [])

  const deleteResume = useCallback((id: string) => {
    setResumes(current => current.filter(item => item.id !== id))
  }, [])

  const addTemplate = useCallback((template: ResumeTemplate) => {
    setTemplates(current => current.some(item => item.id === template.id) ? current : [...current, template])
  }, [])

  const addTemplateById = useCallback((id: string) => {
    setAddedIds(current => current.includes(id) ? current : [...current, id])
  }, [])

  const value = useMemo(() => ({
    resumes,
    profile,
    templates,
    pickerTemplates,
    createResume,
    updateResume,
    duplicateResume,
    deleteResume,
    saveProfile: setProfile,
    addTemplate,
    addTemplateById,
  }), [resumes, profile, templates, pickerTemplates, createResume, updateResume, duplicateResume, deleteResume, addTemplate, addTemplateById])

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useResumeStore() {
  const store = useContext(StoreContext)
  if (!store) throw new Error('useResumeStore must be used inside ResumeStoreProvider')
  return store
}
