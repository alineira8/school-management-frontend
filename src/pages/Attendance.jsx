import { useEffect, useState } from 'react'
import api, { errorMessage } from '../api/client'

const STATUSES = ['PRESENT', 'ABSENT', 'LATE', 'EXCUSED']
const PILL = { PRESENT: 'pill-green', ABSENT: 'pill-red', LATE: '', EXCUSED: 'pill-gray' }

// today's date as yyyy-mm-dd in the user's own time zone
const today = () => new Date().toLocaleDateString('en-CA')

async function fetchDay(classId, date) {
  const [s, a] = await Promise.all([
    api.get(`/api/classes/${classId}/students`),
    api.get('/api/attendance', { params: { classId, date } }),
  ])
  return { students: s.data, saved: a.data }
}

export default function Attendance() {
  const [classes, setClasses] = useState([])
  const [classId, setClassId] = useState('')
  const [date, setDate] = useState(today())
  const [data, setData] = useState({ key: '', students: [], saved: [] })
  const [marks, setMarks] = useState({}) // studentId -> { status, remarks }
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const key = classId && date ? `${classId}|${date}` : ''
  const loading = key !== '' && data.key !== key
  const students = key && data.key === key ? data.students : []
  const saved = key && data.key === key ? data.saved : []

  useEffect(() => {
    api
      .get('/api/classes')
      .then((r) => setClasses(r.data))
      .catch((err) => setError(errorMessage(err)))
  }, [])

  useEffect(() => {
    if (!key) return
    let cancelled = false
    fetchDay(classId, date)
      .then((d) => {
        if (!cancelled) setData({ key, ...d })
      })
      .catch((err) => {
        if (!cancelled) {
          setError(errorMessage(err))
          setData({ key, students: [], saved: [] })
        }
      })
    return () => {
      cancelled = true
    }
  }, [key, classId, date])

  function resetView() {
    setMarks({})
    setMessage('')
    setError('')
  }

  function setMark(studentId, patch) {
    setMarks((m) => ({ ...m, [studentId]: { ...m[studentId], ...patch } }))
  }

  const savedByStudent = new Map(saved.map((a) => [a.student.id, a]))
  const unmarked = students.filter((s) => !savedByStudent.has(s.id))

  function statusOf(s) {
    return savedByStudent.get(s.id)?.status ?? marks[s.id]?.status ?? 'PRESENT'
  }

  const counts = Object.fromEntries(STATUSES.map((st) => [st, 0]))
  students.forEach((s) => {
    counts[statusOf(s)] += 1
  })

  async function handleSave() {
    setError('')
    setMessage('')
    setSaving(true)
    try {
      await api.post('/api/attendance', {
        classId: Number(classId),
        date,
        records: unmarked.map((s) => ({
          studentId: s.id,
          status: marks[s.id]?.status ?? 'PRESENT',
          remarks: marks[s.id]?.remarks?.trim() || null,
        })),
      })
      const d = await fetchDay(classId, date)
      setData({ key, ...d })
      setMarks({})
      setMessage(`Attendance saved for ${unmarked.length} student${unmarked.length === 1 ? '' : 's'}.`)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <div className="page-head">
        <h1>Attendance</h1>
      </div>

      {message && <div className="alert-ok">{message}</div>}
      {error && <div className="alert">{error}</div>}

      <div className="card">
        <div className="toolbar">
          <select
            value={classId}
            onChange={(e) => {
              setClassId(e.target.value)
              resetView()
            }}
          >
            <option value="">Choose a class...</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.academicYear?.name})
              </option>
            ))}
          </select>
          <input
            type="date"
            value={date}
            max={today()}
            onChange={(e) => {
              setDate(e.target.value)
              resetView()
            }}
          />
        </div>

        {!classId ? (
          <p className="empty">Choose a class and a date to take attendance.</p>
        ) : loading ? (
          <p className="empty">Loading...</p>
        ) : students.length === 0 ? (
          <p className="empty">No students are enrolled in this class.</p>
        ) : (
          <>
            <div className="summary">
              {STATUSES.map((st) => (
                <span key={st} className={`pill ${PILL[st]}`}>
                  {st.charAt(0) + st.slice(1).toLowerCase()}: {counts[st]}
                </span>
              ))}
            </div>

            {saved.length > 0 && unmarked.length === 0 && (
              <p className="muted">
                Attendance for this day is already saved. It cannot be edited from this page yet.
              </p>
            )}

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Admission no.</th>
                    <th>Name</th>
                    <th>Status</th>
                    <th>Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((s) => {
                    const done = savedByStudent.get(s.id)
                    return (
                      <tr key={s.id}>
                        <td>{s.admissionNo}</td>
                        <td>{s.firstName} {s.lastName}</td>
                        <td>
                          {done ? (
                            <span className={`pill ${PILL[done.status]}`}>{done.status}</span>
                          ) : (
                            <select
                              value={statusOf(s)}
                              onChange={(e) => setMark(s.id, { status: e.target.value })}
                            >
                              {STATUSES.map((st) => (
                                <option key={st} value={st}>{st}</option>
                              ))}
                            </select>
                          )}
                        </td>
                        <td>
                          {done ? (
                            done.remarks || '-'
                          ) : (
                            <input
                              value={marks[s.id]?.remarks ?? ''}
                              onChange={(e) => setMark(s.id, { remarks: e.target.value })}
                              placeholder="Optional"
                            />
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {unmarked.length > 0 && (
              <div className="inline-form">
                <button className="btn" onClick={handleSave} disabled={saving}>
                  {saving
                    ? 'Saving...'
                    : saved.length > 0
                      ? `Save ${unmarked.length} remaining`
                      : 'Save attendance'}
                </button>
                <button className="btn btn-light" onClick={() => setMarks({})} disabled={saving}>
                  Reset to all present
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </>
  )
}