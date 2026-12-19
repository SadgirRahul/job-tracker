import axios from 'axios'
import { getToken } from '../utils/tokenStorage'

// One shared axios instance for every API call.
// In development VITE_API_URL is empty, so calls go to /api and Vite proxies them to Express.
// In production, set VITE_API_URL to the deployed API, e.g. https://your-api.onrender.com/api
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
})

// Send the login token, if there is one, with every request.
api.interceptors.request.use((config) => {
  const token = getToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// AuthProvider registers a function here that logs the user out.
let handleUnauthorized = () => {}
export function setUnauthorizedHandler(handler) {
  handleUnauthorized = handler
}

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Only a rejected token means the session ended. A wrong password on the
    // login page is also a 401, but that request is sent without a token.
    const sentToken = error.config?.headers?.Authorization
    if (error.response?.status === 401 && sentToken) handleUnauthorized()
    return Promise.reject(error)
  },
)

export default api
