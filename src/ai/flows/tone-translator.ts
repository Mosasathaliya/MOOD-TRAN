// This is an experimental implementation and may change in the future.
'use server';
/**
 * @fileOverview An AI agent that translates text into happy or angry tones.
 *
 * - translateTone - A function that handles the tone translation process.
 * - ToneTranslatorInput - The input type for the translateTone function.
 * - ToneTranslatorOutput - The return type for the translateTone function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ToneTranslatorInputSchema = z.object({
  message: z.string().describe('The message to translate.'),
  tone: z.enum(['happy', 'angry']).describe('The desired tone of the translated message.'),
});
export type ToneTranslatorInput = z.infer<typeof ToneTranslatorInputSchema>;

const ToneTranslatorOutputSchema = z.object({
  translatedText: z.string().describe('The translated message in the specified tone.'),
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

You will receive a message and a desired tone (happy or angry).
Your task is to rephrase the message to match the specified tone.
You will also provide an emoji that corresponds to the tone.

Message: {{{message}}}
Tone: {{{tone}}}

Output format: JSON
`,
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
