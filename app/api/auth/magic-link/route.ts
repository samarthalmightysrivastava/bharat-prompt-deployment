import { NextRequest, NextResponse } from 'next/server'
import { authService } from '../../../../lib/auth-service'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email } = body
    
    // Validate request
    if (!email || !email.includes('@')) {
      return NextResponse.json(
        { success: false, message: 'Valid email is required' },
        { status: 400 }
      )
    }

    // Send magic link
    const sent = await authService.sendMagicLink(email)
    
    if (!sent) {
      return NextResponse.json(
        { success: false, message: 'Failed to send magic link' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Magic link sent to your email'
    })

  } catch (error) {
    console.error('Magic link API error:', error)
    return NextResponse.json(
      { success: false, message: 'Failed to send magic link' },
      { status: 500 }
    )
  }
}

// GET request to verify magic link token
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const token = searchParams.get('token')
    
    if (!token) {
      return NextResponse.redirect(new URL('/auth/error?message=Invalid magic link', request.url))
    }

    // Verify magic link
    const result = await authService.verifyMagicLink(token)
    
    if (!result.success) {
      return NextResponse.redirect(new URL('/auth/error?message=Invalid or expired magic link', request.url))
    }

    // Create response and set session cookie
    const response = NextResponse.redirect(new URL('/', request.url))
    
    if (result.session_token) {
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
    console.error('Magic link verify error:', error)
    return NextResponse.redirect(new URL('/auth/error?message=Magic link verification failed', request.url))
  }
}

// CORS headers for cross-origin requests
export async function OPTIONS() {
  return new Response(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  })
}