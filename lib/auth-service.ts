// Enhanced Authentication Service
// Custom authentication using our database schema

import { createHash, randomBytes } from 'crypto'
import { createServiceClient } from './supabase-server'
import { emailService } from './email-service'
import type { 
  User, 
  CreateUserRequest, 
  CreateUserResponse,
  LoginRequest, 
  LoginResponse,
  MagicLink,
  OTPToken,
  UserSession,
  QuotaInfo
} from '../types/enhanced-database'

export class AuthService {
  private supabase = createServiceClient()

  // Hash password using crypto
  private hashPassword(password: string, salt: string = ''): string {
    if (!salt) {
      salt = randomBytes(32).toString('hex')
    }
    const hash = createHash('sha256').update(password + salt).digest('hex')
    return `${salt}:${hash}`
  }

  // Verify password
  private verifyPassword(password: string, hashedPassword: string): boolean {
    const [salt, hash] = hashedPassword.split(':')
    const testHash = createHash('sha256').update(password + salt).digest('hex')
    return hash === testHash
  }

  // Generate secure token
  private generateToken(length: number = 32): string {
    return randomBytes(length).toString('hex')
  }

  // Generate OTP code
  private generateOTP(): string {
    return Math.floor(100000 + Math.random() * 900000).toString()
  }

  // Create new user
  async createUser(request: CreateUserRequest): Promise<CreateUserResponse> {
    try {
      const { email, full_name, password, referral_code } = request

      // Check if user already exists
      const { data: existingUser } = await this.supabase
        .from('users')
        .select('email')
        .eq('email', email)
        .single()

      if (existingUser) {
        return {
          success: false,
          message: 'User with this email already exists'
        }
      }

      // Hash password if provided
      let password_hash: string | undefined
      if (password) {
        password_hash = this.hashPassword(password)
      }

      // Create user directly in the users table
      const { data, error } = await this.supabase
        .from('users')
        .insert({
          email: email,
          full_name: full_name || null,
          password_hash: password_hash || null,
          email_verified: password ? false : true, // Auto-verify for magic link users
          plan: 'free',
          monthly_quota: 15,
          used_this_month: 0,
          is_active: true,
          referred_by: referral_code || null
        })
        .select()
        .single()

      if (error) {
        console.error('Create user error:', error)
        return {
          success: false,
          message: error.message.includes('duplicate') ? 'User with this email already exists' : 'Failed to create user account'
        }
      }

      // Send verification email if password-based signup
      if (password) {
        await this.sendVerificationEmail(email)
      }

      return {
        success: true,
        user_id: data,
        message: 'Account created successfully',
        verification_required: !!password
      }

    } catch (error) {
      console.error('Create user error:', error)
      return {
        success: false,
        message: 'An unexpected error occurred'
      }
    }
  }

  // Login with email/password or magic link
  async login(request: LoginRequest): Promise<LoginResponse> {
    try {
      const { email, password, magic_link, otp_code } = request

      // Get user
      const { data: user, error: userError } = await this.supabase
        .from('users')
        .select('*')
        .eq('email', email)
        .single()

      if (userError || !user) {
        return {
          success: false,
          message: 'Invalid email or password'
        }
      }

      // Check if user is active
      if (!user.is_active || user.is_banned) {
        return {
          success: false,
          message: 'Account is disabled or banned'
        }
      }

      // Handle different login methods
      if (password && user.password_hash) {
        // Password login
        if (!this.verifyPassword(password, user.password_hash)) {
          return {
            success: false,
            message: 'Invalid email or password'
          }
        }
      } else if (magic_link) {
        // Magic link login - send magic link
        await this.sendMagicLink(email)
        return {
          success: true,
          message: 'Magic link sent to your email',
          requires_verification: true
        }
      } else if (otp_code) {
        // OTP login
        const otpValid = await this.verifyOTP(email, otp_code, 'login')
        if (!otpValid) {
          return {
            success: false,
            message: 'Invalid or expired OTP code'
          }
        }
      } else {
        // Send OTP for passwordless login
        await this.sendOTP(email, 'login')
        return {
          success: true,
          message: 'OTP sent to your email',
          requires_verification: true
        }
      }

      // Create session
      const session_token = this.generateToken(64)
      const expires_at = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days

      await this.supabase
        .from('user_sessions')
        .insert({
          user_email: email,
          session_token,
          expires_at: expires_at.toISOString()
        })

      // Update login stats
      await this.supabase
        .from('users')
        .update({
          last_sign_in_at: new Date().toISOString(),
          sign_in_count: user.sign_in_count + 1
        })
        .eq('email', email)

      // Log analytics event
      await this.logEvent(email, 'login', { method: password ? 'password' : 'otp' })

      return {
        success: true,
        user: user as User,
        session_token,
        message: 'Login successful'
      }

    } catch (error) {
      console.error('Login error:', error)
      return {
        success: false,
        message: 'Login failed. Please try again.'
      }
    }
  }

  // Send magic link
  async sendMagicLink(email: string): Promise<boolean> {
    try {
      const token = this.generateToken(64)
      const expires_at = new Date(Date.now() + 15 * 60 * 1000) // 15 minutes

      // Store magic link in database
      await this.supabase
        .from('magic_links')
        .insert({
          email: email,
          token,
          expires_at: expires_at.toISOString()
        })

      // Send magic link email
      const emailSent = await emailService.sendMagicLink(email, token)
      
      if (!emailSent) {
        console.error('Failed to send magic link email')
        // Still return true as the token is stored, user can manually access
      }
      
      return true
    } catch (error) {
      console.error('Send magic link error:', error)
      return false
    }
  }

  // Send OTP
  async sendOTP(email: string, type: 'login' | 'verify_email' | 'reset_password' = 'login'): Promise<boolean> {
    try {
      const otp_code = this.generateOTP()
      const expires_at = new Date(Date.now() + 10 * 60 * 1000) // 10 minutes

      // Store OTP in database
      await this.supabase
        .from('otp_tokens')
        .insert({
          email: email,
          token: otp_code,
          purpose: type,
          expires_at: expires_at.toISOString()
        })

      // Send OTP email
      const emailSent = await emailService.sendOTP(email, otp_code)
      
      if (!emailSent) {
        console.error('Failed to send OTP email')
        // Still return true as the token is stored
      }
      
      return true
    } catch (error) {
      console.error('Send OTP error:', error)
      return false
    }
  }

  // Verify OTP
  async verifyOTP(email: string, otp_code: string, type: 'login' | 'verify_email' | 'reset_password'): Promise<boolean> {
    try {
      // Get OTP record
      const { data: otpRecord } = await this.supabase
        .from('otp_tokens')
        .select('*')
        .eq('email', email)
        .eq('token', otp_code)
        .eq('purpose', type)
        .eq('used', false)
        .gte('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false })
        .limit(1)
        .single()

      if (!otpRecord) {
        return false
      }

      // Mark as used
      await this.supabase
        .from('otp_tokens')
        .update({
          used: true,
          used_at: new Date().toISOString()
        })
        .eq('id', otpRecord.id)

      // If email verification, update user
      if (type === 'verify_email') {
        await this.supabase
          .rpc('verify_user_email', { p_email: email })
      }

      return true
    } catch (error) {
      console.error('Verify OTP error:', error)
      return false
    }
  }

  // Verify magic link
  async verifyMagicLink(token: string): Promise<{ success: boolean; user?: User; session_token?: string }> {
    try {
      // Get magic link record
      const { data: linkRecord } = await this.supabase
        .from('magic_links')
        .select('*')
        .eq('token', token)
        .eq('used', false)
        .gte('expires_at', new Date().toISOString())
        .single()

      if (!linkRecord) {
        return { success: false }
      }

      // Mark link as used
      await this.supabase
        .from('magic_links')
        .update({
          used: true,
          used_at: new Date().toISOString()
        })
        .eq('id', linkRecord.id)

      // Get user
      const { data: user } = await this.supabase
        .from('users')
        .select('*')
        .eq('email', linkRecord.email)
        .single()

      if (!user) {
        return { success: false }
      }

      // Create session
      const session_token = this.generateToken(64)
      const expires_at = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days

      await this.supabase
        .from('user_sessions')
        .insert({
          user_id: user.id,
          session_token,
          expires_at: expires_at.toISOString()
        })

      return {
        success: true,
        user: user as User,
        session_token
      }

    } catch (error) {
      console.error('Verify magic link error:', error)
      return { success: false }
    }
  }

  // Verify session token
  async verifySession(session_token: string): Promise<User | null> {
    try {
      const { data: session } = await this.supabase
        .from('user_sessions')
        .select('user_email')
        .eq('session_token', session_token)
        .gte('expires_at', new Date().toISOString())
        .single()

      if (!session) {
        return null
      }

      // Get user
      const { data: user } = await this.supabase
        .from('users')
        .select('*')
        .eq('email', session.user_email)
        .eq('is_active', true)
        .single()

      return user as User || null
    } catch (error) {
      console.error('Verify session error:', error)
      return null
    }
  }

  // Send verification email
  async sendVerificationEmail(email: string): Promise<boolean> {
    return this.sendOTP(email, 'verify_email')
  }

  // Get user quota info
  async getUserQuota(email: string): Promise<QuotaInfo | null> {
    try {
      const { data } = await this.supabase
        .rpc('check_user_quota', { p_email: email })

      return data as QuotaInfo
    } catch (error) {
      console.error('Get user quota error:', error)
      return null
    }
  }

  // Update user quota (legacy method - maintains backward compatibility)
  async updateUserQuotaLegacy(email: string, tokens_used: number = 1): Promise<boolean> {
    try {
      const { data } = await this.supabase
        .rpc('update_user_quota', { 
          p_email: email,
          p_tokens_used: tokens_used
        })

      return data === true
    } catch (error) {
      console.error('Update user quota error:', error)
      return false
    }
  }

  // Update user quota for Normal/Epic system
  async updateUserQuota(email: string, prompts_used: number = 1, mode: 'normal' | 'epic' = 'normal'): Promise<boolean> {
    try {
      // For now, use the existing quota system as fallback
      // This would be replaced with new database schema and stored procedures
      const { data } = await this.supabase
        .rpc('update_user_quota', { 
          p_email: email,
          p_tokens_used: prompts_used
        })

      return data === true
    } catch (error) {
      console.error('Update user quota error:', error)
      return false
    }
  }

  // Log analytics event
  async logEvent(
    user_email: string, 
    event_type: string, 
    event_data?: Record<string, any>,
    session_id?: string
  ): Promise<void> {
    try {
      await this.supabase
        .from('user_analytics')
        .insert({
          user_email,
          event_type,
          event_data,
          session_id
        })
    } catch (error) {
      console.error('Log event error:', error)
    }
  }

  // Logout (invalidate session)
  async logout(session_token: string): Promise<boolean> {
    try {
      await this.supabase
        .from('user_sessions')
        .delete()
        .eq('session_token', session_token)

      return true
    } catch (error) {
      console.error('Logout error:', error)
      return false
    }
  }
}

export const authService = new AuthService()