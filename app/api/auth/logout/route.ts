import { NextRequest, NextResponse } from 'next/server'
import { authService } from '../../../../lib/auth-service'

export async function POST(request: NextRequest) {
  try {
    // Get session token from cookie
    const session_token = request.cookies.get('session_token')?.value
    
    if (session_token) {
      // Invalidate session in database
      await authService.logout(session_token)
    }

    // Create response and clear session cookie
    const response = NextResponse.json({
      success: true,
      message: 'Logged out successfully'
    })

    // Clear session cookie
    response.cookies.set('session_token', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 0, // Expire immediately
      path: '/'
    })

    return response

  } catch (error) {
    console.error('Logout API error:', error)
    return NextResponse.json(
      { success: false, message: 'Logout failed' },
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