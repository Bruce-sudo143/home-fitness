import { lazy, Suspense } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { DataProvider } from './lib/DataContext'
import { useData } from './lib/useData'
import Today from './pages/Today'
const Train = lazy(() => import('./pages/Train'))
const Library = lazy(() => import('./pages/Library'))
const ExerciseDetail = lazy(() => import('./pages/ExerciseDetail'))
const History = lazy(() => import('./pages/History'))
const Progress = lazy(() => import('./pages/Progress'))
const Body = lazy(() => import('./pages/Body'))
const Plan = lazy(() => import('./pages/Plan'))
const Settings = lazy(() => import('./pages/Settings'))
const Login = lazy(() => import('./pages/Login'))

function Gate() {
  const { configured, session } = useData()
  if (configured && !session) return <Login />
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Today />} />
        <Route path="/train/:person/:session" element={<Train />} />
        <Route path="/library" element={<Library />} />
        <Route path="/library/:id" element={<ExerciseDetail />} />
        <Route path="/history" element={<History />} />
        <Route path="/progress" element={<Progress />} />
        <Route path="/body" element={<Body />} />
        <Route path="/plan" element={<Plan />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <DataProvider>
      <HashRouter>
        <Suspense fallback={<main className="page" role="status">加载中…</main>}><Gate /></Suspense>
      </HashRouter>
    </DataProvider>
  )
}
