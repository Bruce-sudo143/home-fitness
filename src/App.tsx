import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { DataProvider, useData } from './lib/DataContext'
import Today from './pages/Today'
import Train from './pages/Train'
import Library from './pages/Library'
import ExerciseDetail from './pages/ExerciseDetail'
import History from './pages/History'
import Progress from './pages/Progress'
import Body from './pages/Body'
import Plan from './pages/Plan'
import Settings from './pages/Settings'
import Login from './pages/Login'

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
        <Gate />
      </HashRouter>
    </DataProvider>
  )
}
