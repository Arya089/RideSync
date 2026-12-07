import { createContext } from 'react'
import type { Role, User } from '../types'

export interface RegisterInput {
  email: string
  password: string
  fullName: string
  phone: string
  role: Role
}

export interface AuthValue {
  user: User | null
  login: (email: string, password: string) => Promise<void>
  register: (input: RegisterInput) => Promise<void>
  logout: () => void
}

export const AuthContext = createContext<AuthValue | null>(null)
