import { useCallback, useEffect, useState } from 'react'
import api from '../api/client'
import { AuthContext } from './AuthContext'

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const loadProfile = useCallback(async () => {
    const { data } = await api.get('/api/me')
    setUser(data)
    return data
  }, [])

  // on page refresh: if there is a saved token, restore the session
  useEffect(() => {
    if (!localStorage.getItem('token')) {
      setLoading(false)
      return
    }
    loadProfile()
      .catch(() => localStorage.removeItem('token'))
      .finally(() => setLoading(false))
  }, [loadProfile])

  async function login(email, password) {
    const { data } = await api.post('/api/auth/login', { email, password })
    localStorage.setItem('token', data.token)
    return loadProfile()
  }

  function logout() {
    localStorage.removeItem('token')
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}