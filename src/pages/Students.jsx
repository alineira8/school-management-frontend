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

const EMPTY_PARENT = { fullName: '', phone: '', email: '', relationship: 'Mother' }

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

  // the student whose parents are shown below the table
  const [selected, setSelected] = useState(null)
  const [linkedParents, setLinkedParents] = useState([])
  const [allParents, setAllParents] = useState([])
  const [parentId, setParentId] = useState('')
  const [relationship, setRelationship] = useState('Mother')
  const [showNewParent, setShowNewParent] = useState(false)
  const [newParent, setNewParent] = useState(EMPTY_PARENT)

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

  function setParentField(e) {
    setNewParent({ ...newParent, [e.target.name]: e.target.value })
  }

  function clearMessages() {
    setError('')
    setMessage('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    clearMessages()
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

  async function loadParents(studentId) {
    const { data } = await api.get(`/api/students/${studentId}/parents`)
    setLinkedParents(data)
  }

  async function openParents(s) {
    clearMessages()
    setSelected(s)
    setParentId('')
    setRelationship('Mother')
    setShowNewParent(false)
    setNewParent(EMPTY_PARENT)
    try {
      await loadParents(s.id)
      if (isAdmin) {
        const r = await api.get('/api/parents')
        setAllParents(r.data)
      }
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  // connect an existing parent record to this student
  async function handleConnect(e) {
    e.preventDefault()
    clearMessages()
    try {
      await api.post('/api/student-parents', {
        studentId: selected.id,
        parentId: Number(parentId),
        relationship,
      })
      setMessage('Parent connected.')
      setParentId('')
      await loadParents(selected.id)
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  // create a new parent record, then connect it to this student
  async function handleCreateParent(e) {
    e.preventDefault()
    clearMessages()
    try {
      const { data } = await api.post('/api/parents', {
        fullName: newParent.fullName.trim(),
        phone: newParent.phone.trim() || null,
        email: newParent.email.trim() || null,
      })
      await api.post('/api/student-parents', {
        studentId: selected.id,
        parentId: data.id,
        relationship: newParent.relationship,
      })
      setMessage(`${data.fullName} was created and connected.`)
      setNewParent(EMPTY_PARENT)
      setShowNewParent(false)
      await loadParents(selected.id)
      const r = await api.get('/api/parents')
      setAllParents(r.data)
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  // parents that are not already connected to this student
  const availableParents = allParents.filter((p) => !linkedParents.some((lp) => lp.id === p.id))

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
                  <th></th>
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
                    <td>
                      <button className="btn btn-light btn-small" onClick={() => openParents(s)}>
                        Parents
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="muted">{shown.length} of {students.length} students</p>
      </div>

      {selected && (
        <div className="card">
          <div className="page-head">
            <h2>Parents of {selected.firstName} {selected.lastName}</h2>
            <button className="btn btn-light btn-small" onClick={() => setSelected(null)}>
              Close
            </button>
          </div>

          {linkedParents.length === 0 ? (
            <p className="empty">No parent connected yet.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Phone</th>
                    <th>Email</th>
                    <th>Login account</th>
                  </tr>
                </thead>
                <tbody>
                  {linkedParents.map((p) => (
                    <tr key={p.id}>
                      <td>{p.fullName}</td>
                      <td>{p.phone || '-'}</td>
                      <td>{p.email || '-'}</td>
                      <td>{p.user ? p.user.email : <span className="muted">Not linked</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {isAdmin && (
            <>
              <form className="inline-form" onSubmit={handleConnect}>
                <select value={parentId} onChange={(e) => setParentId(e.target.value)} required>
                  <option value="">Choose an existing parent...</option>
                  {availableParents.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.fullName} {p.phone ? `(${p.phone})` : ''}
                    </option>
                  ))}
                </select>
                <select value={relationship} onChange={(e) => setRelationship(e.target.value)}>
                  <option>Mother</option>
                  <option>Father</option>
                  <option>Guardian</option>
                </select>
                <button className="btn" type="submit">Connect</button>
                <button
                  className="btn btn-light"
                  type="button"
                  onClick={() => setShowNewParent(!showNewParent)}
                >
                  {showNewParent ? 'Cancel new parent' : 'New parent'}
                </button>
              </form>

              {showNewParent && (
                <form onSubmit={handleCreateParent}>
                  <div className="form-grid">
                    <label>
                      Full name
                      <input name="fullName" value={newParent.fullName} onChange={setParentField} required />
                    </label>
                    <label>
                      Phone
                      <input name="phone" value={newParent.phone} onChange={setParentField} />
                    </label>
                    <label>
                      Email
                      <input type="email" name="email" value={newParent.email} onChange={setParentField} />
                    </label>
                    <label>
                      Relationship
                      <select name="relationship" value={newParent.relationship} onChange={setParentField}>
                        <option>Mother</option>
                        <option>Father</option>
                        <option>Guardian</option>
                      </select>
                    </label>
                  </div>
                  <button className="btn" type="submit">Create and connect</button>
                </form>
              )}
            </>
          )}
        </div>
      )}
    </>
  )
}