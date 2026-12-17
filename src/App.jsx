import { Navigate, Route, Routes } from 'react-router-dom'
import ProtectedRoute from './auth/ProtectedRoute'
import Layout from './components/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Students from './pages/Students'
import Classes from './pages/Classes'
import Users from './pages/Users'
import Attendance from './pages/Attendance'
import Placeholder from './pages/Placeholder'

const STAFF = ['ADMIN', 'TEACHER']
const FAMILY = ['STUDENT', 'PARENT']

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      {/* everything below needs a login */}
      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/timetable" element={<Placeholder title="Timetable" />} />
          <Route path="/announcements" element={<Placeholder title="Announcements" />} />

          <Route element={<ProtectedRoute roles={['ADMIN']} />}>
            <Route path="/users" element={<Users />} />
          </Route>

          <Route element={<ProtectedRoute roles={STAFF} />}>
            <Route path="/students" element={<Students />} />
            <Route path="/classes" element={<Classes />} />
            <Route path="/attendance" element={<Attendance />} />
            <Route path="/grades" element={<Placeholder title="Grades" />} />
          </Route>

          <Route element={<ProtectedRoute roles={FAMILY} />}>
            <Route path="/my-results" element={<Placeholder title="Report card" />} />
            <Route path="/my-attendance" element={<Placeholder title="Attendance" />} />
            <Route path="/my-fees" element={<Placeholder title="Fees" />} />
          </Route>

          <Route element={<ProtectedRoute roles={['ADMIN', 'ACCOUNTANT']} />}>
            <Route path="/fees" element={<Placeholder title="Fees" />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}