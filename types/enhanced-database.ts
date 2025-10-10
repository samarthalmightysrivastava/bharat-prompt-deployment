// Enhanced Database Types for PROMPTLIFY
// Corresponds to enhanced-database-schema.sql

export type PlanName = 'free' | 'basic' | 'pro' | 'power'
export type ChatType = 'prompt_generation' | 'conversation' | 'support'
export type OTPType = 'login' | 'verify_email' | 'reset_password'
export type Theme = 'light' | 'dark' | 'system'
export type EventType = 'login' | 'logout' | 'prompt_generated' | 'plan_upgraded' | 'email_verified' | 'password_reset'

// Main User interface (with email as primary key)
export interface User {
  id: string
  email: string
  password_hash?: string
  full_name?: string
  avatar_url?: string
  phone?: string
  email_verified: boolean
  email_verified_at?: string
  
  // Authentication metadata
  last_sign_in_at?: string
  sign_in_count: number
  
  // Plan and quota information
  plan: PlanName
  monthly_quota: number
  used_this_month: number
  quota_reset_date: string
  
  // New Normal/Epic quota system
  normal_quota: number
  epic_quota: number
  normal_used: number
  epic_used: number
  conversion_ratio: number  // 3 for Basic, 2 for Pro/Power
  mix_preference?: Record<string, any>  // Store user's preferred mix
  
  // Trial and bonuses
  trial_bonus_granted: boolean
  referral_code?: string
  referred_by?: string
  
  // Timestamps
  created_at: string
  updated_at: string
  
  // Status
  is_active: boolean
  is_banned: boolean
  banned_reason?: string
  banned_until?: string
}

// User session for managing active sessions
export interface UserSession {
  id: string
  user_email: string
  session_token: string
  device_info?: Record<string, any>
  ip_address?: string
  user_agent?: string
  expires_at: string
  created_at: string
  last_accessed_at: string
}

// Magic link for passwordless login
export interface MagicLink {
  id: string
  user_email: string
  token: string
  expires_at: string
  used_at?: string
  is_used: boolean
  created_at: string
}

// OTP token for verification and login
export interface OTPToken {
  id: string
  user_email: string
  otp_code: string
  otp_type: OTPType
  expires_at: string
  attempts: number
  max_attempts: number
  used_at?: string
  is_used: boolean
  created_at: string
}

// Chat history for storing user interactions
export interface ChatHistory {
  id: string
  user_email: string
  
  // Chat session information
  session_id: string
  chat_type: ChatType
  
  // Content
  user_input: string
  ai_response?: string
  
  // Prompt generation specific fields
  selected_language?: string
  selected_categories?: string[]
  generated_prompt?: string
  
  // Metadata
  tokens_used: number
  response_time_ms?: number
  model_used: string
  
  // Quality metrics
  user_rating?: number
  user_feedback?: string
  
  // Status
  is_saved: boolean
  is_shared: boolean
  share_url?: string
  
  // Timestamps
  created_at: string
  updated_at: string
}

// User preferences
export interface UserPreferences {
  user_email: string
  
  // Language preferences
  default_language: string
  preferred_categories?: string[]
  
  // UI preferences
  theme: Theme
  language_interface: string
  
  // Notification preferences
  email_notifications: boolean
  marketing_emails: boolean
  product_updates: boolean
  
  // Privacy preferences
  save_chat_history: boolean
  analytics_tracking: boolean
  
  // Timestamps
  created_at: string
  updated_at: string
}

// Prompt templates for saved/favorite prompts
export interface PromptTemplate {
  id: string
  user_email?: string
  
  // Template information
  template_name: string
  template_description?: string
  template_content: string
  
  // Categorization
  categories?: string[]
  language?: string
  
  // Usage tracking
  use_count: number
  last_used_at?: string
  
  // Sharing
  is_public: boolean
  is_featured: boolean
  
  // Timestamps
  created_at: string
  updated_at: string
}

// User analytics
export interface UserAnalytics {
  id: string
  user_email: string
  
  // Event tracking
  event_type: EventType
  event_data?: Record<string, any>
  
  // Session info
  session_id?: string
  ip_address?: string
  user_agent?: string
  
  // Timestamps
  created_at: string
}

// API Request/Response types
export interface CreateUserRequest {
  email: string
  full_name?: string
  password?: string
  referral_code?: string
}

export interface CreateUserResponse {
  success: boolean
  user_id?: string
  message: string
  verification_required?: boolean
}

export interface LoginRequest {
  email: string
  password?: string
  magic_link?: boolean
  otp_code?: string
}

export interface LoginResponse {
  success: boolean
  user?: User
  session_token?: string
  message: string
  requires_verification?: boolean
}

export interface BuildPromptRequest {
  user_email: string
  language: string
  categories: string[]
  user_text: string
}

export interface BuildPromptResponse {
  success: boolean
  final_prompt?: string
  quota_left: number
  plan: PlanName
  message?: string
  chat_id?: string
}

export interface QuotaInfo {
  plan: PlanName
  monthly_quota: number
  used_this_month: number
  remaining: number
  quota_reset_date: string
  can_generate: boolean
}

export interface ChatHistoryRequest {
  user_email: string
  limit?: number
  offset?: number
  chat_type?: ChatType
  session_id?: string
}

export interface ChatHistoryResponse {
  success: boolean
  chats: ChatHistory[]
  total_count: number
  has_more: boolean
}

// Constants
export const CATEGORIES = [
  'Business', 'Finance', 'Marketing', 'Sales', 'HR', 'Operations', 
  'Customer Support', 'Legal', 'Real-Estate', 'Healthcare', 'Education/Student', 
  'Teacher', 'Govt-Exam Prep', 'Developer (Coding)', 'Designer/Branding', 
  'E-commerce', 'Procurement', 'Manufacturing', 'Logistics', 'Research', 
  'Advice/Coaching', 'Astrology', 'Personal', 'Social Media/Creator', 
  'Image', 'Video'
] as const

export const LANGUAGES = [
  'Auto-detect', 'English', 'Hinglish', 'Hindi', 'Bengali', 'Telugu', 'Marathi', 
  'Tamil', 'Urdu', 'Gujarati', 'Kannada', 'Odia', 'Malayalam', 'Punjabi', 'Assamese'
] as const

export const PLANS = {
  free: { name: 'Free', quota: 15, price: 0, features: ['15 prompts/month', 'Basic templates', 'Email support'] },
  basic: { name: 'Basic', quota: 150, price: 49, features: ['150 prompts/month', 'Advanced templates', 'Chat history', 'Priority support'] },
  pro: { name: 'Pro', quota: 400, price: 79, features: ['400 prompts/month', 'Custom templates', 'Advanced analytics', 'API access'] },
  power: { name: 'Power', quota: 1200, price: 99, features: ['1200 prompts/month', 'Unlimited templates', 'Team collaboration', 'White-label'] }
} as const

export const DEFAULT_USER_PREFERENCES: Omit<UserPreferences, 'user_email' | 'created_at' | 'updated_at'> = {
  default_language: 'English',
  preferred_categories: ['Business', 'Marketing'],
  theme: 'light',
  language_interface: 'en',
  email_notifications: true,
  marketing_emails: false,
  product_updates: true,
  save_chat_history: true,
  analytics_tracking: true
}

// Utility functions for type validation
export const isValidPlanName = (plan: string): plan is PlanName => {
  return ['free', 'basic', 'pro', 'power'].includes(plan)
}

export const isValidChatType = (type: string): type is ChatType => {
  return ['prompt_generation', 'conversation', 'support'].includes(type)
}

export const isValidCategory = (category: string): category is typeof CATEGORIES[number] => {
  return CATEGORIES.includes(category as any)
}

export const isValidLanguage = (language: string): language is typeof LANGUAGES[number] => {
  return LANGUAGES.includes(language as any)
}