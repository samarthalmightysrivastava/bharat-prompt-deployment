'use client'

import { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'

function AuthErrorContent() {
  const searchParams = useSearchParams()
  const message = searchParams.get('message') || 'An authentication error occurred'

  return (
    <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8 text-center">
      <div className="text-red-500 text-6xl mb-6">⚠️</div>
      <h1 className="text-2xl font-bold text-gray-900 mb-3">Authentication Error</h1>
      <p className="text-gray-600 mb-6">{message}</p>
      <div className="space-y-3">
        <Link 
          href="/"
          className="block w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 transition-colors"
        >
          Go to Homepage
        </Link>
        <button
          onClick={() => window.history.back()}
          className="block w-full text-blue-600 hover:text-blue-700 py-3 px-4 border border-blue-600 rounded-lg hover:bg-blue-50 transition-colors"
        >
          Go Back
        </button>
      </div>
    </div>
  )
}

export default function AuthErrorPage() {

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <Suspense fallback={
        <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      }>
        <AuthErrorContent />
      </Suspense>
    </div>
  )
}