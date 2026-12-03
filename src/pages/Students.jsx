import { useCallback, useEffect, useState } from 'react'
import api, { errorMessage } from '../api/client'
import { useAuth } from '../auth/AuthContext'

const EMPTY = {
  admissionNo: '',
  firstName: '',
  lastName: '',
  gender: '',
  dateOfBirth: '',
  address: '',
}

const STATUS_PILL = {
  ACTIVE: 'pill-green',
  SUSPENDED: 'pill-red',
  GRADUATED: '',
  TRANSFERRED: 'pill-gray',
}

export default function Students() {
  const { user } = useAuth()
  const isAdmin = user.role === 'ADMIN'

  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/api/students')
      setStudents(data)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const q = search.trim().toLowerCase()
  const shown = students.filter((s) =>
    `${s.firstName} ${s.lastName} ${s.admissionNo}`.toLowerCase().includes(q)
  )

  function setField(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setMessage('')
    setSaving(true)
    try {
      const { data } = await api.post('/api/students', {
        admissionNo: form.admissionNo.trim(),
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        gender: form.gender || null,
        dateOfBirth: form.dateOfBirth || null,
        address: form.address.trim() || null,
      })
      setMessage(`${data.firstName} ${data.lastName} was added.`)
      setForm(EMPTY)
      setShowForm(false)
      await load()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <div className="page-head">
        <h1>Students</h1>
        {isAdmin && (
          <button className="btn" onClick={() => setShowForm(!showForm)}>
            {showForm ? 'Cancel' : 'Add student'}
          </button>
        )}
      </div>

      {message && <div className="alert-ok">{message}</div>}
      {error && <div className="alert">{error}</div>}

      {showForm && (
        <form className="card" onSubmit={handleSubmit}>
          <h2>New student</h2>
          <div className="form-grid">
            <label>
              Admission number
              <input name="admissionNo" value={form.admissionNo} onChange={setField} required />
            </label>
            <label>
              First name
              <input name="firstName" value={form.firstName} onChange={setField} required />
            </label>
            <label>
              Last name
              <input name="lastName" value={form.lastName} onChange={setField} required />
            </label>
            <label>
              Gender
              <select name="gender" value={form.gender} onChange={setField}>
                <option value="">Not set</option>
                <option value="F">Female</option>
                <option value="M">Male</option>
              </select>
            </label>
            <label>
              Date of birth
              <input type="date" name="dateOfBirth" value={form.dateOfBirth} onChange={setField} />
            </label>
            <label>
              Address
              <input name="address" value={form.address} onChange={setField} />
            </label>
          </div>
          <button className="btn" type="submit" disabled={saving}>
            {saving ? 'Saving...' : 'Save student'}
          </button>
        </form>
      )}

      <div className="card">
        <div className="toolbar">
          <input
            placeholder="Search by name or admission number"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {loading ? (
          <p className="empty">Loading...</p>
        ) : shown.length === 0 ? (
          <p className="empty">{students.length === 0 ? 'No students yet.' : 'No student matches your search.'}</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Admission no.</th>
                  <th>Name</th>
                  <th>Gender</th>
                  <th>Date of birth</th>
                  <th>Status</th>
                  <th>Login account</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((s) => (
                  <tr key={s.id}>
                    <td>{s.admissionNo}</td>
                    <td>{s.firstName} {s.lastName}</td>
                    <td>{s.gender || '-'}</td>
                    <td>{s.dateOfBirth || '-'}</td>
                    <td><span className={`pill ${STATUS_PILL[s.status] ?? ''}`}>{s.status}</span></td>
                    <td>{s.user ? s.user.email : <span className="muted">Not linked</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="muted">{shown.length} of {students.length} students</p>
      </div>
    </>
  )
}
