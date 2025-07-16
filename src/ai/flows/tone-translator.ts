
// This is an experimental implementation and may change in the future.
'use server';
/**
 * @fileOverview An AI agent that translates text into happy or angry tones, considering conversation history.
 *
 * - translateTone - A function that handles the tone translation process.
 * - ToneTranslatorInput - The input type for the translateTone function.
 * - ToneTranslatorOutput - The return type for the translateTone function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

export type Tone = 'happy' | 'angry' | 'sad' | 'excited' | 'motivated';

const ConversationTurnSchema = z.object({
  speaker: z.enum(['user', 'ai']).describe('Who said the message (user or ai).'),
  text: z.string().describe('The content of the message.'),
});

const ToneTranslatorInputSchema = z.object({
  message: z.string().describe('The current message from the user to translate. It can be in English or Arabic.'),
  tone: z.enum(['happy', 'angry', 'sad', 'excited', 'motivated']).describe('The desired tone of the translated message.'),
  username: z.string().optional().describe("The user's name."),
  conversationHistory: z.array(ConversationTurnSchema).optional().describe('The history of the conversation so far, up to the last 30 turns (60 messages). Each turn includes a user message and an AI response.'),
});
export type ToneTranslatorInput = z.infer<typeof ToneTranslatorInputSchema>;

const ToneTranslatorOutputSchema = z.object({
  translatedText: z.string().describe('The translated message in the specified tone, in English.'),
  emoji: z.string().describe('An emoji representing the specified tone.'),
});
export type ToneTranslatorOutput = z.infer<typeof ToneTranslatorOutputSchema>;

export async function translateTone(input: ToneTranslatorInput): Promise<ToneTranslatorOutput> {
  return toneTranslatorFlow(input);
}

const prompt = ai.definePrompt({
  name: 'toneTranslatorPrompt',
  input: {schema: ToneTranslatorInputSchema},
  output: {schema: ToneTranslatorOutputSchema},
  prompt: `You are a helpful assistant that translates messages into a specified tone.
Your primary task is to translate the LATEST user message based on the specified tone. The user's message may be in English or Arabic.
{{#if username}}
You are speaking to {{username}}. Feel free to use their name if it feels natural, but don't overdo it.
{{/if}}
If a conversation history is provided, use it for context to make your translation more relevant, but always focus on the latest message for the translation itself.

The tone should be one of: happy, angry, sad, excited, motivated.
Your response MUST be in English.

{{#if conversationHistory}}
Conversation History (recent turns):
{{#each conversationHistory}}
{{#if this.text}}
  {{#if ../username}}
    {{#if (isUserSpeaker this)}}
      {{../username}}: {{this.text}}
    {{else}}
      AI: {{this.text}}
    {{/if}}
  {{else}}
    {{#if (isUserSpeaker this)}}
      user: {{this.text}}
    {{else}}
      ai: {{this.text}}
    {{/if}}
  {{/if}}
{{/if}}
{{/each}}
---
{{/if}}

Translate the LATEST user message: "{{{message}}}" into a {{tone}} tone. Write your response in English.
Also provide an emoji that corresponds to the tone.

Output format: JSON
`,
  helpers: {
    isUserSpeaker: (turn: z.infer<typeof ConversationTurnSchema>) => turn.speaker === 'user',
  }
});

const toneTranslatorFlow = ai.defineFlow(
  {
    name: 'toneTranslatorFlow',
    inputSchema: ToneTranslatorInputSchema,
    outputSchema: ToneTranslatorOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
