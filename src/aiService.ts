// Client for the ResumeCraft AI gateway. Device id persists locally; a user-supplied
// API connection lives only in sessionStorage (never logged, backed up, or sent anywhere
// except the gateway, which forwards it to the user's own endpoint).
export interface AiConnection { baseUrl: string; model: string; key: string }
export interface AiQuota { used: number; limit: number }
export interface AiUsage { ip: AiQuota; device: AiQuota; interview?: { ip: AiQuota; device: AiQuota } }
export interface AiHealth { ok: boolean; configured: boolean; model: string; visionModel?: string; limits: { ipPerDay: number; devicePerDay: number; interviewIpPerDay?: number; interviewDevicePerDay?: number }; dev: boolean; corpus?: { version: string; directions: number; exemplars: number } }
export interface Captcha { id: string; svg: string; expiresAt: number; devAnswer?: number }
// Round-scoped interview credential. Lives only in memory for the current page session.
export interface InterviewSession { token: string; expiresAt: number; remaining: number }
export interface AiTaskResponse { result: Record<string, unknown>; usage: AiUsage; session?: { token?: string; expiresAt?: number; remaining: number } }

export class AiError extends Error {
  code: string
  status: number
  payload: unknown
  constructor(message: string, code: string, status: number, payload?: unknown) {
    super(message)
    this.code = code
    this.status = status
    this.payload = payload
  }
}

const DEVICE_KEY = 'resumecraft.device.v1'
const CONNECTION_KEY = 'resumecraft.ai-connection.v1'
const GATEWAY_KEY = 'resumecraft.ai-gateway.v1'
const BUILD_BASE = String(import.meta.env.VITE_AI_API_BASE || '').replace(/\/+$/, '')

export function getGatewayBase(): string {
  const override = localStorage.getItem(GATEWAY_KEY)
  return (override !== null ? override : BUILD_BASE).replace(/\/+$/, '')
}

export function saveGatewayBase(base: string | null) {
  if (base === null) localStorage.removeItem(GATEWAY_KEY)
  else localStorage.setItem(GATEWAY_KEY, base.replace(/\/+$/, ''))
}

export function getDeviceId(): string {
  let id = localStorage.getItem(DEVICE_KEY)
  if (!id) { id = crypto.randomUUID(); localStorage.setItem(DEVICE_KEY, id) }
  return id
}

export function getConnection(): AiConnection | null {
  try {
    const raw = sessionStorage.getItem(CONNECTION_KEY)
    return raw ? JSON.parse(raw) as AiConnection : null
  } catch { return null }
}

export function saveConnection(connection: AiConnection | null) {
  if (connection) sessionStorage.setItem(CONNECTION_KEY, JSON.stringify(connection))
  else sessionStorage.removeItem(CONNECTION_KEY)
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(getGatewayBase() + path, init)
  } catch (err) {
    throw new AiError(`无法连接 AI 服务：${(err as Error).message}`, 'NETWORK', 0)
  }
  const body = await res.json().catch(() => null) as (T & { message?: string; code?: string }) | null
  if (!res.ok) throw new AiError(body?.message || `请求失败（${res.status}）`, body?.code || `HTTP_${res.status}`, res.status, body)
  return body as T
}

const post = (path: string, payload: unknown) => request<Record<string, unknown>>(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })

export const fetchHealth = () => request<AiHealth>('/api/health')
export const fetchUsage = () => request<AiUsage>(`/api/usage?deviceId=${encodeURIComponent(getDeviceId())}`)
export const fetchCaptcha = () => request<Captcha>('/api/captcha')

export async function verifyCaptcha(id: string, answer: string): Promise<string> {
  const body = await post('/api/captcha/verify', { id, answer })
  return body.passToken as string
}

export async function runAiTask(task: string, payload: unknown, passToken?: string | null, sessionToken?: string | null): Promise<AiTaskResponse> {
  return request<AiTaskResponse>(`/api/ai/${task}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ passToken: passToken ?? null, sessionToken: sessionToken ?? null, deviceId: getDeviceId(), payload, connection: getConnection() }) })
}

// Renew a round session from a fresh captcha pass without regenerating questions.
export async function startInterviewSession(passToken: string): Promise<InterviewSession> {
  const body = await post('/api/interview/start', { passToken, deviceId: getDeviceId() })
  return { token: body.sessionToken as string, expiresAt: body.expiresAt as number, remaining: body.remaining as number }
}