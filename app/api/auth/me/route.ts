import { NextRequest, NextResponse } from 'next/server'
import { authService } from '../../../../lib/auth-service'

export async function GET(request: NextRequest) {
  try {
    // Get session token from cookie
    const session_token = request.cookies.get('session_token')?.value
    
    if (!session_token) {
      return NextResponse.json(
        { success: false, message: 'Not authenticated' },
        { status: 401 }
      )
    }

    // Verify session and get user
    const user = await authService.verifySession(session_token)
    
    if (!user) {
      // Clear invalid session cookie
      const response = NextResponse.json(
        { success: false, message: 'Invalid session' },
        { status: 401 }
      )

      response.cookies.set('session_token', '', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 0,
        path: '/'
      })

      return response
    }

    // Get user quota info
    const quota = await authService.getUserQuota(user.email)

    return NextResponse.json({
      success: true,
      user: {
        ...user,
        // Don't send password hash to client
        password_hash: undefined
      },
      quota
    })

  } catch (error) {
    console.error('Get user API error:', error)
    return NextResponse.json(
      { success: false, message: 'Failed to get user info' },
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
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  })
}