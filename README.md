# PROMPTLIFY V0.3

## Project Overview
**PROMPTLIFY** is a premium multilingual prompt generator specifically designed for India. It enables users to create professional, detailed prompts in 12+ Indian languages that can be used with any AI model including ChatGPT, Claude, Gemini, Groq, and image/video generators.

### 🚀 **What's New in V0.3**
- **Complete rebrand** from "Bharat Prompt" to "PROMPTLIFY" 
- **Normal/Epic prompt modes** with different depth levels
- **Updated pricing structure** with Normal+Epic quotas
- **Conversion flow** for Epic prompts when quota exceeded
- **New color scheme** and professional UI/UX
- **Fixed Netlify deployment** configuration

## 🎯 **Key Features**

### **Multilingual Support**
- **12+ Indian Languages**: Hindi, Bengali, Telugu, Marathi, Tamil, Urdu, Gujarati, Kannada, Odia, Malayalam, Punjabi, Assamese
- **Natural Hinglish**: Perfect mix of Hindi and English
- **Auto-detection**: Smart language selection

### **Prompt Modes**
- **Normal Mode**: ~1,600-1,700 tokens - Standard depth prompts
- **Epic Mode**: ~2,000 tokens - Maximum depth and detail prompts
- **Smart Conversion**: Convert Normal prompts to Epic when needed

### **Universal Compatibility**
- Works with **any AI model**: ChatGPT, Claude, Gemini, Groq
- **Image/Video generators**: Optimized prompts for visual AI
- **Copy-paste ready**: No technical setup required

## 📊 **Current Implementation Status**

### ✅ **Completed Features**
- [x] Complete PROMPTLIFY rebrand across all touchpoints
- [x] Normal/Epic prompt mode selection with dropdown
- [x] Token limits: Normal (1,700), Epic (2,000)
- [x] Updated pricing structure and plans
- [x] Conversion flow UI with modal dialogs
- [x] Color scheme update (#F7F7F8 bg, #2A4BFF primary, #0FB572 accent)
- [x] Database migration for Normal/Epic quotas
- [x] API routes supporting both prompt modes
- [x] Netlify deployment configuration fixes
- [x] Environment variables for token limits
- [x] Updated meta tags and SEO

### ⚡ **Functional Entry Points**

#### **Public Routes**
- `/` - Homepage with PROMPTLIFY branding and feature overview
- `/generate` - Main prompt generation interface with Normal/Epic modes
- `/pricing` - Updated pricing plans (Basic ₹49, Pro ₹99, Power ₹149)
- `/auth` - Authentication flow with Supabase

#### **API Endpoints** 
- `POST /api/build-prompt` - Generate prompts with mode support
  - Parameters: `language`, `categories`, `user_text`, `mode`, `convert`
  - Handles quota checking and conversion logic
  - Returns: `final_prompt`, `plan`, `normal_remaining`, `epic_remaining`

#### **Key Parameters**
- **Mode**: `'normal' | 'epic'` - Prompt depth selection
- **Convert**: `boolean` - Enable Normal→Epic conversion
- **Language**: Auto-detected or user-selected
- **Categories**: Array of selected prompt categories

## 💰 **Pricing Structure**

| Plan | Price | Normal Prompts | Epic Prompts | Conversion Rate |
|------|-------|----------------|--------------|-----------------|
| **Basic** | ₹49/month | 50 | 3 | 3 Normal = 1 Epic |
| **Pro** | ₹99/month | 85 | 8 | 2 Normal = 1 Epic |
| **Power** | ₹149/month | 110 | 12 | 2 Normal = 1 Epic |

## 🎨 **Design System**

### **Color Palette**
- **Background**: `#F7F7F8` - Clean, modern base
- **Primary**: `#2A4BFF` - PROMPT (blue)
- **Accent**: `#0FB572` - LIFY (green) 
- **Secondary**: `#FF7A00` - Highlights and badges

### **Typography**
- **Headers**: Source Serif Pro (serif)
- **Body**: Inter (sans-serif)
- **UI Elements**: Tailwind CSS components

## 🏗 **Architecture & Data Models**

### **Database Schema (Supabase)**
```sql
-- Users table with Normal/Epic quota system
users (
  id, email, plan, created_at, updated_at,
  normal_quota, epic_quota,           -- Monthly quotas
  normal_used, epic_used,             -- Current usage
  conversion_ratio,                   -- 3 for Basic, 2 for Pro/Power
  mix_preference                      -- JSONB user preferences
)
```

### **Storage Services**
- **Database**: Supabase PostgreSQL with RLS
- **Authentication**: Supabase Auth with magic links
- **Email**: Resend API for notifications
- **Deployment**: Netlify with serverless functions

### **Data Flow**
1. User selects Normal/Epic mode + categories + language
2. API checks quota availability (Normal/Epic)
3. If Epic unavailable, offers conversion (3:1 or 2:1 ratio)
4. Generate prompt with appropriate token limit
5. Update quota usage and return result

## 🧪 **User Guide**

### **How to Use PROMPTLIFY**
1. **Visit the generator**: Go to `/generate`
2. **Select mode**: Choose Normal or Epic from dropdown
3. **Pick categories**: Select relevant prompt categories
4. **Choose language**: Auto or specific Indian language
5. **Describe your need**: Enter what you want to create
6. **Generate**: Get professional prompt instantly
7. **Copy & use**: Paste into any AI tool (ChatGPT, Claude, etc.)

### **Conversion Flow**
- When Epic prompts are exhausted, users can convert Normal prompts
- **Basic plan**: 3 Normal → 1 Epic
- **Pro/Power plans**: 2 Normal → 1 Epic
- Modal dialog guides users through conversion process

## 🚀 **Deployment Status**

### ✅ **Netlify Configuration**
- **Build command**: `npm run build`
- **Node version**: 18.20.8
- **Environment**: Production-ready
- **Status**: Fixed deployment issues (removed problematic NPM_FLAGS)

### 📝 **Environment Variables Required**
```bash
# OpenAI Configuration
OPENAI_API_KEY=your_openai_api_key_here
OPENAI_MODEL=gpt-4o-mini
OPENAI_MAX_OUTPUT_TOKENS_NORMAL=1700
OPENAI_MAX_OUTPUT_TOKENS_EPIC=2000

# Supabase Configuration  
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# App Configuration
APP_BASE_URL=https://your-site-name.netlify.app
NEXTAUTH_URL=https://your-site-name.netlify.app
NEXTAUTH_SECRET=your_random_secret_key

# Email Configuration
RESEND_API_KEY=your_resend_api_key_here
FROM_EMAIL=PROMPTLIFY <onboarding@resend.dev>
```

## 🔄 **Recommended Next Steps**

### **Immediate Actions**
1. **Test deployment** on Netlify with updated configuration
2. **Verify Normal/Epic modes** work correctly in production
3. **Test conversion flow** with different user plans
4. **Check quota tracking** accuracy across sessions

### **Future Enhancements**
1. **Analytics dashboard** for prompt usage patterns
2. **Prompt templates** and favorites system
3. **Bulk generation** for Power users
4. **API access** for enterprise customers
5. **Multi-language UI** (currently English interface)

### **Technical Improvements**
1. **Database optimization** for quota queries
2. **Caching layer** for frequently generated prompts  
3. **Rate limiting** for API protection
4. **Error tracking** and monitoring
5. **Performance optimization** for mobile users

## 📈 **Tech Stack**
- **Framework**: Next.js 14 with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS + custom components
- **Database**: Supabase PostgreSQL
- **Authentication**: Supabase Auth
- **AI**: OpenAI GPT-4o-mini
- **Email**: Resend API
- **Deployment**: Netlify
- **Version Control**: Git + GitHub

## 🛠 **Development Setup**

```bash
# Clone repository
git clone https://github.com/samarthalmightysrivastava/bharat-prompt-deployment.git

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local
# Fill in your API keys and configuration

# Run development server
npm run dev

# Build for production
npm run build
```

## 📞 **Support & Deployment**
- **Repository**: https://github.com/samarthalmightysrivastava/bharat-prompt-deployment
- **Last Updated**: October 2024
- **Version**: 0.3.0
- **Status**: ✅ Production Ready

---

**PROMPTLIFY V0.3** - Premium multilingual prompt generator for India. Made with ❤️ for Indian creators, marketers, and businesses.