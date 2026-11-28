import { useCallback, useEffect, useState } from 'react'
import { Button, Input, Toast } from 'antd-mobile'
import { CheckCircleOutline, KeyOutline, LoopOutline } from 'antd-mobile-icons'
import { fetchHealth, fetchUsage, getConnection, getGatewayBase, saveConnection, saveGatewayBase, type AiConnection, type AiHealth, type AiUsage } from '../aiService'

const emptyConnection: AiConnection = { baseUrl: '', model: '', key: '' }

export function AiSettings() {
  const [health, setHealth] = useState<AiHealth | null>(null)
  const [usage, setUsage] = useState<AiUsage | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [form, setForm] = useState<AiConnection>(() => getConnection() ?? emptyConnection)
  const [saved, setSaved] = useState(() => Boolean(getConnection()))
  const [gateway, setGateway] = useState(() => localStorage.getItem('resumecraft.ai-gateway.v1') ?? '')

  const load = useCallback(async () => {
    setLoadError(null)
    try {
      const [h, u] = await Promise.all([fetchHealth(), fetchUsage()])
      setHealth(h); setUsage(u)
    } catch (err) { setLoadError((err as Error).message) }
  }, [])

  useEffect(() => { void load() }, [load])

  const save = () => {
    if (!form.baseUrl.trim() || !form.key.trim()) { Toast.show('请填写接口地址与 API Key'); return }
    saveConnection({ baseUrl: form.baseUrl.trim(), model: form.model.trim(), key: form.key.trim() })
    setSaved(true)
    Toast.show('自带接口已保存到当前会话')
  }
  const clear = () => {
    saveConnection(null)
    setForm(emptyConnection)
    setSaved(false)
    Toast.show('已清除自带接口，改用平台接口')
  }
  const saveGateway = () => {
    const v = gateway.trim()
    if (v && !/^https?:\/\//.test(v) && !v.startsWith('/')) { Toast.show('网关地址需以 https:// 或 / 开头'); return }
    saveGatewayBase(v || null)
    Toast.show(v ? '网关地址已保存' : '已恢复默认网关')
    void load()
  }

  const quota = (label: string, q?: { used: number; limit: number }) => (
    <div className="quota-row">
      <span>{label}</span>
      <div className="quota-bar"><i style={{ width: q ? `${Math.min(100, (q.used / q.limit) * 100)}%` : '0%' }} /></div>
      <b>{q ? `${q.used} / ${q.limit}` : '—'}</b>
    </div>
  )

  return (
    <div className="ai-settings">
      <div className="ai-status-card">
        <span className={`ai-status-dot ${health?.configured || saved ? 'on' : ''}`} />
        <div>
          <strong>{saved ? '使用自带接口' : health?.configured ? '平台接口已配置' : '平台接口未配置'}</strong>
          <small>{saved ? (form.model || '自定义模型') : health ? `模型 ${health.model}` : '连接服务端后可用'}</small>
        </div>
        <button type="button" aria-label="刷新用量" onClick={() => void load()}><LoopOutline /></button>
      </div>
      {loadError && <p className="gate-error">{loadError}</p>}
      <h3 className="ai-settings-title">今日用量</h3>
      {quota('润色等 / 网络 / 天', usage?.ip)}
      {quota('润色等 / 设备 / 天', usage?.device)}
      {quota('面试 / 网络 / 天', usage?.interview?.ip)}
      {quota('面试 / 设备 / 天', usage?.interview?.device)}
      <p className="ai-settings-note">面试与润色使用独立次数：面试一轮（出题 + 5 题评分）只验证一次。超出任一上限后，AI 将自动切换为人工审核的固定演示结果，并持续标注「演示结果 · 非实时生成」。</p>
      {health?.corpus && <p className="ai-settings-note">写作范式库：{health.corpus.directions} 个方向 · {health.corpus.exemplars} 条范文例句，按求职意向与 JD 自动检索注入 Prompt。</p>}

      <h3 className="ai-settings-title"><KeyOutline /> 自带 API 接口（可选）</h3>
      <p className="ai-settings-note">填写你自己的 OpenAI 兼容接口后，实时 AI 将改走你的额度。密钥仅保存在当前浏览器会话，不上传平台、不进入日志与备份，关闭标签页即清除。</p>
      <label className="ai-field">接口地址（https）<Input value={form.baseUrl} onChange={v => setForm({ ...form, baseUrl: v })} placeholder="https://api.example.com/v1" /></label>
      <label className="ai-field">模型名称<Input value={form.model} onChange={v => setForm({ ...form, model: v })} placeholder="例如 gpt-4o-mini（留空用默认）" /></label>
      <label className="ai-field">API Key<Input value={form.key} onChange={v => setForm({ ...form, key: v })} placeholder="sk-…" type="password" /></label>
      <div className="ai-settings-actions">
        <Button block color="primary" onClick={save}>保存到当前会话</Button>
        {saved && <Button block fill="outline" color="danger" onClick={clear}>清除自带接口</Button>}
      </div>
      <p className="gate-foot"><CheckCircleOutline /> 平台密钥仅存服务端 · 人机验证与限流对自带接口同样生效</p>

      <h3 className="ai-settings-title">AI 网关地址</h3>
      <p className="ai-settings-note">静态部署时前端不含任何密钥；此处指定服务端网关（Qoder Sites 为同源 /functions/v1/app）。留空使用构建默认：{getGatewayBase() || '同源 /api'}。</p>
      <label className="ai-field">网关地址<Input value={gateway} onChange={setGateway} placeholder="留空 = 构建默认；例如 /functions/v1/app" /></label>
      <div className="ai-settings-actions">
        <Button block fill="outline" onClick={saveGateway}>保存网关地址</Button>
      </div>
    </div>
  )
}