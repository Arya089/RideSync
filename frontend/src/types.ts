export type Role = 'DRIVER' | 'PASSENGER'
export type RideStatus = 'SCHEDULED' | 'STARTED' | 'COMPLETED' | 'CANCELLED'
export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED'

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

export interface Ride {
  id: number
  driverId: number
  driverName: string
  originName: string
  originLat: number
  originLng: number
  destinationName: string
  destLat: number
  destLng: number
  departureTime: string
  totalSeats: number
  availableSeats: number
  pricePerSeat: number
  status: RideStatus
}

export interface Booking {
  id: number
  rideId: number
  originName: string
  destinationName: string
  departureTime: string
  seats: number
  totalPrice: number
  status: BookingStatus
}
