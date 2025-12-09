import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

export const generateLuxuryWish = async (ornamentType: string): Promise<string> => {
  if (!apiKey) {
    return "The stars are silent (API Key missing). However, your future remains golden.";
  }

  try {
    const prompt = `
      You are the "Arix Signature" AI, a persona of exaggerated luxury, aristocracy, and old-money elegance.
      The user has selected a "${ornamentType}" from the Digital Golden Christmas Tree.
      
      Write a short, poetic, and incredibly opulent Christmas fortune or wish for them.
      
      Guidelines:
      1. Tone: Grandiose, sophisticated, mysterious, and excessively wealthy.
      2. Keywords to use (optional): Gold, Emerald, Legacy, Eternity, Brilliance, Prosperity.
      3. Length: 1-2 sentences maximum. Keep it punchy but elegant.
      4. Avoid generic "Merry Christmas". Focus on their "ascension" or "glorious future".
      
      Output JUST the text of the wish.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    return response.text.trim();
  } catch (error) {
    console.error("Gemini generation error:", error);
    return "Destiny is rewriting itself. Please gaze into the gold once more.";
  }
};