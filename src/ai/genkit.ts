import { genkit } from 'genkit';
import { googleAI } from '@genkit-ai/googleai';

// This is the standard way to initialize Genkit in a Next.js app
// It will automatically use the GEMINI_API_KEY from your .env file
export const ai = genkit({
  plugins: [
    googleAI({
      apiKey: process.env.GEMINI_API_KEY,
    }),
  ],
  enableTracingAndMetrics: true,
  logLevel: 'debug',
});
