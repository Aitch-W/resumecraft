import type { InterviewQuestion } from './ai'

export interface InterviewAnswer {
  answer: string
  score: number
  feedback: string
  strengths?: string[]
  improvements?: string[]
}

export interface InterviewRecord {
  id: string
  resumeId: string
  resumeName: string
  jd: string
  questions: InterviewQuestion[]
  demo: boolean
  createdAt: string
  mode: 'qa' | 'mock'
  answers?: InterviewAnswer[]
}

const KEY = 'resumecraft.interviews.v1'

export function loadInterviews(): InterviewRecord[] {
  try {
    const raw = localStorage.getItem(KEY)
    const list = raw ? JSON.parse(raw) : []
    return Array.isArray(list) ? list.map(record => ({ mode: 'qa' as const, ...record })) : []
  } catch { return [] }
}

export function saveInterview(record: Omit<InterviewRecord, 'id' | 'createdAt'>): InterviewRecord {
  const full: InterviewRecord = { ...record, id: crypto.randomUUID(), createdAt: new Date().toISOString() }
  localStorage.setItem(KEY, JSON.stringify([full, ...loadInterviews()].slice(0, 50)))
  return full
}

export function deleteInterview(id: string) {
  localStorage.setItem(KEY, JSON.stringify(loadInterviews().filter(record => record.id !== id)))
}
