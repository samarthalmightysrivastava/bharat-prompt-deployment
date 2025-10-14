import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'PROMPTLIFY - Premium Multilingual Prompt Generator',
  description: 'Premium multilingual prompt generator for India—paste into any LLM. Use prompts anywhere: Gemini, Claude, Groq, image & video models. Type your need. Tap your niche. Get a majestic prompt.',
  keywords: ['prompt generator', 'AI prompts', 'multilingual', 'Hindi', 'Indian languages', 'Hinglish', 'LLM prompts'],
  authors: [{ name: 'PROMPTLIFY' }],
  creator: 'PROMPTLIFY',
  publisher: 'PROMPTLIFY',
  robots: 'index, follow',
  openGraph: {
    title: 'PROMPTLIFY - Premium Multilingual Prompt Generator',
    description: 'Premium multilingual prompt generator for India—paste into any LLM. Use prompts anywhere: Gemini, Claude, Groq, image & video models.',
    type: 'website',
    locale: 'en_IN',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'PROMPTLIFY - Premium Multilingual Prompt Generator',
    description: 'Premium multilingual prompt generator for India—paste into any LLM. Use prompts anywhere: Gemini, Claude, Groq, image & video models.',
  },
  viewport: 'width=device-width, initial-scale=1',
  themeColor: '#2A4BFF',
}

import { EnhancedAuthProvider } from "@/components/auth/EnhancedAuthProvider";
import Header from "@/components/Header";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/favicon.ico" />
        <meta name="theme-color" content="#2A4BFF" />
      </head>
      <body className="min-h-screen bg-[#F7F7F8] text-gray-900">
        <EnhancedAuthProvider>
          <Header />
          <main className="mx-auto max-w-6xl p-4">{children}</main>
        </EnhancedAuthProvider>
      </body>
    </html>
  )
}