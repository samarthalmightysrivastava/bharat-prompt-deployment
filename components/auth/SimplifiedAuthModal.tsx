'use client'

import { useState } from 'react'
import { useEnhancedAuth } from './EnhancedAuthProvider'

interface SimplifiedAuthModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess?: () => void
}

type AuthMode = 'email-input' | 'magic-link-sent'

export function SimplifiedAuthModal({ isOpen, onClose, onSuccess }: SimplifiedAuthModalProps) {
  const { sendMagicLink, register } = useEnhancedAuth()
  
  const [mode, setMode] = useState<AuthMode>('email-input')
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const resetForm = () => {
    setEmail('')
    setMessage('')
    setError('')
    setMode('email-input')
  }

  const handleClose = () => {
    resetForm()
    onClose()
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setMessage('')

    try {
      // Send magic link directly - user registration will happen after they click the link
      const result = await sendMagicLink(email)
      
      if (result.success) {
        setMessage('Magic link sent! Check your email to sign in.')
        setMode('magic-link-sent')
      } else {
        setError(result.message || 'Failed to send magic link. Please try again.')
      }
    } catch (error) {
      setError('An unexpected error occurred. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
        <div className="p-6">
          {/* Header */}
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-serif font-bold text-gray-900">
              {mode === 'email-input' ? 'Sign In / Sign Up' : 'Check Your Email'}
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

          {/* Email Input Form */}
          {mode === 'email-input' && (
            <form onSubmit={handleSubmit} className="space-y-4">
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

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <p className="text-sm text-blue-800">
                  <strong>🪄 Magic Link Sign-In</strong>
                </p>
                <p className="text-xs text-blue-600 mt-1">
                  We'll send a secure link to your email. No passwords needed!
                </p>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
              >
                {loading ? 'Sending Magic Link...' : 'Send Magic Link'}
              </button>
            </form>
          )}

          {/* Magic Link Sent Confirmation */}
          {mode === 'magic-link-sent' && (
            <div className="text-center py-4">
              <div className="text-green-600 text-5xl mb-4">📧</div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Magic Link Sent!
              </h3>
              <p className="text-gray-700 mb-4">
                We sent a secure sign-in link to:
              </p>
              <p className="text-blue-600 font-medium mb-4 break-all">
                {email}
              </p>
              <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-left">
                <p className="text-sm text-green-800">
                  <strong>Next steps:</strong>
                </p>
                <ul className="text-xs text-green-700 mt-1 space-y-1">
                  <li>• Check your email inbox</li>
                  <li>• Look for "Bharat Prompt Login Link"</li>
                  <li>• Click the link to sign in instantly</li>
                  <li>• Link expires in 15 minutes</li>
                </ul>
              </div>
              
              <button
                type="button"
                onClick={() => setMode('email-input')}
                className="mt-4 text-blue-600 hover:text-blue-700 text-sm font-medium"
              >
                ← Send to different email
              </button>
            </div>
          )}

          {/* Footer Info */}
          <div className="mt-6 text-center">
            <p className="text-xs text-gray-500">
              New users will be registered automatically after clicking the magic link.<br/>
              We'll collect your details after sign-in.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}