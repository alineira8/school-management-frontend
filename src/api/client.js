import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8080',
})

// send the token with every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// 401 = not logged in or session expired: go back to the login page
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || ''
    if (error.response?.status === 401 && !url.includes('/api/auth/login')) {
      localStorage.removeItem('token')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

// turns any error into a message the user can read
export function errorMessage(error) {
  if (error.response?.data?.error) {
    return error.response.data.error
  }
  if (error.response) {
    return 'Something went wrong. Please try again.'
  }
  return 'Cannot reach the server. Check that the backend is running.'
}

export default api