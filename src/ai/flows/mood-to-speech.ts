
'use server';
/**
 * @fileOverview A text-to-speech AI agent that speaks text in a mood-appropriate voice.
 *
 * - generateMoodSpeech - A function that handles the TTS process.
 * - MoodToSpeechInput - The input type for the generateMoodSpeech function.
 * - MoodToSpeechOutput - The return type for the generateMoodSpeech function.
 */

import { ElevenLabsClient } from '@elevenlabs/elevenlabs-js';
import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import wav from 'wav';
import type { Tone } from './tone-translator';

const MoodToSpeechInputSchema = z.object({
  text: z.string().describe('The text to be converted to speech.'),
  mood: z.enum(['happy', 'angry', 'sad', 'excited', 'motivated']).describe('The mood to use for the voice.'),
});
export type MoodToSpeechInput = z.infer<typeof MoodToSpeechInputSchema>;

const MoodToSpeechOutputSchema = z.object({
  audioDataUri: z.string().describe("The generated audio as a data URI in WAV format. Format: 'data:audio/wav;base64,<encoded_data>'."),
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
  happy: 'Calliope', // Upbeat and clear
  angry: 'Hyperion', // Stern and deep
  sad: 'Puck', // Softer, more melancholic
  excited: 'Zephyr', // Energetic and bright
  motivated: 'Algenib', // Strong and clear
};

async function toWav(
  pcmData: Buffer,
  channels = 1,
  rate = 24000,
  sampleWidth = 2
): Promise<string> {
  return new Promise((resolve, reject) => {
    const writer = new wav.Writer({
      channels,
      sampleRate: rate,
      bitDepth: sampleWidth * 8,
    });

    const bufs: any[] = [];
    writer.on('error', reject);
    writer.on('data', function (d) {
      bufs.push(d);
    });
    writer.on('end', function () {
      resolve(Buffer.concat(bufs).toString('base64'));
    });

    writer.write(pcmData);
    writer.end();
  });
}

const moodToSpeechFlow = ai.defineFlow(
  {
    name: 'moodToSpeechFlow',
    inputSchema: MoodToSpeechInputSchema,
    outputSchema: MoodToSpeechOutputSchema,
  },
  async ({ text, mood }) => {
    const voiceName = moodToVoiceMap[mood] || 'Algenib'; // Default to a neutral voice
    const audioStream = await elevenlabs.generate({
      text: text,
      voice: voiceName,
      model_id: 'eleven_multilingual_v2', // Or other model based on your needs
    });

    const chunks: Buffer[] = [];
    for await (const chunk of audioStream) {
      chunks.push(chunk);
    }

    const audioBuffer = Buffer.concat(chunks);

    // Assuming the audio is already in a format compatible with `toWav` (e.g., 16-bit PCM)
    const wavBase64 = await toWav(audioBuffer);

    return {
      audioDataUri: `data:audio/wav;base64,${wavBase64}`,
    };
  }
);
