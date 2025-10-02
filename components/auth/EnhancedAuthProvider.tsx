'use client'

import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import type { User, QuotaInfo } from '../../types/enhanced-database'

interface AuthContextType {
  user: User | null
  quota: QuotaInfo | null
  loading: boolean
  login: (email: string, password?: string, magicLink?: boolean) => Promise<{ success: boolean; message: string; requiresVerification?: boolean }>
  register: (email: string, fullName?: string, password?: string) => Promise<{ success: boolean; message: string; requiresVerification?: boolean }>
  logout: () => Promise<void>
  verifyOTP: (email: string, otpCode: string, type?: 'login' | 'verify_email') => Promise<{ success: boolean; message: string }>
  sendMagicLink: (email: string) => Promise<{ success: boolean; message: string }>
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

interface AuthProviderProps {
  children: ReactNode
}

export function EnhancedAuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null)
  const [quota, setQuota] = useState<QuotaInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [mounted, setMounted] = useState(false)

  // Ensure component is mounted before making API calls
  useEffect(() => {
    setMounted(true)
  }, [])

  // Fetch current user on load only after mounting
  useEffect(() => {
    if (mounted) {
      fetchUser()
    }
  }, [mounted])

  async function fetchUser() {
    try {
      const response = await fetch('/api/auth/me')
      const data = await response.json()

      if (data.success) {
        setUser(data.user)
        setQuota(data.quota)
      } else {
        setUser(null)
        setQuota(null)
      }
    } catch (error) {
      console.error('Fetch user error:', error)
      setUser(null)
      setQuota(null)
    } finally {
      setLoading(false)
    }
  }

  async function login(email: string, password?: string, magicLink: boolean = false) {
    try {
      if (magicLink) {
        const response = await fetch('/api/auth/magic-link', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email })
        })
        const data = await response.json()
        return {
          success: data.success,
          message: data.message,
          requiresVerification: true
        }
      }

      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      })

      const data = await response.json()

      if (data.success && !data.requires_verification) {
        setUser(data.user)
        await fetchUser() // Refresh to get quota
      }

      return {
        success: data.success,
        message: data.message,
        requiresVerification: data.requires_verification
      }

    } catch (error) {
      console.error('Login error:', error)
      return {
        success: false,
        message: 'Login failed. Please try again.'
      }
    }
  }

  async function register(email: string, fullName?: string, password?: string) {
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          email, 
          full_name: fullName, 
          password 
        })
      })

      const data = await response.json()
      
      return {
        success: data.success,
        message: data.message,
        requiresVerification: data.verification_required
      }

    } catch (error) {
      console.error('Register error:', error)
      return {
        success: false,
        message: 'Registration failed. Please try again.'
      }
    }
  }

  async function logout() {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
      })

      setUser(null)
      setQuota(null)

    } catch (error) {
      console.error('Logout error:', error)
    }
  }

  async function verifyOTP(email: string, otpCode: string, type: 'login' | 'verify_email' = 'login') {
    try {
      const response = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp_code: otpCode, type })
      })

      const data = await response.json()

      if (data.success && type === 'login') {
        await fetchUser() // Refresh user data
      }

      return {
        success: data.success,
        message: data.message
      }

    } catch (error) {
      console.error('Verify OTP error:', error)
      return {
        success: false,
        message: 'OTP verification failed. Please try again.'
      }
    }
  }

  async function sendMagicLink(email: string) {
    try {
      const response = await fetch('/api/auth/magic-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      })

      const data = await response.json()

      return {
        success: data.success,
        message: data.message
      }

    } catch (error) {
      console.error('Send magic link error:', error)
      return {
        success: false,
        message: 'Failed to send magic link. Please try again.'
      }
    }
  }

  async function refreshUser() {
    await fetchUser()
  }

  const value: AuthContextType = {
    user,
    quota,
    loading,
    login,
    register,
    logout,
    verifyOTP,
    sendMagicLink,
    refreshUser
  }

  // Prevent hydration mismatch by not rendering until mounted
  if (!mounted) {
    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useEnhancedAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useEnhancedAuth must be used within an EnhancedAuthProvider')
  }
  return context
}