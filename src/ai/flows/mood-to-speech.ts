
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
  happy: 'Alloy',    // A friendly, warm voice
  angry: 'Echo',     // A direct, clear male voice
  sad: 'Fable',      // A softer, story-telling voice
  excited: 'Shimmer',   // An enthusiastic, expressive voice
  motivated: 'Onyx',   // A clear, deep, motivating male voice
};

const moodToSpeechFlow = ai.defineFlow(
  {
    name: 'moodToSpeechFlow',
    inputSchema: MoodToSpeechInputSchema,
    outputSchema: MoodToSpeechOutputSchema,
  },
  async ({ text, mood }) => {
    const voiceName = moodToVoiceMap[mood] || 'Alloy'; // Default to a neutral voice

    const { media } = await ai.generate({
      model: 'googleai/gemini-2.5-flash-preview-tts',
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName },
          },
        },
      },
      prompt: text,
    });
    
    if (!media) {
      throw new Error('No audio media was returned from the TTS model.');
    }
    
    // The model returns raw PCM data, we need to convert it to a WAV file
    const audioBuffer = Buffer.from(
      media.url.substring(media.url.indexOf(',') + 1),
      'base64'
    );
    const wavDataUri = 'data:audio/wav;base64,' + (await toWav(audioBuffer));

    return {
      audioDataUri: wavDataUri,
    };
  }
);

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
