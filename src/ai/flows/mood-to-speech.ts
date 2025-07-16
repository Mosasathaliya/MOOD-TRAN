
'use server';
/**
 * @fileOverview A text-to-speech AI agent that speaks text in a mood-appropriate voice using ElevenLabs.
 *
 * - generateMoodSpeech - A function that handles the TTS process.
 * - MoodToSpeechInput - The input type for the generateMoodSpeech function.
 * - MoodToSpeechOutput - The return type for the generateMoodSpeech function.
 */

import { ElevenLabsClient } from 'elevenlabs';
import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import type { Tone } from './tone-translator';

const MoodToSpeechInputSchema = z.object({
  text: z.string().describe('The text to be converted to speech.'),
  mood: z.enum(['happy', 'angry', 'sad', 'excited', 'motivated']).describe('The mood to use for the voice.'),
});
export type MoodToSpeechInput = z.infer<typeof MoodToSpeechInputSchema>;

const MoodToSpeechOutputSchema = z.object({
  audioDataUri: z.string().describe("The generated audio as a data URI in MP3 format. Format: 'data:audio/mpeg;base64,<encoded_data>'."),
});
export type MoodToSpeechOutput = z.infer<typeof MoodToSpeechOutputSchema>;

export async function generateMoodSpeech(input: MoodToSpeechInput): Promise<MoodToSpeechOutput> {
  return moodToSpeechFlow(input);
}

const elevenlabs = new ElevenLabsClient({
  apiKey: process.env.ELEVENLABS_API_KEY,
});

// Map moods to specific prebuilt voices
const moodToVoiceMap: Record<Tone, string> = {
  happy: 'Rachel', // A popular, clear, and friendly voice
  angry: 'Gigi',   // Energetic and suitable for expressive tones
  sad: 'Sarah',    // Deep, soothing, and can convey sadness well
  excited: 'Domi', // Enthusiastic and lively
  motivated: 'Adam', // Strong, deep, and authoritative
};

const moodToSpeechFlow = ai.defineFlow(
  {
    name: 'moodToSpeechFlow',
    inputSchema: MoodToSpeechInputSchema,
    outputSchema: MoodToSpeechOutputSchema,
  },
  async ({ text, mood }) => {
    const voiceName = moodToVoiceMap[mood] || 'Rachel'; // Default to a neutral voice

    const audioStream = await elevenlabs.generate({
      voice: voiceName,
      text,
      model_id: 'eleven_multilingual_v2',
      output_format: 'mp3_44100_128', // Requesting MP3 format
    });

    const chunks: Buffer[] = [];
    for await (const chunk of audioStream) {
      chunks.push(chunk);
    }
    const audioBuffer = Buffer.concat(chunks);
    const audioBase64 = audioBuffer.toString('base64');

    return {
      audioDataUri: `data:audio/mpeg;base64,${audioBase64}`,
    };
  }
);
