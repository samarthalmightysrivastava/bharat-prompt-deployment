import { NextRequest, NextResponse } from 'next/server'
import { authService } from '../../../lib/auth-service'
import { createServiceClient } from '../../../lib/supabase-server'
import type { ChatHistoryRequest, ChatHistoryResponse } from '../../../types/enhanced-database'

export async function GET(request: NextRequest) {
  try {
    // Get session token from cookie
    const session_token = request.cookies.get('session_token')?.value
    
    if (!session_token) {
      return NextResponse.json(
        { success: false, message: 'Authentication required' },
        { status: 401 }
      )
    }

    // Verify session and get user
    const user = await authService.verifySession(session_token)
    
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'Invalid session' },
        { status: 401 }
      )
    }

    // Get query parameters
    const { searchParams } = new URL(request.url)
    const limit = parseInt(searchParams.get('limit') || '20')
    const offset = parseInt(searchParams.get('offset') || '0')
    const chat_type = searchParams.get('chat_type') || undefined
    const session_id = searchParams.get('session_id') || undefined

    // Build query
    const supabase = createServiceClient()
    let query = supabase
      .from('chat_history')
      .select('*', { count: 'exact' })
      .eq('user_email', user.email)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    // Add filters if provided
    if (chat_type) {
      query = query.eq('chat_type', chat_type)
    }
    
    if (session_id) {
      query = query.eq('session_id', session_id)
    }

    const { data: chats, error, count } = await query

    if (error) {
      console.error('Chat history query error:', error)
      return NextResponse.json(
        { success: false, message: 'Failed to fetch chat history' },
        { status: 500 }
      )
    }

    const response: ChatHistoryResponse = {
      success: true,
      chats: chats || [],
      total_count: count || 0,
      has_more: (offset + limit) < (count || 0)
    }

    return NextResponse.json(response)

  } catch (error) {
    console.error('Chat history API error:', error)
    return NextResponse.json(
      { success: false, message: 'Failed to fetch chat history' },
      { status: 500 }
    )
  }
}

// POST to save new chat interaction
export async function POST(request: NextRequest) {
  try {
    // Get session token from cookie
    const session_token = request.cookies.get('session_token')?.value
    
    if (!session_token) {
      return NextResponse.json(
        { success: false, message: 'Authentication required' },
        { status: 401 }
      )
    }

    // Verify session and get user
    const user = await authService.verifySession(session_token)
    
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'Invalid session' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const {
      user_input,
      ai_response,
      selected_language,
      selected_categories,
      generated_prompt,
      tokens_used = 0,
      model_used = 'gpt-3.5-turbo'
    } = body

    // Validate required fields
    if (!user_input) {
      return NextResponse.json(
        { success: false, message: 'User input is required' },
        { status: 400 }
      )
    }

    // Save chat interaction using database function
    const supabase = createServiceClient()
    const { data: chat_id, error } = await supabase
      .rpc('save_chat_interaction', {
        p_user_email: user.email,
        p_user_input: user_input,
        p_ai_response: ai_response,
        p_selected_language: selected_language,
        p_selected_categories: selected_categories,
        p_generated_prompt: generated_prompt,
        p_tokens_used: tokens_used,
        p_model_used: model_used
      })

    if (error) {
      console.error('Save chat error:', error)
      return NextResponse.json(
        { success: false, message: 'Failed to save chat' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      chat_id,
      message: 'Chat saved successfully'
    })

  } catch (error) {
    console.error('Save chat API error:', error)
    return NextResponse.json(
      { success: false, message: 'Failed to save chat' },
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
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  })
}