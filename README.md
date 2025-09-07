# MOOD-TRAN 🎭

A multilingual AI-powered tone translator that transforms your messages into different emotional tones using Google AI and Cloudflare AI.

## Features

- **Dual AI Providers**: Switch between Google AI (Gemini) and Cloudflare AI
- **Multiple Tone Modes**: Happy, Angry, Sad, Excited, Motivated
- **Multilingual Support**: English and Arabic
- **Voice Input/Output**: Speech recognition and text-to-speech
- **Real-time 3D Background**: Dynamic Three.js animations
- **Conversation History**: Track your tone translation journey
- **Responsive Design**: Works on desktop and mobile

## AI Integration

### Google AI (Gemini)
- Uses Genkit framework
- Gemini-1.5-Flash model
- Advanced conversation context understanding

### Cloudflare AI
- Llama 3.1 8B Instruct model for text generation
- DistilBERT for sentiment analysis
- Fast edge computing with global deployment

## Environment Setup

Copy `.env.example` to `.env.local` and configure:

```bash
# Google AI Configuration
GEMINI_API_KEY=your_gemini_api_key_here

# Cloudflare Configuration
CLOUDFLARE_ACCOUNT_ID=your_cloudflare_account_id
CLOUDFLARE_API_TOKEN=your_cloudflare_api_token
```

## Development

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Build for Cloudflare Pages
npm run pages:build

# Deploy to Cloudflare Pages
npm run deploy
```

## Cloudflare Pages Deployment

This app is optimized for Cloudflare Pages with:
- Next.js on Pages adapter
- Cloudflare Workers AI integration
- Environment variable management
- Edge-side rendering

## Getting Started

1. Enter your name when prompted
2. Select a tone mode (Happy, Angry, Sad, Excited, Motivated)  
3. Choose AI provider (Google AI or Cloudflare AI)
4. Type or speak your message
5. Watch the AI transform your message with the selected emotional tone!

## Tech Stack

- **Frontend**: Next.js 15, TypeScript, Tailwind CSS
- **3D Graphics**: Three.js
- **AI**: Google Genkit, Cloudflare Workers AI
- **UI Components**: Radix UI, Shadcn/ui
- **Deployment**: Cloudflare Pages
