import { GoogleGenerativeAI } from '@google/generative-ai'
import { env } from './env.js'

if (!env.geminiApiKey) {
  console.error('ERROR: GEMINI_API_KEY environment variable is not defined.')
}

export const ai = new GoogleGenerativeAI(env.geminiApiKey)

// Shared model instance
export const geminiModel = ai.getGenerativeModel({
  model: 'gemini-2.5-flash',
})
