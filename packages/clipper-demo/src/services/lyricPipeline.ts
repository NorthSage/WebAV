import { fal } from '@fal-ai/client';

// Init FAL (Reuse logic from utils if possible, but safe to re-init)
const initFal = () => {
  const key = import.meta.env.VITE_FAL_KEY;
  if (key) fal.config({ credentials: key });
};

// Types
export interface RawLyricData {
  audioFile: File;
  rawLyrics: string;
  language?: string;
}

export interface LyricWord {
  t: string; // text/word
  st: number; // start
  et: number; // end
}

export interface LyricSegment {
  t: string;
  st: number;
  et: number;
  w: LyricWord[];
}

export interface LyricProjectData {
  audioUrl: string;
  lyricJson: {
    s: LyricSegment[]; // segments
  };
}

// 1. Upload Audio
async function uploadAudio(file: File): Promise<string> {
  initFal();
  return await fal.storage.upload(file);
}

// 2. Transcribe (FAL Scribe V2)
async function transcribeAudio(audioUrl: string, language: string) {
  initFal();
  // fal-ai/elevenlabs/speech-to-text/scribe-v2
  const result: any = await fal.subscribe(
    'fal-ai/elevenlabs/speech-to-text/scribe-v2',
    {
      input: {
        audio_url: audioUrl,
        diarize: true,
        tag_audio_events: true,
        language_code: language || 'en',
      },
      logs: true,
      onQueueUpdate: (update) => {
        if (update.status === 'IN_PROGRESS') {
          update.logs.map((log) => log.message).forEach(console.log);
        }
      },
    },
  );
  return result.data; // Expected: { text: "...", words: [...] } (Check docs if available, assuming standard Scribe output)
}

// 3. Reconcile (Gemini REST)
async function reconcileLyrics(rawLyrics: string, transcription: any) {
  const apiKey = import.meta.env.VITE_GOOGLE_API_KEY; // OR GOOGLE_API_KEY
  if (!apiKey) throw new Error('Missing VITE_GOOGLE_API_KEY');

  const segmentsPrompt = `
    You are a professional lyric synchronizer.
    Using the Reference Text (official lyrics) and the Transcription (timed words),
    generate a JSON object perfectly syncing the Reference Text to the Audio.

    RULES:
    1. STRICTLY use the words/spelling/lines from the REFERENCE TEXT.
    2. Use the start/end times from the TRANSCRIPTION.
    3. Do NOT merge contractions (e.g. keep "let me" as "let me", do not use "lemme" unless in Reference).
    4. Ignore transcription words that are clearly audio events/noise not in lyrics.
    5. Output must be valid JSON matching the schema.

    REFERENCE TEXT:
    ${rawLyrics}

    TRANSCRIPTION JSON:
    ${JSON.stringify(transcription).substring(0, 25000)}
    (Truncated if too long, usually fits)

    OUTPUT_SCHEMA:
    {
      "s": [ // segments
        {
          "t": "Line text here",
          "st": 0.0, // start
          "et": 2.5, // end
          "w": [ // words
             { "t": "Line", "st": 0.0, "et": 0.5 },
             { "t": "text", "st": 0.6, "et": 1.0 }
          ]
        }
      ]
    }
    `;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-pro-preview:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: segmentsPrompt }],
          },
        ],
        generationConfig: {
          // responseMimeType: "application/json", // Removed: Preview model might truncate strict JSON
          maxOutputTokens: 65536, // Attempt higher limit for Pro models
        },
      }),
    },
  );

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Gemini API Error: ${err}`);
  }

  const json = await response.json();
  console.log('Gemini Full Response:', json);

  if (!json.candidates || json.candidates.length === 0) {
    throw new Error(
      `Gemini returned no candidates. PromptFeedback: ${JSON.stringify(json.promptFeedback)}`,
    );
  }

  let content = json.candidates[0].content.parts[0].text;

  // Sanitize MarkDown
  content = content.replace(/```json\n?|```/g, '').trim();

  console.log('Gemini Raw Content:', content);

  try {
    return JSON.parse(content);
  } catch (e) {
    console.error('JSON Parse Error:', e);
    console.log('Offending Content:', content);
    throw e;
  }
}

// Main Pipeline
export async function generateLyricVideoProject(
  data: RawLyricData,
  onStatusUpdate: (status: string) => void,
): Promise<LyricProjectData> {
  try {
    // 1. Upload
    onStatusUpdate('Uploading Audio to FAL Storage...');
    const audioUrl = await uploadAudio(data.audioFile);
    console.log('Audio Uploaded:', audioUrl);

    // 2. Transcribe
    onStatusUpdate('Transcribing (FAL Scribe V2)...');
    const transcription = await transcribeAudio(
      audioUrl,
      data.language || 'en',
    );
    console.log('Transcription Complete:', transcription);

    // 3. Reconcile
    onStatusUpdate('Reconciling with Raw Lyrics (Gemini)...');
    const lyricJson = await reconcileLyrics(data.rawLyrics, transcription);
    console.log('Reconciliation Complete:', lyricJson);

    onStatusUpdate('Building Timeline Project...');

    return {
      audioUrl,
      lyricJson,
    };
  } catch (error) {
    console.error('Pipeline Failed:', error);
    throw error;
  }
}
