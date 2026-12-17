import axios from 'axios'

// One shared axios instance for every API call.
// In development VITE_API_URL is empty, so calls go to /api and Vite proxies them to Express.
// In production, set VITE_API_URL to the deployed API, e.g. https://your-api.onrender.com/api
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
})

// TODO: add a request interceptor that attaches the JWT (Authorization: Bearer <token>)
// TODO: add a response interceptor that logs the user out on 401

export default api
