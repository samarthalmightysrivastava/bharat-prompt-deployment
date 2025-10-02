'use client'

import { useEffect, useState, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'

function MagicLinkContent() {
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')
  const [message, setMessage] = useState('')
  const searchParams = useSearchParams()
  const router = useRouter()
  const token = searchParams.get('token')

  useEffect(() => {
    if (!token) {
      setStatus('error')
      setMessage('Invalid magic link - missing token')
      return
    }

    // The magic link verification is handled by the API route
    // If we reach this page, check if we were redirected from a successful verification
    const urlParams = new URLSearchParams(window.location.search)
    if (urlParams.get('success') === 'true') {
      setStatus('success')
      setMessage('Successfully signed in!')
      // Redirect to home after a short delay
      setTimeout(() => {
        router.push('/')
      }, 2000)
    } else {
      // Make a request to verify the token
      verifyToken(token)
    }
  }, [token, router])

  async function verifyToken(token: string) {
    try {
      const response = await fetch(`/api/auth/magic-link?token=${token}`)
      
      if (response.redirected) {
        // Successfully verified and redirected
        window.location.href = response.url
        return
      }

      const data = await response.json()
      
      if (data.success) {
        setStatus('success')
        setMessage('Successfully signed in!')
        setTimeout(() => {
          router.push('/')
        }, 2000)
      } else {
        setStatus('error')
        setMessage(data.message || 'Invalid or expired magic link')
      }
    } catch (error) {
      console.error('Magic link verification error:', error)
      setStatus('error')
      setMessage('Failed to verify magic link')
    }
  }

  return (
      <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8 text-center">
        
        {status === 'loading' && (
          <>
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <h1 className="text-xl font-semibold text-gray-900 mb-2">
              Verifying Magic Link
            </h1>
            <p className="text-gray-600">
              Please wait while we sign you in...
            </p>
          </>
        )}

        {status === 'success' && (
          <>
            <div className="text-green-500 text-5xl mb-4">✓</div>
            <h1 className="text-xl font-semibold text-gray-900 mb-2">
              Sign In Successful!
            </h1>
            <p className="text-gray-600 mb-4">
              {message}
            </p>
            <p className="text-sm text-gray-500">
              Redirecting you to the dashboard...
            </p>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="text-red-500 text-5xl mb-4">✗</div>
            <h1 className="text-xl font-semibold text-gray-900 mb-2">
              Sign In Failed
            </h1>
            <p className="text-gray-600 mb-6">
              {message}
            </p>
            <div className="space-y-3">
              <Link 
                href="/"
                className="block w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors"
              >
                Go to Homepage
              </Link>
              <button
                onClick={() => window.location.reload()}
                className="block w-full text-blue-600 hover:text-blue-700 py-2 px-4 border border-blue-600 rounded-lg hover:bg-blue-50 transition-colors"
              >
                Try Again
              </button>
            </div>
          </>
        )}
        
        <div className="mt-8 pt-6 border-t border-gray-200">
          <p className="text-xs text-gray-500">
            Having trouble? Contact our{' '}
            <Link href="/support" className="text-blue-600 hover:underline">
              support team
            </Link>
          </p>
        </div>
      </div>
  )
}

export default function MagicLinkPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <Suspense fallback={
        <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      }>
        <MagicLinkContent />
      </Suspense>
    </div>
  )
}