import { NextRequest, NextResponse } from 'next/server'
import { authService } from '../../../lib/auth-service'
import { generatePrompt } from '../../../lib/openai'
import { BuildPromptRequest, BuildPromptResponse } from '../../../types/enhanced-database'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    // Get session token from cookie
    const session_token = request.cookies.get('session_token')?.value
    
    // Validate request
    if (!body.language || !body.categories || !body.user_text) {
      return NextResponse.json(
        { success: false, message: 'Missing required fields: language, categories, user_text' },
        { status: 400 }
      )
    }

    if (!Array.isArray(body.categories) || body.categories.length === 0) {
      return NextResponse.json(
        { success: false, message: 'Categories must be a non-empty array' },
        { status: 400 }
      )
    }

    if (body.user_text.trim().length < 5) {
      return NextResponse.json(
        { success: false, message: 'User text must be at least 5 characters' },
        { status: 400 }
      )
    }

    // Get user from session (if logged in)
    let user = null
    let userEmail = 'anonymous@bharatprompt.com' // Default for anonymous users
    
    if (session_token) {
      user = await authService.verifySession(session_token)
      if (user) {
        userEmail = user.email
      }
    }

    // Check quota for authenticated users
    if (user) {
      const quotaInfo = await authService.getUserQuota(userEmail)
      if (quotaInfo && !quotaInfo.can_generate) {
        return NextResponse.json(
          { 
            success: false, 
            message: 'Monthly quota exceeded. Please upgrade your plan.',
            quota_left: 0,
            plan: quotaInfo.plan
          },
          { status: 429 }
        )
      }
    }
    
    // Build prompt request for OpenAI
    const promptRequest: BuildPromptRequest = {
      user_email: userEmail,
      language: body.language,
      categories: body.categories,
      user_text: body.user_text
    }

    // Generate the prompt using OpenAI
    const finalPrompt = await generatePrompt(promptRequest)

    // Update quota for authenticated users
    let quotaLeft = 15 // Default for anonymous
    let plan = 'free'
    
    if (user) {
      await authService.updateUserQuota(userEmail, 1)
      const updatedQuota = await authService.getUserQuota(userEmail)
      if (updatedQuota) {
        quotaLeft = updatedQuota.remaining
        plan = updatedQuota.plan
      }

      // Save chat history
      await authService.logEvent(userEmail, 'prompt_generated', {
        language: body.language,
        categories: body.categories,
        user_text: body.user_text.substring(0, 100) // First 100 chars for privacy
      })
    }

    // Build response
    const response: BuildPromptResponse = {
      success: true,
      final_prompt: finalPrompt,
      quota_left: quotaLeft,
      plan: plan as any
    }

    return NextResponse.json(response)

  } catch (error) {
    console.error('Build prompt error:', error)
    
    // Check if it's an OpenAI API error
    if (error instanceof Error && error.message.includes('OpenAI API error')) {
      return NextResponse.json(
        { error: 'AI service temporarily unavailable. Please try again.' },
        { status: 503 }
      )
    }
    
    return NextResponse.json(
      { error: 'Internal server error' },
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