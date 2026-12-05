import { NavLink, Outlet } from 'react-router-dom'
import { useData } from '../lib/DataContext'

const TABS = [
  { to: '/', label: '今日', icon: '今' },
  { to: '/library', label: '动作库', icon: '库' },
  { to: '/history', label: '记录', icon: '录' },
  { to: '/progress', label: '进度', icon: '进' },
  { to: '/body', label: '身体', icon: '身' },
  { to: '/plan', label: '计划', icon: '划' },
  { to: '/settings', label: '设置', icon: '设' },
]

export function SyncPill() {
  const { configured, syncStatus, pending, session } = useData()
  if (!configured) return <span className="pill pill-local">本地模式</span>
  if (!session || syncStatus === 'loggedOut') return <span className="pill pill-local">未登录</span>
  if (syncStatus === 'syncing') return <span className="pill pill-syncing">同步中…</span>
  if (syncStatus === 'offline' || pending > 0)
    return <span className="pill pill-off">离线·待同步 {pending}</span>
  if (syncStatus === 'error') return <span className="pill pill-off">同步失败</span>
  return <span className="pill pill-ok">已同步</span>
}

export default function Layout() {
  return (
    <div className="shell">
      <header className="topbar">
        <span className="brand">家练<span className="brand-sub">HOME TRAINING JOURNAL</span></span>
        <SyncPill />
      </header>
      <nav className="rail" aria-label="主导航">
        {TABS.map(t => (
          <NavLink key={t.to} to={t.to} end={t.to === '/'}
            className={({ isActive }) => `rail-link${isActive ? ' active' : ''}`}>
            <span className="rail-icon">{t.icon}</span>
            <span className="rail-label">{t.label}</span>
          </NavLink>
        ))}
      </nav>
      <main className="page"><Outlet /></main>
      <nav className="tabbar" aria-label="主导航">
        {TABS.map(t => (
          <NavLink key={t.to} to={t.to} end={t.to === '/'}
            className={({ isActive }) => `tab${isActive ? ' active' : ''}`}>
            {t.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
