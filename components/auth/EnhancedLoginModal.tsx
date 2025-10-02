'use client'

import { useState } from 'react'
import { useEnhancedAuth } from './EnhancedAuthProvider'

interface EnhancedLoginModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess?: () => void
}

type AuthMode = 'login' | 'register' | 'otp' | 'magic-link'

export function EnhancedLoginModal({ isOpen, onClose, onSuccess }: EnhancedLoginModalProps) {
  const { login, register, verifyOTP, sendMagicLink } = useEnhancedAuth()
  
  const [mode, setMode] = useState<AuthMode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [otpCode, setOtpCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [pendingEmail, setPendingEmail] = useState('')

  const resetForm = () => {
    setEmail('')
    setPassword('')
    setFullName('')
    setOtpCode('')
    setMessage('')
    setError('')
    setPendingEmail('')
    setMode('login')
  }

  const handleClose = () => {
    resetForm()
    onClose()
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setMessage('')

    try {
      if (mode === 'login') {
        const result = await login(email, password)
        
        if (result.success) {
          if (result.requiresVerification) {
            setMessage(result.message)
            setPendingEmail(email)
            setMode('otp')
          } else {
            setMessage('Login successful!')
            setTimeout(() => {
              handleClose()
              onSuccess?.()
            }, 1000)
          }
        } else {
          setError(result.message)
        }
      } else if (mode === 'register') {
        const result = await register(email, fullName, password)
        
        if (result.success) {
          setMessage(result.message)
          if (result.requiresVerification) {
            setPendingEmail(email)
            setMode('otp')
          } else {
            // Auto login for passwordless signup
            setTimeout(() => {
              handleClose()
              onSuccess?.()
            }, 1500)
          }
        } else {
          setError(result.message)
        }
      } else if (mode === 'otp') {
        const result = await verifyOTP(pendingEmail, otpCode, 'login')
        
        if (result.success) {
          setMessage('Login successful!')
          setTimeout(() => {
            handleClose()
            onSuccess?.()
          }, 1000)
        } else {
          setError(result.message)
        }
      } else if (mode === 'magic-link') {
        const result = await sendMagicLink(email)
        
        if (result.success) {
          setMessage(result.message)
        } else {
          setError(result.message)
        }
      }
    } catch (error) {
      setError('An unexpected error occurred')
    } finally {
      setLoading(false)
    }
  }

  const handleMagicLink = async () => {
    if (!email) {
      setError('Please enter your email first')
      return
    }

    setLoading(true)
    setError('')

    const result = await sendMagicLink(email)
    
    if (result.success) {
      setMessage(result.message)
      setMode('magic-link')
    } else {
      setError(result.message)
    }
    
    setLoading(false)
  }

  const handlePasswordlessLogin = async () => {
    if (!email) {
      setError('Please enter your email first')
      return
    }

    setLoading(true)
    setError('')

    const result = await login(email)
    
    if (result.success) {
      setMessage(result.message)
      setPendingEmail(email)
      setMode('otp')
    } else {
      setError(result.message)
    }
    
    setLoading(false)
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
        <div className="p-6">
          {/* Header */}
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-serif font-bold text-gray-900">
              {mode === 'login' && 'Welcome Back'}
              {mode === 'register' && 'Create Account'}
              {mode === 'otp' && 'Enter OTP Code'}
              {mode === 'magic-link' && 'Check Your Email'}
            </h2>
            <button
              onClick={handleClose}
              className="text-gray-500 hover:text-gray-700 text-2xl font-light"
              aria-label="Close"
            >
              ×
            </button>
          </div>

          {/* Messages */}
          {message && (
            <div className="mb-4 p-3 bg-green-50 border border-green-200 text-green-700 rounded-lg">
              {message}
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg">
              {error}
            </div>
          )}

          {/* Forms */}
          <form onSubmit={handleLogin} className="space-y-4">
            {(mode === 'login' || mode === 'register') && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter your email"
                    required
                  />
                </div>

                {mode === 'register' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Full Name (Optional)
                    </label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Enter your full name"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Password (Optional)
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter password or leave blank for OTP login"
                    minLength={6}
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Leave blank to receive a login code via email
                  </p>
                </div>
              </>
            )}

            {mode === 'otp' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  6-Digit Code
                </label>
                <input
                  type="text"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').substring(0, 6))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-center text-2xl font-mono"
                  placeholder="000000"
                  maxLength={6}
                  required
                />
                <p className="text-sm text-gray-600 mt-2">
                  We sent a 6-digit code to <strong>{pendingEmail}</strong>
                </p>
              </div>
            )}

            {mode === 'magic-link' && (
              <div className="text-center py-4">
                <div className="text-green-600 text-4xl mb-4">✉️</div>
                <p className="text-gray-700 mb-2">
                  We sent a magic link to <strong>{email}</strong>
                </p>
                <p className="text-sm text-gray-500">
                  Click the link in your email to sign in instantly.
                </p>
              </div>
            )}

            {/* Action Buttons */}
            {mode !== 'magic-link' && (
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Please wait...' : (
                  mode === 'login' ? 'Sign In' :
                  mode === 'register' ? 'Create Account' :
                  mode === 'otp' ? 'Verify Code' : 'Continue'
                )}
              </button>
            )}
          </form>

          {/* Alternative Options */}
          {(mode === 'login' || mode === 'register') && !loading && (
            <div className="mt-4 space-y-2">
              <button
                type="button"
                onClick={handlePasswordlessLogin}
                className="w-full text-blue-600 hover:text-blue-700 text-sm font-medium py-2"
              >
                Send OTP Code Instead
              </button>
              
              <button
                type="button"
                onClick={handleMagicLink}
                className="w-full text-blue-600 hover:text-blue-700 text-sm font-medium py-2"
              >
                Send Magic Link
              </button>
            </div>
          )}

          {mode === 'otp' && !loading && (
            <div className="mt-4 text-center">
              <button
                type="button"
                onClick={() => {
                  setPendingEmail('')
                  setMode('login')
                }}
                className="text-blue-600 hover:text-blue-700 text-sm font-medium"
              >
                ← Back to Login
              </button>
            </div>
          )}

          {/* Mode Toggle */}
          {(mode === 'login' || mode === 'register') && !loading && (
            <div className="mt-6 text-center text-sm text-gray-600">
              {mode === 'login' ? (
                <>
                  Don't have an account?{' '}
                  <button
                    type="button"
                    onClick={() => setMode('register')}
                    className="text-blue-600 hover:text-blue-700 font-medium"
                  >
                    Sign up
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => setMode('login')}
                    className="text-blue-600 hover:text-blue-700 font-medium"
                  >
                    Sign in
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}