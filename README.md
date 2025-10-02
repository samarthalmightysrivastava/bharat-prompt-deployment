# 🚀 Bharat Prompt - Netlify Deployment

## ✨ Features
- **Simplified Authentication**: Email-only magic link authentication
- **Real Email Delivery**: Integrated with Resend API
- **Database Integration**: Supabase PostgreSQL with RLS
- **Responsive UI**: Built with Next.js 14 and Tailwind CSS
- **Serverless Functions**: API routes deployed as Netlify Functions

## 🛠️ Tech Stack
- **Framework**: Next.js 14 with App Router
- **Styling**: Tailwind CSS
- **Database**: Supabase PostgreSQL
- **Authentication**: Custom magic link system
- **Email**: Resend API integration
- **Deployment**: Netlify with Functions

## 📋 Environment Variables Required
Copy the variables from `.env.example` and add your actual values in Netlify dashboard.

## 🚀 Deployment Instructions

### 1. Netlify Setup
1. Connect this repository to Netlify
2. Build settings:
   - **Build command**: `npm run build`
   - **Publish directory**: `.next`
   - **Functions directory**: `.netlify/functions`

### 2. Environment Variables
Add all variables from `.env.example` to Netlify dashboard with your actual API keys.

### 3. Deploy
Click "Deploy site" and your application will be live!

## 🔗 Key Features After Deployment
- Magic link authentication system
- User registration and session management
- Email delivery for authentication
- Responsive design for all devices
- Fast loading via Netlify CDN

---

**Made with ❤️ for Indian businesses and creators**