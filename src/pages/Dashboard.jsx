import { useAuth } from '../auth/AuthContext'

export default function Dashboard() {
  const { user } = useAuth()

  return (
    <>
      <h1>Welcome, {user.fullName}</h1>
      <p className="muted">You are signed in as {user.role}.</p>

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
    </>
  )
}