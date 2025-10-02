import { NextRequest, NextResponse } from 'next/server'
import { authService } from '../../../../lib/auth-service'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, otp_code, type = 'login' } = body
    
    // Validate request
    if (!email || !otp_code) {
      return NextResponse.json(
        { success: false, message: 'Email and OTP code are required' },
        { status: 400 }
      )
    }

    if (otp_code.length !== 6 || !/^\d{6}$/.test(otp_code)) {
      return NextResponse.json(
        { success: false, message: 'OTP must be 6 digits' },
        { status: 400 }
      )
    }

    // Verify OTP
    const isValid = await authService.verifyOTP(email, otp_code, type)
    
    if (!isValid) {
      return NextResponse.json(
        { success: false, message: 'Invalid or expired OTP' },
        { status: 400 }
      )
    }

    // If login OTP, complete login process
    if (type === 'login') {
      const loginResult = await authService.login({ email, otp_code })
      
      const response = NextResponse.json(loginResult, {
        status: loginResult.success ? 200 : 400
      })

      if (loginResult.success && loginResult.session_token) {
        // Set session cookie
        response.cookies.set('session_token', loginResult.session_token, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
          maxAge: 7 * 24 * 60 * 60, // 7 days
          path: '/'
        })
      }

      return response
    }

    return NextResponse.json({
      success: true,
      message: type === 'verify_email' ? 'Email verified successfully' : 'OTP verified successfully'
    })

  } catch (error) {
    console.error('Verify OTP API error:', error)
    return NextResponse.json(
      { success: false, message: 'OTP verification failed' },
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