import { useCallback, useEffect, useState } from 'react'
import api, { errorMessage } from '../api/client'
import { useAuth } from '../auth/AuthContext'

const ROLES = ['ADMIN', 'TEACHER', 'STUDENT', 'PARENT', 'ACCOUNTANT']
const EMPTY = { fullName: '', email: '', phone: '', roleName: 'TEACHER', password: '' }

export default function Users() {
  const { user: me } = useAuth()

  const [users, setUsers] = useState([])
  const [students, setStudents] = useState([])
  const [parents, setParents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const [roleFilter, setRoleFilter] = useState('')
  const [search, setSearch] = useState('')

  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)

  // panel under the table: { type: 'password' | 'link', user }
  const [panel, setPanel] = useState(null)
  const [newPassword, setNewPassword] = useState('')
  const [recordId, setRecordId] = useState('')

  const load = useCallback(async () => {
    try {
      const [u, s, p] = await Promise.all([
        api.get('/api/users'),
        api.get('/api/students'),
        api.get('/api/parents'),
      ])
      setUsers(u.data)
      setStudents(s.data)
      setParents(p.data)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  // which student or parent record each login account is linked to
  const studentByUser = new Map(students.filter((s) => s.user).map((s) => [s.user.id, s]))
  const parentByUser = new Map(parents.filter((p) => p.user).map((p) => [p.user.id, p]))

  function linkedName(u) {
    if (u.role === 'STUDENT') {
      const s = studentByUser.get(u.id)
      return s ? `${s.firstName} ${s.lastName}` : null
    }
    if (u.role === 'PARENT') {
      const p = parentByUser.get(u.id)
      return p ? p.fullName : null
    }
    return undefined // other roles have no linked record
  }

  const q = search.trim().toLowerCase()
  const shown = users.filter(
    (u) =>
      (!roleFilter || u.role === roleFilter) &&
      `${u.fullName} ${u.email}`.toLowerCase().includes(q)
  )

  function setField(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  function clearMessages() {
    setError('')
    setMessage('')
  }

  function openPanel(type, u) {
    clearMessages()
    setPanel({ type, user: u })
    setNewPassword('')
    setRecordId('')
  }

  async function handleCreate(e) {
    e.preventDefault()
    clearMessages()
    setSaving(true)
    try {
      const { data } = await api.post('/api/auth/register', {
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: form.phone.trim() || null,
        roleName: form.roleName,
      })
      const next =
        data.role === 'STUDENT' || data.role === 'PARENT'
          ? ' Now link the account to a record with the Link button.'
          : ''
      setMessage(`${data.fullName} was created as ${data.role}.${next}`)
      setForm(EMPTY)
      setShowForm(false)
      await load()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  async function toggleActive(u) {
    clearMessages()
    const action = u.active ? 'deactivate' : 'reactivate'
    if (!window.confirm(`Do you want to ${action} ${u.fullName}?`)) return
    try {
      await api.put(`/api/users/${u.id}/active`, { active: !u.active })
      setMessage(`${u.fullName} was ${u.active ? 'deactivated' : 'reactivated'}.`)
      await load()
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  async function handlePassword(e) {
    e.preventDefault()
    clearMessages()
    try {
      await api.put(`/api/users/${panel.user.id}/password`, { newPassword })
      setMessage(`Password reset for ${panel.user.email}.`)
      setPanel(null)
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  async function linkTo(path, id) {
    await api.put(`/api/${path}/${id}/account`, { userId: panel.user.id })
  }

  async function handleLink(e) {
    e.preventDefault()
    clearMessages()
    const path = panel.user.role === 'STUDENT' ? 'students' : 'parents'
    try {
      await linkTo(path, recordId)
      setMessage(`${panel.user.fullName} is now linked.`)
      setPanel(null)
      await load()
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  // parent: create the parent record from the account details, then link it
  async function createParentRecord() {
    clearMessages()
    const u = panel.user
    try {
      const { data } = await api.post('/api/parents', {
        fullName: u.fullName,
        phone: u.phone || null,
        email: u.email,
      })
      await linkTo('parents', data.id)
      setMessage(`A parent record was created and linked to ${u.fullName}.`)
      setPanel(null)
      await load()
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  // records that still have no login account
  const freeStudents = students.filter((s) => !s.user && s.status === 'ACTIVE')
  const freeParents = parents.filter((p) => !p.user)

  return (
    <>
      <div className="page-head">
        <h1>Users</h1>
        <button className="btn" onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Cancel' : 'Add user'}
        </button>
      </div>

      {message && <div className="alert-ok">{message}</div>}
      {error && <div className="alert">{error}</div>}

      {showForm && (
        <form className="card" onSubmit={handleCreate}>
          <h2>New user</h2>
          <div className="form-grid">
            <label>
              Full name
              <input name="fullName" value={form.fullName} onChange={setField} required />
            </label>
            <label>
              Email (used to log in)
              <input type="email" name="email" value={form.email} onChange={setField} required />
            </label>
            <label>
              Phone
              <input name="phone" value={form.phone} onChange={setField} />
            </label>
            <label>
              Role
              <select name="roleName" value={form.roleName} onChange={setField}>
                {ROLES.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </label>
            <label>
              Password (at least 6 characters)
              <input
                type="password"
                name="password"
                value={form.password}
                onChange={setField}
                minLength={6}
                required
              />
            </label>
          </div>
          <button className="btn" type="submit" disabled={saving}>
            {saving ? 'Saving...' : 'Create user'}
          </button>
        </form>
      )}

      <div className="card">
        <div className="toolbar">
          <input
            placeholder="Search by name or email"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
            <option value="">All roles</option>
            {ROLES.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </div>

        {loading ? (
          <p className="empty">Loading...</p>
        ) : shown.length === 0 ? (
          <p className="empty">No user matches.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Linked record</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {shown.map((u) => {
                  const linked = linkedName(u)
                  const needsLink = linked === null
                  return (
                    <tr key={u.id}>
                      <td>{u.fullName}</td>
                      <td>{u.email}</td>
                      <td><span className="pill">{u.role}</span></td>
                      <td>
                        <span className={`pill ${u.active ? 'pill-green' : 'pill-red'}`}>
                          {u.active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td>
                        {linked === undefined ? (
                          '-'
                        ) : needsLink ? (
                          <span className="pill pill-red">Not linked</span>
                        ) : (
                          linked
                        )}
                      </td>
                      <td>
                        {u.id === me.id ? (
                          <span className="muted">You</span>
                        ) : (
                          <div className="actions">
                            {needsLink && (
                              <button className="btn btn-light btn-small" onClick={() => openPanel('link', u)}>
                                Link
                              </button>
                            )}
                            <button className="btn btn-light btn-small" onClick={() => openPanel('password', u)}>
                              Reset password
                            </button>
                            <button className="btn btn-light btn-small" onClick={() => toggleActive(u)}>
                              {u.active ? 'Deactivate' : 'Reactivate'}
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
        <p className="muted">{shown.length} of {users.length} users</p>
      </div>

      {panel?.type === 'password' && (
        <form className="card" onSubmit={handlePassword}>
          <h2>Reset password for {panel.user.fullName}</h2>
          <div className="inline-form">
            <input
              type="password"
              placeholder="New password (at least 6 characters)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              minLength={6}
              required
              autoFocus
            />
            <button className="btn" type="submit">Reset password</button>
            <button className="btn btn-light" type="button" onClick={() => setPanel(null)}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {panel?.type === 'link' && (
        <form className="card" onSubmit={handleLink}>
          <h2>
            Link {panel.user.fullName} to a {panel.user.role === 'STUDENT' ? 'student' : 'parent'} record
          </h2>
          <p className="muted">
            The login account and the school record are two separate things. Linking them lets this
            person see their own records.
          </p>
          <div className="inline-form">
            <select value={recordId} onChange={(e) => setRecordId(e.target.value)} required>
              <option value="">Choose a record...</option>
              {panel.user.role === 'STUDENT'
                ? freeStudents.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.firstName} {s.lastName} ({s.admissionNo})
                    </option>
                  ))
                : freeParents.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.fullName} {p.phone ? `(${p.phone})` : ''}
                    </option>
                  ))}
            </select>
            <button className="btn" type="submit">Link</button>
            {panel.user.role === 'PARENT' && (
              <button className="btn btn-light" type="button" onClick={createParentRecord}>
                Create new parent record
              </button>
            )}
            <button className="btn btn-light" type="button" onClick={() => setPanel(null)}>
              Cancel
            </button>
          </div>
          {panel.user.role === 'STUDENT' &&
            freeStudents.length === 0 && (
              <p className="muted">
                No student record without an account. Add the student on the Students page first.
              </p>
            )}
        </form>
      )}
    </>
  )
}