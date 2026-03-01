import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface ScanResult {
  puzzleName: string;
  pieces: {
    index: number; // 0-based index in the grid
    stars: number;
    count: number;
  }[];
}

export async function scanPuzzleImage(base64Image: string): Promise<ScanResult> {
  const model = "gemini-3-flash-preview";
  
  const prompt = `
    Analyze this puzzle inventory screenshot from a mobile game.
    
    1. Identify the EXACT name of the puzzle shown at the top (e.g., "Furnace of the Gods", "The World Below").
    2. The image contains a grid of puzzle pieces.
    3. For each piece visible in the grid:
       - Determine its 0-based index in the grid (starting from top-left, row by row).
       - Determine its star rating (1 to 5 stars).
       - Determine the count:
         - If the piece is colored/active, the base count is 1.
         - If there is a green badge with a plus sign (e.g., "+12"), add that number to the base count (e.g., 1 + 12 = 13).
         - If the piece is grayed out/locked, the count is 0.
    
    Return ONLY a JSON object:
    {
      "puzzleName": "string",
      "pieces": [
        { "index": number, "stars": number, "count": number }
      ]
    }
  `;

  const imagePart = {
    inlineData: {
      mimeType: "image/jpeg",
      data: base64Image.split(',')[1] || base64Image,
    },
  };

  const response = await ai.models.generateContent({
    model,
    contents: [{ parts: [{ text: prompt }, imagePart] }],
    config: {
      responseMimeType: "application/json",
    },
  });

  try {
    return JSON.parse(response.text || "{}");
  } catch (e) {
    console.error("Failed to parse Gemini response:", response.text);
    throw new Error("Failed to analyze image");
  }
}
