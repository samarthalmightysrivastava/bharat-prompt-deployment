/**
 * Email Service for Bharat Prompt Authentication
 * Supports multiple email providers and fallback to console logging
 */

interface EmailTemplate {
  subject: string;
  html: string;
  text: string;
}

interface EmailOptions {
  to: string;
  subject: string;
  html?: string;
  text?: string;
}

class EmailService {
  private provider: 'console' | 'resend' | 'smtp' = 'console';
  private apiKey?: string;
  private baseUrl: string;

  constructor() {
    // Determine which email service to use based on environment variables
    if (process.env.RESEND_API_KEY) {
      this.provider = 'resend';
      this.apiKey = process.env.RESEND_API_KEY;
    } else if (process.env.SMTP_HOST && process.env.SMTP_USER) {
      this.provider = 'smtp';
    } else {
      this.provider = 'console';
    }

    this.baseUrl = process.env.NEXTAUTH_URL || process.env.APP_BASE_URL || 'http://localhost:3000';
  }

  // Generate magic link email template
  generateMagicLinkEmail(email: string, token: string): EmailTemplate {
    const magicLink = `${this.baseUrl}/api/auth/magic-link?token=${token}`;
    
    return {
      subject: '🔐 Your Bharat Prompt Login Link',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Bharat Prompt Login</title>
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #2D4BF0; margin: 0;">Bharat <span style="color: #FF7A00;">Prompt</span></h1>
            <p style="color: #666; margin: 5px 0;">Premium Multilingual Prompt Generator</p>
          </div>
          
          <div style="background: #f9f9f9; padding: 30px; border-radius: 8px; margin: 20px 0;">
            <h2 style="margin-top: 0; color: #333;">🔐 Your Login Link is Ready!</h2>
            <p>Hello! Click the button below to securely log into your Bharat Prompt account:</p>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${magicLink}" style="background: #2D4BF0; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold;">
                🚀 Login to Bharat Prompt
              </a>
            </div>
            
            <p style="font-size: 14px; color: #666;">
              <strong>Security note:</strong> This link will expire in 15 minutes for your security.
            </p>
            
            <p style="font-size: 14px; color: #666;">
              If the button doesn't work, copy and paste this link:<br>
              <a href="${magicLink}" style="color: #2D4BF0; word-break: break-all;">${magicLink}</a>
            </p>
          </div>
          
          <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee;">
            <p style="font-size: 12px; color: #999;">
              This email was sent to ${email}. If you didn't request this login link, you can safely ignore this email.
            </p>
            <p style="font-size: 12px; color: #999;">
              © 2024 Bharat Prompt. Made with ❤️ in India.
            </p>
          </div>
        </body>
        </html>
      `,
      text: `
🔐 Bharat Prompt Login Link

Hello! Here's your secure login link for Bharat Prompt:

${magicLink}

This link will expire in 15 minutes for your security.

If you didn't request this login link, you can safely ignore this email.

---
Bharat Prompt - Premium Multilingual Prompt Generator
© 2024 Made with ❤️ in India
      `
    };
  }

  // Generate OTP email template
  generateOTPEmail(email: string, otpCode: string): EmailTemplate {
    return {
      subject: '🔢 Your Bharat Prompt Verification Code',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Bharat Prompt OTP</title>
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #2D4BF0; margin: 0;">Bharat <span style="color: #FF7A00;">Prompt</span></h1>
            <p style="color: #666; margin: 5px 0;">Premium Multilingual Prompt Generator</p>
          </div>
          
          <div style="background: #f9f9f9; padding: 30px; border-radius: 8px; margin: 20px 0;">
            <h2 style="margin-top: 0; color: #333;">🔢 Your Verification Code</h2>
            <p>Enter this code to complete your login:</p>
            
            <div style="text-align: center; margin: 30px 0;">
              <div style="background: white; padding: 20px; border-radius: 8px; font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #2D4BF0; border: 2px solid #2D4BF0;">
                ${otpCode}
              </div>
            </div>
            
            <p style="font-size: 14px; color: #666;">
              <strong>Security note:</strong> This code will expire in 10 minutes. Don't share this code with anyone.
            </p>
          </div>
          
          <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee;">
            <p style="font-size: 12px; color: #999;">
              This email was sent to ${email}. If you didn't request this verification code, you can safely ignore this email.
            </p>
          </div>
        </body>
        </html>
      `,
      text: `
🔢 Bharat Prompt Verification Code

Your verification code is: ${otpCode}

Enter this code to complete your login. This code will expire in 10 minutes.

If you didn't request this code, you can safely ignore this email.

---
Bharat Prompt - Premium Multilingual Prompt Generator
      `
    };
  }

  // Send email using selected provider
  async sendEmail(options: EmailOptions): Promise<boolean> {
    try {
      switch (this.provider) {
        case 'resend':
          return await this.sendWithResend(options);
        
        case 'smtp':
          return await this.sendWithSMTP(options);
        
        case 'console':
        default:
          return this.logToConsole(options);
      }
    } catch (error) {
      console.error('Email send error:', error);
      // Fallback to console logging
      return this.logToConsole(options);
    }
  }

  // Resend email service
  private async sendWithResend(options: EmailOptions): Promise<boolean> {
    if (!this.apiKey) return false;

    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: process.env.FROM_EMAIL || 'Bharat Prompt <noreply@bharatprompt.com>',
          to: [options.to],
          subject: options.subject,
          html: options.html,
          text: options.text,
        }),
      });

      const result = await response.json();
      
      if (!response.ok) {
        console.error('Resend API error:', result);
        return false;
      }

      console.log('Email sent via Resend:', result.id);
      return true;

    } catch (error) {
      console.error('Resend send error:', error);
      return false;
    }
  }

  // SMTP email service (placeholder - would need nodemailer)
  private async sendWithSMTP(options: EmailOptions): Promise<boolean> {
    console.log('SMTP email service not implemented yet');
    return this.logToConsole(options);
  }

  // Console fallback - logs email content for testing
  private logToConsole(options: EmailOptions): boolean {
    console.log('\n📧 ===== EMAIL SENT (CONSOLE MODE) =====');
    console.log(`To: ${options.to}`);
    console.log(`Subject: ${options.subject}`);
    console.log(`Text Content:\n${options.text}`);
    console.log('=====================================\n');
    return true;
  }

  // Send magic link email
  async sendMagicLink(email: string, token: string): Promise<boolean> {
    const template = this.generateMagicLinkEmail(email, token);
    return await this.sendEmail({
      to: email,
      subject: template.subject,
      html: template.html,
      text: template.text,
    });
  }

  // Send OTP email
  async sendOTP(email: string, otpCode: string): Promise<boolean> {
    const template = this.generateOTPEmail(email, otpCode);
    return await this.sendEmail({
      to: email,
      subject: template.subject,
      html: template.html,
      text: template.text,
    });
  }

  // Get current provider info
  getProviderInfo() {
    return {
      provider: this.provider,
      configured: this.provider !== 'console'
    };
  }
}

// Export singleton instance
export const emailService = new EmailService();
export default EmailService;