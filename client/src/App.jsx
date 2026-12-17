import { Route, Routes } from 'react-router-dom'
import HomePage from './pages/HomePage'

// TODO: add /login, /register and protected routes (/applications, /dashboard)
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
    </Routes>
  )
}
