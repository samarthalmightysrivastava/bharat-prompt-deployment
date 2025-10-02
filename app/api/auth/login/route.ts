import { NextRequest, NextResponse } from 'next/server'
import { authService } from '../../../../lib/auth-service'
import type { LoginRequest } from '../../../../types/enhanced-database'

export async function POST(request: NextRequest) {
  try {
    const body: LoginRequest = await request.json()
    
    // Validate request
    if (!body.email || !body.email.includes('@')) {
      return NextResponse.json(
        { success: false, message: 'Valid email is required' },
        { status: 400 }
      )
    }

    // Attempt login
    const result = await authService.login(body)
    
    // Set session cookie if successful
    const response = NextResponse.json(result, {
      status: result.success ? 200 : 400
    })

    if (result.success && result.session_token) {
      // Set secure HTTP-only cookie
      response.cookies.set('session_token', result.session_token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60, // 7 days
        path: '/'
      })
    }

    return response

  } catch (error) {
    console.error('Login API error:', error)
    return NextResponse.json(
      { success: false, message: 'Login failed' },
      { status: 500 }
    )
  }
}

// CORS headers for cross-origin requests
export async function OPTIONS() {
  return new Response(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  })
}