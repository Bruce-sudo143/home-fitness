import { useEffect, useRef, useState } from 'react'
import { Sec } from '../components/bits'
import { useData } from '../lib/useData'
import { EXERCISE_VIDEOS, type DemoVideo } from '../data/exerciseVideos'
import { isDemoCached, prefetchDemos } from '../lib/demoMedia'

const base = import.meta.env.BASE_URL
const ALL_VIDEOS = [...new Map(Object.values(EXERCISE_VIDEOS)
  .filter((v): v is DemoVideo => Boolean(v)).map(v => [v.file, v])).values()]

function OfflineVideos() {
  const [cached, setCached] = useState<number>()
  const [busy, setBusy] = useState(false)

  const count = async () => (await Promise.all(ALL_VIDEOS.map(v => isDemoCached(v, base)))).filter(Boolean).length
  useEffect(() => { void count().then(setCached) }, [])

  const download = async () => {
    setBusy(true)
    const missing = (await Promise.all(ALL_VIDEOS.map(async v => (await isDemoCached(v, base)) ? null : v)))
      .filter((v): v is DemoVideo => Boolean(v))
    const already = ALL_VIDEOS.length - missing.length
    await prefetchDemos(missing, base, done => setCached(already + done))
    setCached(await count())
    setBusy(false)
  }

  const all = cached === ALL_VIDEOS.length
  return (
    <div className="settings-block">
      <p className="settings-note">
        示范视频看过一次就会存在本机。连着 Wi‑Fi 时可以一次性全部下载（约 6 MB），之后打开秒播、断网也能看。
      </p>
      <p className="settings-note">已存到本机：{cached ?? '…'} / {ALL_VIDEOS.length} 个{busy && '，正在下载…'}</p>
      <button className="btn btn-ghost" type="button" disabled={busy || all} onClick={() => void download()}>
        {all ? '全部视频已就绪' : busy ? '下载中…' : '下载全部示范视频'}
      </button>
    </div>
  )
}

export default function Settings() {
  const { configured, session, syncStatus, pending, login, logout, sync, exportAll, importAll } = useData()
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [msg, setMsg] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const doExport = () => {
    const blob = new Blob([JSON.stringify(exportAll(), null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `家练备份-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  return (
    <div className="page-narrow">
      <header className="page-head reveal">
        <p className="page-kicker">Settings</p>
        <h1 className="page-title">设置</h1>
      </header>

      <Sec num="01" title="云同步" />
      <div className="settings-block">
        {!configured ? (
          <p className="settings-note">当前为<strong>本地模式</strong>：数据只保存在这台设备上。
            配置 Supabase（见 README）后可在设备间同步。</p>
        ) : session ? (
          <>
            <p className="settings-note">已登录：{session.user.email}</p>
            <p className="settings-note">
              状态：{syncStatus === 'synced' ? '已同步' : syncStatus === 'syncing' ? '同步中…' : syncStatus === 'offline' ? `离线 · 待同步 ${pending} 条` : syncStatus === 'error' ? `同步未完成 · 待同步 ${pending} 条` : `待同步 ${pending} 条`}
            </p>
            <div className="form-actions">
              <button className="btn btn-primary" onClick={() => void sync()}>立即同步</button>
              <button className="btn btn-ghost" onClick={() => void logout()}>退出登录</button>
            </div>
          </>
        ) : (
          <form className="login-form" onSubmit={async e => {
            e.preventDefault(); setMsg('')
            try { await login(email, pw) } catch (err) { setMsg(err instanceof Error ? err.message : '登录失败') }
          }}>
            <p className="settings-note">使用家庭共享账号登录（在 Supabase 后台创建）。</p>
            <input className="input" type="email" placeholder="邮箱" value={email} onChange={e => setEmail(e.target.value)} required />
            <input className="input" type="password" placeholder="密码" value={pw} onChange={e => setPw(e.target.value)} required />
            {msg && <p className="error-text">{msg}</p>}
            <button className="btn btn-primary" type="submit">登录</button>
          </form>
        )}
      </div>

      <Sec num="02" title="备份与恢复" />
      <div className="settings-block">
        <p className="settings-note">导出包含训练记录、身体数据与计划修改的 JSON 文件。导入时按更新时间合并。本地模式同样可用。</p>
        <div className="form-actions">
          <button className="btn btn-ghost" onClick={doExport}>导出 JSON</button>
          <button className="btn btn-ghost" onClick={() => fileRef.current?.click()}>导入 JSON</button>
          <input ref={fileRef} type="file" accept="application/json" hidden
            onChange={async e => {
              const f = e.target.files?.[0]
              if (!f) return
              try {
                importAll(JSON.parse(await f.text()))
                setMsg('导入完成')
              } catch { setMsg('导入失败：请检查备份格式或设备存储空间') }
              e.target.value = ''
            }} />
        </div>
        {msg && <p className="settings-note">{msg}</p>}
      </div>

      <Sec num="03" title="离线视频" />
      <OfflineVideos />

      <Sec num="04" title="关于" />
      <div className="settings-block">
        <p className="settings-note">家练 — 一副可调哑铃（2–12.5kg）的家庭训练日志。<br />
          动作示范的原始来源见各动作播放器下方。</p>
      </div>
    </div>
  )
}
