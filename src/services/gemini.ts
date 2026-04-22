import { GoogleGenAI } from "@google/genai";

// Lazy-initialize the AI client to handle missing keys gracefully at startup
let aiClient: GoogleGenAI | null = null;

export function getAI() {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not set in environment variables.");
    }
    aiClient = new GoogleGenAI({ apiKey });
  }
  return aiClient;
}

export const MODELS = {
  flash: "gemini-3-flash-preview",
  pro: "gemini-3.1-pro-preview",
} as const;
