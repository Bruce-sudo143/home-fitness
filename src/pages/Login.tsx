import { useState } from 'react'
import { useData } from '../lib/DataContext'

export default function Login() {
  const { login } = useData()
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  return (
    <div className="login-screen">
      <div className="login-card">
        <h1 className="login-brand">家练</h1>
        <p className="login-sub">家庭训练日志 · 登录后同步两台设备</p>
        <form onSubmit={async e => {
          e.preventDefault(); setErr(''); setBusy(true)
          try { await login(email, pw) } catch (x) { setErr(x instanceof Error ? x.message : '登录失败') }
          setBusy(false)
        }}>
          <input className="input" type="email" placeholder="邮箱" value={email} onChange={e => setEmail(e.target.value)} required />
          <input className="input" type="password" placeholder="密码" value={pw} onChange={e => setPw(e.target.value)} required />
          {err && <p className="error-text">{err}</p>}
          <button className="btn btn-primary btn-lg" disabled={busy}>{busy ? '登录中…' : '登录'}</button>
        </form>
      </div>
    </div>
  )
}
