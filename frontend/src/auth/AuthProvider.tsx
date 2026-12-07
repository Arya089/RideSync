import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, tokenStore, UNAUTHORIZED_EVENT } from '../api/client'
import type { AuthResponse, User } from '../types'
import { AuthContext, type AuthValue, type RegisterInput } from './AuthContext'

const USER_KEY = 'ridesync_user'

function loadUser(): User | null {
  try {
    const raw = localStorage.getItem(USER_KEY)
    return raw && tokenStore.get() ? (JSON.parse(raw) as User) : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(loadUser)

  useEffect(() => {
    const onUnauthorized = () => {
      localStorage.removeItem(USER_KEY)
      setUser(null)
    }
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized)
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized)
  }, [])

  const accept = useCallback((res: AuthResponse) => {
    tokenStore.set(res.token)
    const next: User = { userId: res.userId, email: res.email, fullName: res.fullName, role: res.role }
    localStorage.setItem(USER_KEY, JSON.stringify(next))
    setUser(next)
  }, [])

  const login = useCallback(
    async (email: string, password: string) => {
      accept(await api<AuthResponse>('/api/auth/login', { method: 'POST', body: { email, password } }))
    },
    [accept],
  )

  const register = useCallback(
    async (input: RegisterInput) => {
      accept(await api<AuthResponse>('/api/auth/register', { method: 'POST', body: input }))
    },
    [accept],
  )

  const logout = useCallback(() => {
    tokenStore.clear()
    localStorage.removeItem(USER_KEY)
    setUser(null)
  }, [])

  const value = useMemo<AuthValue>(
    () => ({ user, login, register, logout }),
    [user, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
