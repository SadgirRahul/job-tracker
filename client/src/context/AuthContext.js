import { createContext, useContext } from 'react'

export const AuthContext = createContext(null)

// Gives any component { user, login, register, logout }.
export const useAuth = () => useContext(AuthContext)
