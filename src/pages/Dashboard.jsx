import { useAuth } from '../auth/AuthContext'

export default function Dashboard() {
  const { user, logout } = useAuth()

  return (
    <div>
      <header className="topbar">
        <strong>School Management System</strong>
        <div className="topbar-right">
          <span>
            {user.fullName} <span className="badge">{user.role}</span>
          </span>
          <button className="btn btn-light" onClick={logout}>
            Log out
          </button>
        </div>
      </header>

      <main className="content">
        <h1>Welcome, {user.fullName}</h1>
        <p className="muted">
          You are signed in as {user.role}. The menu for your role comes in the next part.
        </p>

        {user.students.length > 0 && (
          <div className="card">
            <h2>{user.role === 'PARENT' ? 'Your children' : 'Your student record'}</h2>
            <ul>
              {user.students.map((s) => (
                <li key={s.studentId}>
                  {s.name} ({s.admissionNo}) · {s.class || 'No class yet'}
                </li>
              ))}
            </ul>
          </div>
        )}
      </main>
    </div>
  )
}