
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

// Map moods to specific prebuilt voices from Google's TTS
const moodToVoiceMap: Record<Tone, string> = {
  happy: 'en-US-Standard-C',    // A clear, friendly female voice
  angry: 'en-US-Wavenet-D',  // A standard male voice that can be expressive
  sad: 'en-US-Wavenet-A',       // A male voice that can convey sadness well
  excited: 'en-US-Wavenet-F',   // A lively female voice
  motivated: 'en-US-Standard-B', // A strong and clear male voice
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

    let bufs: Buffer[] = [];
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
    const voiceName = moodToVoiceMap[mood] || 'en-US-Standard-C'; // Default to a neutral voice

    const { media } = await ai.generate({
      model: 'googleai/tts-1',
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
           voiceConfig: {
             prebuiltVoiceConfig: { voiceName: voiceName },
           },
           // For tts-1, we need to specify audio output format
           audioOutputConfig: {
              audioEncoding: 'LINEAR16', // WAV format
              sampleRateHertz: 24000,
           }
        },
      },
      prompt: text,
    });
    
    if (!media) {
      throw new Error('No audio media was returned from the TTS model.');
    }
    
    // The tts-1 model with LINEAR16 already returns data in a format
    // that can be used to create a WAV file. It might not be raw PCM,
    // so we need to handle it carefully. The model returns base64 encoded audio.
    const audioBuffer = Buffer.from(
      media.url.substring(media.url.indexOf(',') + 1),
      'base64'
    );

    return {
      audioDataUri: `data:audio/wav;base64,${audioBuffer.toString('base64')}`,
    };
  }
);
