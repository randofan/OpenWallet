import React, {
  createContext,
  useContext,
  useEffect,
  useReducer,
  type Dispatch,
} from 'react'
import { api } from '../api/client'
import type { User } from '../types'

// ── State & Actions ──────────────────────────────────────────────────────────

interface AuthState {
  token: string | null
  user: User | null
  loading: boolean
}

type AuthAction =
  | { type: 'LOGIN'; payload: { token: string; user: User } }
  | { type: 'LOGOUT' }
  | { type: 'SET_USER'; payload: User }

function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case 'LOGIN':
      return {
        token: action.payload.token,
        user: action.payload.user,
        loading: false,
      }
    case 'LOGOUT':
      return { token: null, user: null, loading: false }
    case 'SET_USER':
      return { ...state, user: action.payload, loading: false }
    default:
      return state
  }
}

// ── Context ───────────────────────────────────────────────────────────────────

interface AuthContextValue {
  state: AuthState
  dispatch: Dispatch<AuthAction>
}

const AuthContext = createContext<AuthContextValue | null>(null)

// ── Provider ─────────────────────────────────────────────────────────────────

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(authReducer, {
    token: localStorage.getItem('token'),
    user: null,
    loading: true,
  })

  useEffect(() => {
    const storedToken = localStorage.getItem('token')
    if (!storedToken) {
      dispatch({ type: 'LOGOUT' })
      return
    }

    api
      .get<User>('/auth/me')
      .then((user) => {
        dispatch({ type: 'SET_USER', payload: user })
      })
      .catch(() => {
        localStorage.removeItem('token')
        dispatch({ type: 'LOGOUT' })
      })
  }, [])

  // Keep localStorage in sync with token state
  useEffect(() => {
    if (state.token) {
      localStorage.setItem('token', state.token)
    } else {
      localStorage.removeItem('token')
    }
  }, [state.token])

  return (
    <AuthContext.Provider value={{ state, dispatch }}>
      {children}
    </AuthContext.Provider>
  )
}

// ── Hook ─────────────────────────────────────────────────────────────────────

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
