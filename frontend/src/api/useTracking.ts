import { useCallback, useEffect, useRef, useState } from 'react'
import { tokenStore } from './client'

export interface Position {
  lat: number
  lng: number
  ts: number
}

export type TrackingStatus = 'idle' | 'connecting' | 'connected' | 'closed'

interface State {
  session: number
  status: 'connected' | 'closed'
  position: Position | null
  notice: string
}

interface ServerMessage {
  lat?: number
  lng?: number
  ts?: number
  error?: string
}

/**
 * Opens a WebSocket to /ws/location/{rideId} while session is above zero.
 * Bump `session` to open a fresh connection, set it to 0 to disconnect.
 */
export function useTracking(rideId: string | undefined, session: number) {
  const [state, setState] = useState<State | null>(null)
  const socketRef = useRef<WebSocket | null>(null)

  useEffect(() => {
    if (!rideId || session === 0) {
      return undefined
    }
    const scheme = window.location.protocol === 'https:' ? 'wss' : 'ws'
    const token = encodeURIComponent(tokenStore.get() ?? '')
    const ws = new WebSocket(
      scheme + '://' + window.location.host + '/ws/location/' + rideId + '?token=' + token,
    )
    socketRef.current = ws

    const keep = (prev: State | null) => (prev !== null && prev.session === session ? prev : null)

    ws.onopen = () => setState({ session, status: 'connected', position: null, notice: '' })
    ws.onmessage = (event) => {
      let data: ServerMessage
      try {
        data = JSON.parse(String(event.data)) as ServerMessage
      } catch {
        return
      }
      if (data.error) {
        const notice = data.error
        setState((prev) => ({
          session,
          status: 'connected',
          position: keep(prev)?.position ?? null,
          notice,
        }))
      } else if (typeof data.lat === 'number' && typeof data.lng === 'number') {
        const position: Position = { lat: data.lat, lng: data.lng, ts: data.ts ?? Date.now() }
        setState({ session, status: 'connected', position, notice: '' })
      }
    }
    ws.onclose = () =>
      setState((prev) => ({
        session,
        status: 'closed',
        position: keep(prev)?.position ?? null,
        notice: keep(prev)?.notice ?? '',
      }))

    return () => {
      ws.onopen = null
      ws.onmessage = null
      ws.onclose = null
      ws.close()
      socketRef.current = null
    }
  }, [rideId, session])

  const send = useCallback((text: string): boolean => {
    const ws = socketRef.current
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(text)
      return true
    }
    return false
  }, [])

  const current = state !== null && state.session === session ? state : null
  const status: TrackingStatus = session === 0 ? 'idle' : current ? current.status : 'connecting'
  return {
    status,
    position: current ? current.position : null,
    notice: current ? current.notice : '',
    send,
  }
}
