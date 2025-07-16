import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method Not Allowed' });
  }

  const elevenLabsApiKey = process.env.ELEVENLABS_API_KEY;

  if (!elevenLabsApiKey) {
    console.error('sk_342f0921060bbb822b019b52a1b8cf9615cc79009851d3d0');
    return res.status(500).json({ message: 'Server configuration error: API key not found.' });
  }

  try {
    const { text } = req.body;

    if (!text) {
      return res.status(400).json({ message: 'Missing text in request body.' });
    }

    // Fetch the list of available voices
    const voicesResponse = await fetch('https://api.elevenlabs.io/v1/voices', {
      headers: {
        'xi-api-key': elevenLabsApiKey,
      },
    });

    if (!voicesResponse.ok) {
      const errorData = await voicesResponse.text();
      console.error('Error fetching ElevenLabs voices:', voicesResponse.status, errorData);
      return res.status(voicesResponse.status).json({ message: 'Error fetching ElevenLabs voices', error: errorData });
    }

    const voicesData = await voicesResponse.json();
    const voices = voicesData.voices;

    if (!voices || voices.length === 0) {
      return res.status(500).json({ message: 'No voices found from ElevenLabs.' });
    }

    // Select a random voice
    const randomVoice = voices[Math.floor(Math.random() * voices.length)];
    const voiceId = randomVoice.voice_id;

    const elevenLabsApiUrl = `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`;
    const elevenLabsResponse = await fetch(elevenLabsApiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'audio/mpeg', // Requesting audio data in MP3 format
        'xi-api-key': elevenLabsApiKey,
      },
      body: JSON.stringify({
        text: text,
        // Add any other ElevenLabs text-to-speech parameters here, e.g., voice settings
        // model_id: 'eleven_monolingual_v1', 
      }),
    });

    if (!elevenLabsResponse.ok) {
      const errorData = await elevenLabsResponse.text(); // Read as text for potential error messages
      console.error('Error from ElevenLabs API:', elevenLabsResponse.status, errorData);
      return res.status(elevenLabsResponse.status).json({ message: 'Error from ElevenLabs API', error: errorData });
    }

    // Set the content type to audio/mpeg and pipe the audio data
    res.setHeader('Content-Type', 'audio/mpeg');
    elevenLabsResponse.body.pipe(res);

  } catch (error) {
    console.error('Error processing ElevenLabs request:', error);
    return res.status(500).json({ message: 'Internal Server Error', error: error.message });
  }
}