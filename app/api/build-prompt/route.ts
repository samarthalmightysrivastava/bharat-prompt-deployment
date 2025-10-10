import { NextRequest, NextResponse } from 'next/server'
import { authService } from '../../../lib/auth-service'
import { generatePrompt } from '../../../lib/openai'
import { BuildPromptRequest, BuildPromptResponse } from '../../../types/database'

export async function POST(request: NextRequest) {
  try {
    const body: BuildPromptRequest = await request.json()
    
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

    // Get mode and convert flag
    const mode = body.mode || 'normal'
    const convert = body.convert || false

    // Get user from session (if logged in)
    let user = null
    let userEmail = 'anonymous@promptlify.com' // Default for anonymous users
    
    if (session_token) {
      user = await authService.verifySession(session_token)
      if (user) {
        userEmail = user.email
      }
    }

    // Handle quota checking for authenticated users with new Normal/Epic system
    if (user) {
      // For now, let's simulate the quota checking - this would be replaced with proper DB queries
      let normalRemaining = user.normal_quota - user.normal_used
      let epicRemaining = user.epic_quota - user.epic_used
      const conversionRatio = user.conversion_ratio || (user.plan === 'basic' ? 3 : 2)

      if (mode === 'epic') {
        // Check if user has Epic prompts remaining
        if (epicRemaining > 0) {
          // Use Epic quota directly
          // This would be handled by database update in auth service
        } else if (normalRemaining >= conversionRatio) {
          // Check if conversion is allowed
          if (convert) {
            // Convert Normal prompts to Epic
            normalRemaining -= conversionRatio
          } else {
            // Return conversion option
            return NextResponse.json({
              success: false,
              can_convert: true,
              convert_cost: conversionRatio,
              message: `You're out of Epic prompts. Convert ${conversionRatio} Normal prompts into 1 Epic for this run?`
            }, { status: 409 })
          }
        } else {
          // Need to upgrade
          return NextResponse.json({
            success: false,
            upgrade_url: '/pricing',
            message: 'You need more prompts. Please upgrade your plan.'
          }, { status: 402 })
        }
      } else {
        // Normal mode
        if (normalRemaining <= 0) {
          return NextResponse.json({
            success: false,
            upgrade_url: '/pricing',
            message: 'You need more prompts. Please upgrade your plan.'
          }, { status: 402 })
        }
      }
    } else {
      // Anonymous users - simple check (legacy system for now)
      const freeUsed = 0 // This would come from a simple counter
      if (freeUsed >= 15) {
        return NextResponse.json({
          success: false,
          message: 'Please sign up to continue generating prompts.',
          upgrade_url: '/pricing'
        }, { status: 402 })
      }
    }
    
    // Build prompt request for OpenAI
    const promptRequest: BuildPromptRequest & { mode: 'normal' | 'epic' } = {
      user_email: userEmail,
      language: body.language,
      categories: body.categories,
      user_text: body.user_text,
      mode: mode
    }

    // Generate the prompt using OpenAI
    const finalPrompt = await generatePrompt(promptRequest)

    // Update quota (this would be handled by auth service in real implementation)
    if (user) {
      if (mode === 'epic') {
        if (user.epic_quota - user.epic_used > 0) {
          // Decrement epic_used
          await authService.updateUserQuota(userEmail, 1, 'epic')
        } else {
          // Decrement normal_used by conversion ratio
          await authService.updateUserQuota(userEmail, promptRequest.mode === 'epic' ? 
            (user.conversion_ratio || 3) : 1, 'normal')
        }
      } else {
        await authService.updateUserQuota(userEmail, 1, 'normal')
      }

      // Get updated quotas
      const quotaInfo = await authService.getUserQuota(userEmail)
      const normalRemaining = quotaInfo ? (quotaInfo as any).normal_remaining || 0 : 0
      const epicRemaining = quotaInfo ? (quotaInfo as any).epic_remaining || 0 : 0

      // Log analytics event
      await authService.logEvent(userEmail, 'prompt_generated', {
        language: body.language,
        categories: body.categories,
        mode: mode,
        user_text: body.user_text.substring(0, 100)
      })

      return NextResponse.json({
        success: true,
        final_prompt: finalPrompt,
        plan: user.plan,
        normal_remaining: normalRemaining,
        epic_remaining: epicRemaining
      })
    } else {
      // Handle anonymous users
      return NextResponse.json({
        success: true,
        final_prompt: finalPrompt,
        plan: 'free' as any,
        normal_remaining: 14, // Placeholder
        epic_remaining: 0
      })
    }

  } catch (error) {
    console.error('Build prompt error:', error)
    
    // Check if it's an OpenAI API error
    if (error instanceof Error && error.message.includes('OpenAI API error')) {
      return NextResponse.json(
        { success: false, message: 'AI service temporarily unavailable. Please try again.' },
        { status: 503 }
      )
    }
    
    return NextResponse.json(
      { success: false, message: 'Internal server error' },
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