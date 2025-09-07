/**
 * @fileOverview Cloudflare AI integration for the MOOD-TRAN application
 * This provides an alternative AI backend using Cloudflare Workers AI
 */

import { Ai } from '@cloudflare/ai';

export interface CloudflareAIConfig {
  accountId: string;
  apiToken: string;
}

export class CloudflareAIService {
  private ai: Ai;

  constructor(config: CloudflareAIConfig) {
    this.ai = new Ai({ 
      accountId: config.accountId,
      apiToken: config.apiToken
    });
  }

  /**
   * Translate text tone using Cloudflare AI models
   */
  async translateTone(
    message: string, 
    targetTone: 'happy' | 'angry' | 'sad' | 'excited' | 'motivated',
    username?: string,
    conversationHistory?: Array<{ speaker: 'user' | 'ai', text: string }>
  ) {
    const contextPrompt = this.buildContextPrompt(message, targetTone, username, conversationHistory);
    
    try {
      // Using Llama 3.1 8B model for text generation
      const response = await this.ai.run('@cf/meta/llama-3.1-8b-instruct', {
        messages: [
          {
            role: 'system',
            content: `You are a helpful assistant that translates messages into different emotional tones. 
            Always respond with valid JSON containing "translatedText" and "emoji" fields.
            The translatedText should be in English and match the requested tone.`
          },
          {
            role: 'user',
            content: contextPrompt
          }
        ],
        max_tokens: 256,
        temperature: 0.7
      });

      // Parse the response
      const result = this.parseAIResponse(response);
      return result;
    } catch (error) {
      console.error('Cloudflare AI Error:', error);
      // Fallback response
      return {
        translatedText: this.createFallbackResponse(message, targetTone),
        emoji: this.getToneEmoji(targetTone)
      };
    }
  }

  /**
   * Generate text using Cloudflare AI
   */
  async generateText(prompt: string, options?: {
    model?: string;
    maxTokens?: number;
    temperature?: number;
  }) {
    const model = options?.model || '@cf/meta/llama-3.1-8b-instruct';
    
    const response = await this.ai.run(model, {
      messages: [
        {
          role: 'user',
          content: prompt
        }
      ],
      max_tokens: options?.maxTokens || 256,
      temperature: options?.temperature || 0.7
    });

    return response;
  }

  /**
   * Perform sentiment analysis using Cloudflare AI
   */
  async analyzeSentiment(text: string) {
    try {
      const response = await this.ai.run('@cf/huggingface/distilbert-sst-2-int8', {
        text: text
      });
      
      return response;
    } catch (error) {
      console.error('Sentiment analysis error:', error);
      return { label: 'NEUTRAL', score: 0.5 };
    }
  }

  private buildContextPrompt(
    message: string, 
    targetTone: string, 
    username?: string,
    conversationHistory?: Array<{ speaker: 'user' | 'ai', text: string }>
  ): string {
    let prompt = `Translate the following message into a ${targetTone} tone:\n\n`;
    
    if (username) {
      prompt += `User's name: ${username}\n`;
    }
    
    if (conversationHistory && conversationHistory.length > 0) {
      prompt += `\nConversation history:\n`;
      conversationHistory.slice(-6).forEach(turn => {
        prompt += `${turn.speaker}: ${turn.text}\n`;
      });
      prompt += `\n`;
    }
    
    prompt += `Message to translate: "${message}"\n`;
    prompt += `Target tone: ${targetTone}\n\n`;
    prompt += `Please respond with JSON in this format:\n`;
    prompt += `{"translatedText": "your translation here", "emoji": "appropriate emoji"}\n`;
    
    return prompt;
  }

  private parseAIResponse(response: any) {
    try {
      // Handle different response formats from Cloudflare AI
      let text = '';
      if (response.response) {
        text = response.response;
      } else if (response.result && response.result.response) {
        text = response.result.response;
      } else if (typeof response === 'string') {
        text = response;
      } else {
        text = JSON.stringify(response);
      }

      // Try to extract JSON from the response
      const jsonMatch = text.match(/\{.*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      } else {
        // Fallback parsing
        return {
          translatedText: text.trim(),
          emoji: this.getToneEmoji('happy')
        };
      }
    } catch (error) {
      console.error('Failed to parse AI response:', error);
      return {
        translatedText: "I understand your message!",
        emoji: "😊"
      };
    }
  }

  private createFallbackResponse(message: string, tone: string): string {
    const toneResponses = {
      happy: `That sounds wonderful! ${message} 😊`,
      angry: `This is really frustrating! ${message} 😠`,
      sad: `I feel quite down about this. ${message} 😢`,
      excited: `OMG this is amazing! ${message} 🎉`,
      motivated: `Let's do this! ${message} We've got this! 💪`
    };
    
    return toneResponses[tone as keyof typeof toneResponses] || message;
  }

  private getToneEmoji(tone: string): string {
    const emojiMap = {
      happy: '😊',
      angry: '😠',
      sad: '😢',
      excited: '🎉',
      motivated: '💪'
    };
    
    return emojiMap[tone as keyof typeof emojiMap] || '😊';
  }
}

// Utility function to create CloudflareAIService instance
export function createCloudflareAI(config: CloudflareAIConfig): CloudflareAIService {
  return new CloudflareAIService(config);
}

// Types for better TypeScript support
export interface ToneTranslationResult {
  translatedText: string;
  emoji: string;
}

export type SupportedTone = 'happy' | 'angry' | 'sad' | 'excited' | 'motivated';

export interface ConversationTurn {
  speaker: 'user' | 'ai';
  text: string;
}