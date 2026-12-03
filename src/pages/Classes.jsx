import { useCallback, useEffect, useState } from 'react'
import api, { errorMessage } from '../api/client'
import { useAuth } from '../auth/AuthContext'

const EMPTY = { name: '', level: '', academicYearId: '', classTeacherId: '' }

export default function Classes() {
  const { user } = useAuth()
  const isAdmin = user.role === 'ADMIN'

  const [classes, setClasses] = useState([])
  const [years, setYears] = useState([])
  const [teachers, setTeachers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)

  // the class whose students are shown below the table
  const [selected, setSelected] = useState(null)
  const [classStudents, setClassStudents] = useState([])
  const [allStudents, setAllStudents] = useState([])
  const [studentId, setStudentId] = useState('')

  const loadClasses = useCallback(async () => {
    try {
      const { data } = await api.get('/api/classes')
      setClasses(data)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadClasses()
    if (isAdmin) {
      api.get('/api/academic-years').then((r) => setYears(r.data)).catch(() => {})
      api
        .get('/api/users', { params: { role: 'TEACHER', active: true } })
        .then((r) => setTeachers(r.data))
        .catch(() => {})
    }
  }, [loadClasses, isAdmin])

  function setField(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setMessage('')
    setSaving(true)
    try {
      const { data } = await api.post('/api/classes', {
        name: form.name.trim(),
        level: form.level.trim() || null,
        academicYearId: Number(form.academicYearId),
        classTeacherId: form.classTeacherId ? Number(form.classTeacherId) : null,
      })
      setMessage(`Class ${data.name} was created.`)
      setForm(EMPTY)
      setShowForm(false)
      await loadClasses()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  async function openClass(c) {
    setSelected(c)
    setError('')
    setMessage('')
    setStudentId('')
    try {
      const { data } = await api.get(`/api/classes/${c.id}/students`)
      setClassStudents(data)
      if (isAdmin) {
        const r = await api.get('/api/students')
        setAllStudents(r.data)
      }
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  async function handleEnroll(e) {
    e.preventDefault()
    setError('')
    setMessage('')
    try {
      await api.post('/api/enrollments', { studentId: Number(studentId), classId: selected.id })
      setMessage('Student enrolled.')
      setStudentId('')
      const { data } = await api.get(`/api/classes/${selected.id}/students`)
      setClassStudents(data)
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  // active students that are not already in this class
  const available = allStudents.filter(
    (s) => s.status === 'ACTIVE' && !classStudents.some((cs) => cs.id === s.id)
  )

  return (
    <>
      <div className="page-head">
        <h1>Classes</h1>
        {isAdmin && (
          <button className="btn" onClick={() => setShowForm(!showForm)}>
            {showForm ? 'Cancel' : 'Add class'}
          </button>
        )}
      </div>

      {message && <div className="alert-ok">{message}</div>}
      {error && <div className="alert">{error}</div>}

      {showForm && (
        <form className="card" onSubmit={handleSubmit}>
          <h2>New class</h2>
          {years.length === 0 && (
            <div className="alert">No academic year found. Create one first (POST /api/academic-years in Swagger).</div>
          )}
          <div className="form-grid">
            <label>
              Name
              <input name="name" value={form.name} onChange={setField} placeholder="Senior 4 A" required />
            </label>
            <label>
              Level
              <input name="level" value={form.level} onChange={setField} placeholder="Senior 4" />
            </label>
            <label>
              Academic year
              <select name="academicYearId" value={form.academicYearId} onChange={setField} required>
                <option value="">Choose...</option>
                {years.map((y) => (
                  <option key={y.id} value={y.id}>
                    {y.name}{y.current ? ' (current)' : ''}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Class teacher (optional)
              <select name="classTeacherId" value={form.classTeacherId} onChange={setField}>
                <option value="">None</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>{t.fullName}</option>
                ))}
              </select>
            </label>
          </div>
          <button className="btn" type="submit" disabled={saving}>
            {saving ? 'Saving...' : 'Save class'}
          </button>
        </form>
      )}

      <div className="card">
        {loading ? (
          <p className="empty">Loading...</p>
        ) : classes.length === 0 ? (
          <p className="empty">No classes yet.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Class</th>
                  <th>Level</th>
                  <th>Academic year</th>
                  <th>Class teacher</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {classes.map((c) => (
                  <tr key={c.id}>
                    <td>{c.name}</td>
                    <td>{c.level || '-'}</td>
                    <td>
                      {c.academicYear?.name}{' '}
                      {c.academicYear?.current && <span className="pill pill-green">current</span>}
                    </td>
                    <td>{c.classTeacher?.fullName || '-'}</td>
                    <td>
                      <button className="btn btn-light" onClick={() => openClass(c)}>
                        View students
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selected && (
        <div className="card">
          <h2>
            {selected.name}: {classStudents.length} student{classStudents.length === 1 ? '' : 's'}
          </h2>

          {classStudents.length === 0 ? (
            <p className="empty">No students enrolled yet.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Admission no.</th>
                    <th>Name</th>
                    <th>Gender</th>
                  </tr>
                </thead>
                <tbody>
                  {classStudents.map((s) => (
                    <tr key={s.id}>
                      <td>{s.admissionNo}</td>
                      <td>{s.firstName} {s.lastName}</td>
                      <td>{s.gender || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {isAdmin && (
            <form className="inline-form" onSubmit={handleEnroll}>
              <select value={studentId} onChange={(e) => setStudentId(e.target.value)} required>
                <option value="">Choose a student to enroll...</option>
                {available.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.firstName} {s.lastName} ({s.admissionNo})
                  </option>
                ))}
              </select>
              <button className="btn" type="submit">Enroll</button>
            </form>
          )}
        </div>
      )}
    </>
  )
}