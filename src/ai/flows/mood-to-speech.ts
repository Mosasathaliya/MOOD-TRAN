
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
import wav from 'wav';
import { googleAI } from '@genkit-ai/googleai';

const MoodToSpeechInputSchema = z.object({
  text: z.string().describe('The text to be converted to speech.'),
  mood: z.enum(['happy', 'angry', 'sad', 'excited', 'motivated']).describe('The mood to use for the voice.'),
});
export type MoodToSpeechInput = z.infer<typeof MoodToSpeechInputSchema>;

const MoodToSpeechOutputSchema = z.object({
  audioDataUri: z.string().describe("The generated audio as a data URI in WAV format. Can be 'error' if generation fails. Format: 'data:audio/wav;base64,<encoded_data>'."),
});
export type MoodToSpeechOutput = z.infer<typeof MoodToSpeechOutputSchema>;

export async function generateMoodSpeech(input: MoodToSpeechInput): Promise<MoodToSpeechOutput> {
  return moodToSpeechFlow(input);
}

// Map moods to specific prebuilt voices from Gemini TTS
const moodToVoiceMap: Record<Tone, string> = {
  happy: 'Algenib',    // A warm and engaging female voice.
  angry: 'Achernar',   // A deep, strong male voice.
  sad: 'Andromeda',  // A gentle, conversational female voice.
  excited: 'Canopus',  // An expressive, lively female voice.
  motivated: 'Sirius', // A clear, resonant male voice.
};

async function toWav(pcmData: Buffer, channels = 1, rate = 24000, sampleWidth = 2): Promise<string> {
  return new Promise((resolve, reject) => {
    const writer = new wav.Writer({
      channels,
      sampleRate: rate,
      bitDepth: sampleWidth * 8,
    });

    let bufs: any[] = [];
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
    try {
      const voiceName = moodToVoiceMap[mood] || 'Algenib'; // Default to a neutral voice

      const { media } = await ai.generate({
        model: googleAI.model('gemini-2.5-flash-preview-tts'),
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: voiceName },
            },
          },
        },
        prompt: text,
      });
      
      if (!media || !media.url) {
        throw new Error('No audio media was returned from the TTS model.');
      }
      
      const audioBuffer = Buffer.from(
        media.url.substring(media.url.indexOf(',') + 1),
        'base64'
      );

      const wavBase64 = await toWav(audioBuffer);

      return {
        audioDataUri: 'data:audio/wav;base64,' + wavBase64,
      };

    } catch (error) {
      console.error('CRITICAL: Failed to generate TTS audio. This is likely an API key or permissions issue with the Google TTS model.', error);
      // Return a specific error string that the client can check for.
      // This prevents the entire server action from crashing.
      return { audioDataUri: 'error' };
    }
  }
);
