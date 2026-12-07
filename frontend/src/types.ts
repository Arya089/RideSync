export type Role = 'DRIVER' | 'PASSENGER'

export interface AuthResponse {
  token: string
  tokenType: string
  userId: number
  email: string
  fullName: string
  role: Role
}

export interface User {
  userId: number
  email: string
  fullName: string
  role: Role
}
