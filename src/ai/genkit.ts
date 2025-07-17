import {defineDotprompt, genkit} from 'genkit';
import {googleAI} from '@genkit-ai/googleai';

// This is the standard way to initialize Genkit in a Next.js app
// It will automatically use the GEMINI_API_KEY from your .env file
export const ai = genkit({
  plugins: [googleAI()],
  enableTracingAndMetrics: true,
  logLevel: 'debug',
});

// Define dotprompts for usage in flows if needed.
// This is a way to manage prompts centrally.
defineDotprompt(
  {
    name: 'test',
    model: 'googleai/gemini-pro',
    prompt: 'test prompt',
  },
);
