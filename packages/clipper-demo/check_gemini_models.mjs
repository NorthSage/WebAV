
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';

// Load env
const envPath = path.resolve(process.cwd(), '.env.local');
const envConfig = dotenv.config({ path: envPath });

console.log('Loading env from:', envPath);

const apiKey = process.env.VITE_GOOGLE_API_KEY;

if (!apiKey) {
    console.error('No VITE_GOOGLE_API_KEY found in .env.local');
    process.exit(1);
}

async function listModels() {
    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;
    console.log(`Fetching models from: ${url}`);

    try {
        const response = await fetch(url);
        const data = await response.json();

        if (data.models) {
            console.log('Available Models:');
            data.models.forEach(m => {
                if (m.name.includes('gemini') || m.name.includes('3')) {
                    console.log(`- ${m.name} (${m.displayName})`);
                    console.log(`  Supported Generation Methods: ${m.supportedGenerationMethods.join(', ')}`);
                }
            });
        } else {
            console.log('Error/No Models:', data);
        }
    } catch (e) {
        console.error('Fetch Error:', e);
    }
}

listModels();
