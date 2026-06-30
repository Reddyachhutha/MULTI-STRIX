import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load dotenv from backend directory
dotenv.config({ path: path.join(__dirname, '../.env') });

export const PORT = parseInt(process.env.PORT || '5000', 10);
export const REDIS_HOST = process.env.REDIS_HOST || '127.0.0.1';
export const REDIS_PORT = parseInt(process.env.REDIS_PORT || '6379', 10);
export const REDIS_URL = process.env.REDIS_URL || '';
export const OPENAI_API_KEY = process.env.OPENAI_API_KEY || 'mock';
export const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';

export const IS_MOCK_MODE = (OPENAI_API_KEY.toLowerCase() === 'mock' || !OPENAI_API_KEY) && !GEMINI_API_KEY;

console.log(`[Config] Loaded configurations. Sandbox Mock Mode: ${IS_MOCK_MODE}, Gemini Configured: ${!!GEMINI_API_KEY}`);
