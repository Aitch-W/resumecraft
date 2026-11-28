import type { Resume, ResumeTemplate } from './types'

export function encodeResume(resume: Resume, template: ResumeTemplate) {
  const bytes = new TextEncoder().encode(JSON.stringify({ resume, template }))
  let binary = ''
  bytes.forEach(byte => { binary += String.fromCharCode(byte) })
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
}

export function decodeResume(value: string): { resume: Resume; template: ResumeTemplate } {
  const base64 = value.replaceAll('-', '+').replaceAll('_', '/')
  const binary = atob(base64)
  const bytes = Uint8Array.from(binary, char => char.charCodeAt(0))
  return JSON.parse(new TextDecoder().decode(bytes)) as { resume: Resume; template: ResumeTemplate }
}

export function createShareUrl(resume: Resume, template: ResumeTemplate) {
  return `${window.location.href.split('#')[0]}#/share/${encodeResume(resume, template)}`
}

export async function copyText(value: string) {
  if (navigator.clipboard) {
    await navigator.clipboard.writeText(value)
    return
  }
  const textarea = document.createElement('textarea')
  textarea.value = value
  textarea.style.position = 'fixed'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)
  textarea.select()
  document.execCommand('copy')
  textarea.remove()
}
