import { useEffect, useState } from 'react'
import { api } from './client'

interface Result<T> {
  path: string
  version: number
  data: T | null
  error: string
}

/**
 * Loads a GET endpoint. Pass null to skip the request. Bump `version` to reload.
 * Data from the previous request to the same path stays visible while reloading.
 */
export function useApi<T>(path: string | null, version = 0) {
  const [result, setResult] = useState<Result<T> | null>(null)

  useEffect(() => {
    if (path === null) {
      return undefined
    }
    let cancelled = false
    api<T>(path)
      .then((data) => {
        if (!cancelled) {
          setResult({ path, version, data, error: '' })
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          const error = err instanceof Error ? err.message : 'Request failed'
          setResult({ path, version, data: null, error })
        }
      })
    return () => {
      cancelled = true
    }
  }, [path, version])

  const samePath = result !== null && result.path === path ? result : null
  return {
    data: samePath ? samePath.data : null,
    error: samePath ? samePath.error : '',
    loading: path !== null && (samePath === null || samePath.version !== version),
  }
}
