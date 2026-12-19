// The login token is kept in localStorage so a page refresh doesn't log the user out.
const KEY = 'job-tracker-token'

export const getToken = () => localStorage.getItem(KEY)
export const saveToken = (token) => localStorage.setItem(KEY, token)
export const clearToken = () => localStorage.removeItem(KEY)
