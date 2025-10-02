import { NextRequest, NextResponse } from 'next/server'
import { authService } from '../../../../lib/auth-service'
import type { CreateUserRequest } from '../../../../types/enhanced-database'

export async function POST(request: NextRequest) {
  try {
    const body: CreateUserRequest = await request.json()
    
    // Validate request
    if (!body.email || !body.email.includes('@')) {
      return NextResponse.json(
        { success: false, message: 'Valid email is required' },
        { status: 400 }
      )
    }

    if (body.password && body.password.length < 6) {
      return NextResponse.json(
        { success: false, message: 'Password must be at least 6 characters' },
        { status: 400 }
      )
    }

    // Create user
    const result = await authService.createUser(body)
    
    return NextResponse.json(result, {
      status: result.success ? 201 : 400
    })

  } catch (error) {
    console.error('Register API error:', error)
    return NextResponse.json(
      { success: false, message: 'Registration failed' },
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