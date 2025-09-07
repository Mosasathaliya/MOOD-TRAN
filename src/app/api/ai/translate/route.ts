import { NextRequest, NextResponse } from 'next/server';
import { translateTone } from '@/ai/flows/tone-translator';
import { createCloudflareAI, type SupportedTone, type ConversationTurn } from '@/ai/cloudflare-ai';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { 
      message, 
      tone, 
      username, 
      conversationHistory,
      provider = 'google' // Default to Google AI, can be 'cloudflare'
    } = body;

    if (!message || !tone) {
      return NextResponse.json(
        { error: 'Message and tone are required' },
        { status: 400 }
      );
    }

    let result;

    if (provider === 'cloudflare') {
      // Use Cloudflare AI
      const cloudflareAI = createCloudflareAI({
        accountId: process.env.CLOUDFLARE_ACCOUNT_ID || '62af59a7ac82b29543577ee6800735ee',
        apiToken: process.env.CLOUDFLARE_API_TOKEN || 'MthnYctpVFWf85n9NSpwgZ-TrOlApDMsq46KiSwG'
      });

      result = await cloudflareAI.translateTone(
        message,
        tone as SupportedTone,
        username,
        conversationHistory as ConversationTurn[]
      );
    } else {
      // Use Google AI (existing implementation)
      result = await translateTone({
        message,
        tone: tone as SupportedTone,
        username,
        conversationHistory
      });
    }

    return NextResponse.json({
      success: true,
      result,
      provider
    });

  } catch (error) {
    console.error('Translation error:', error);
    return NextResponse.json(
      { 
        error: 'Failed to translate message',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

// Health check endpoint
export async function GET() {
  return NextResponse.json({
    status: 'ok',
    service: 'AI Translation API',
    providers: ['google', 'cloudflare'],
    timestamp: new Date().toISOString()
  });
}