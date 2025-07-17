
'use server';
/**
 * @fileOverview A text-to-speech AI agent that speaks text in a mood-appropriate voice using Genkit.
 *
 * - generateMoodSpeech - A function that handles the TTS process.
 * - MoodToSpeechInput - The input type for the generateMoodSpeech function.
 * - MoodToSpeechOutput - The return type for the generateMoodSpeech function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import type { Tone } from './tone-translator';

const MoodToSpeechInputSchema = z.object({
  text: z.string().describe('The text to be converted to speech.'),
  mood: z.enum(['happy', 'angry', 'sad', 'excited', 'motivated']).describe('The mood to use for the voice.'),
});
export type MoodToSpeechInput = z.infer<typeof MoodToSpeechInputSchema>;

const MoodToSpeechOutputSchema = z.object({
  audioDataUri: z.string().describe("The generated audio as a data URI in MP3 format. Format: 'data:audio/mp3;base64,<encoded_data>'."),
});
export type MoodToSpeechOutput = z.infer<typeof MoodToSpeechOutputSchema>;

export async function generateMoodSpeech(input: MoodToSpeechInput): Promise<MoodToSpeechOutput> {
  return moodToSpeechFlow(input);
}

// Map moods to specific prebuilt voices from Google's TTS
// See: https://cloud.google.com/text-to-speech/docs/voices
const moodToVoiceMap: Record<Tone, string> = {
  happy: 'en-US-Standard-C',    // A friendly female voice
  angry: 'en-US-Wavenet-D',     // A direct, clear male voice
  sad: 'en-US-Standard-E',      // A softer female voice
  excited: 'en-US-Wavenet-F',   // An enthusiastic female voice
  motivated: 'en-US-Wavenet-B',   // A clear, motivating male voice
};

const moodToSpeechFlow = ai.defineFlow(
  {
    name: 'moodToSpeechFlow',
    inputSchema: MoodToSpeechInputSchema,
    outputSchema: MoodToSpeechOutputSchema,
  },
  async ({ text, mood }) => {
    const voiceName = moodToVoiceMap[mood] || 'en-US-Standard-C'; // Default to a neutral voice

    const { media } = await ai.generate({
      model: 'googleai/tts-1',
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName },
          },
          audioOutputConfig: { audioEncoding: 'MP3' },
        },
      },
      prompt: text,
    });
    
    if (!media) {
      throw new Error('No audio media was returned from the TTS model.');
    }
    
    // The data URI is already in the correct format (e.g., 'data:audio/mpeg;base64,...')
    return {
      audioDataUri: media.url,
    };
  }
);
