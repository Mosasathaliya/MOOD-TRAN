/**
 * @fileoverview This file creates a Next.js API route handler for Genkit.
 * It imports all the defined flows and makes them available as API endpoints.
 */
import {nextHandler} from '@genkit-ai/next';
import '@/ai/flows/tone-translator';
import '@/ai/flows/mood-to-speech';

// Export the handler for GET, POST, PUT, DELETE requests
export const {GET, POST, PUT, DELETE} = nextHandler();
