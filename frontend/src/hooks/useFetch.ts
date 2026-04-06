import { useCallback, useEffect, useReducer } from 'react'

interface FetchState<T> {
  data: T | null
  loading: boolean
  error: string | null
}

type FetchAction<T> =
  | { type: 'LOADING' }
  | { type: 'SUCCESS'; payload: T }
  | { type: 'ERROR'; payload: string }

function fetchReducer<T>(state: FetchState<T>, action: FetchAction<T>): FetchState<T> {
  switch (action.type) {
    case 'LOADING':
      return { ...state, loading: true, error: null }
    case 'SUCCESS':
      return { data: action.payload, loading: false, error: null }
    case 'ERROR':
      return { ...state, loading: false, error: action.payload }
    default:
      return state
  }
}

export function useFetch<T>(
  fetcher: () => Promise<T>,
  deps: unknown[] = [],
) {
  const [state, dispatch] = useReducer(fetchReducer as (s: FetchState<T>, a: FetchAction<T>) => FetchState<T>, {
    data: null,
    loading: true,
    error: null,
  })

  const execute = useCallback(() => {
    dispatch({ type: 'LOADING' })
    fetcher()
      .then((data) => dispatch({ type: 'SUCCESS', payload: data }))
      .catch((err: unknown) => {
        const message = err instanceof Error ? err.message : 'An error occurred'
        dispatch({ type: 'ERROR', payload: message })
      })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  useEffect(() => {
    execute()
  }, [execute])

  return { data: state.data, loading: state.loading, error: state.error, refetch: execute }
}
