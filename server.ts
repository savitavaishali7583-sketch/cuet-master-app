import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, HarmCategory, HarmBlockThreshold, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Gemini Setup
  const getAI = () => {
    const apiKey = process.env.API_KEY || process.env.GEMINI_API_KEY || process.env.API_KEY_;
    if (!apiKey) {
      throw new Error("API_KEY is not configured on the server.");
    }
    return new GoogleGenAI({ apiKey });
  };

  // API Routes
  app.post("/api/ai/questions", async (req, res) => {
    try {
      const { subject, topic, count = 3 } = req.body;
      const ai = getAI();

      const prompt = `You are a Senior Question Paper Setter for NTA. Generate ${count} high-quality, exam-ready multiple-choice questions for the CUET exam.
      Subject: ${subject}
      Topic: ${topic}
      
      TECHNICAL ACCURACY MANDATE:
      1. For Physics/Chemistry: Use standard scientific symbols. Use LaTeX for ANY mathematical expressions or chemical formulas (e.g., $H_2O$, $Fe^{2+}$, $2 \times 10^{-6} \text{ C}$).
      2. Logical Sequencing: Ensure each question follows a clear logical or mathematical derivation. No sequential errors in multi-step problems.
      3. Symbols: Do not use raw unicode like ₂, always use LaTeX subscripts/superscripts for consistency.
      4. For GK/General Test: Focus on logical reasoning and real-world application.
      
      Pattern constraints:
      1. Use NTA standard difficulty (mix of direct, match-the-column, and statement-based).
      2. Strictly follow Class 12 NCERT curriculum for Domain subjects.
      3. Focus on exam-relevant concepts with 4 distinct options.
      4. Include comprehensive step-by-step explanations for the correct answer.
      5. Return ONLY a JSON array matching the schema.`;

      const responseSchema = {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            question: { type: Type.STRING },
            options: { type: Type.ARRAY, items: { type: Type.STRING } },
            correctAnswer: { type: Type.INTEGER },
            explanation: { type: Type.STRING },
            subject: { type: Type.STRING },
            difficulty: { type: Type.STRING }
          },
          required: ["id", "question", "options", "correctAnswer", "explanation", "subject", "difficulty"]
        }
      };

      const result = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: {
          responseMimeType: "application/json",
          responseSchema: responseSchema as any
        }
      });

      res.json(JSON.parse(result.text || "[]"));
    } catch (error: any) {
      console.error("Server Error [Questions]:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/ai/notes", async (req, res) => {
    try {
      const { subject, topic } = req.body;
      const ai = getAI();

      const prompt = `You are an expert CUET (Central University Entrance Test) educator. Create high-quality, high-yield revision notes for the following:
      Subject: ${subject}
      Topic: ${topic}
      
      Structure the notes as follows:
      1. **Executive Summary**: A 2-3 sentence overview of why this topic is important for CUET.
      2. **Foundational Concepts**: Clear definitions and core principles.
      3. **Deep Dive (NCERT Centered)**: 
          - Detailed breakdown of sub-concepts.
          - Important examples, case studies, or specific historical incidents.
          - Scientific laws, mathematical shortcuts, or literary devices.
      4. **CUET 'Must-Know' Facts**: A bulleted list of high-probability facts, dates, or specific names often asked by NTA (National Testing Agency).
      5. **Comparison Tables**: Use markdown tables to compare related concepts if applicable.
      6. **Self-Check Summary**: A final wrap-up of what the student should be able to answer after reading these notes.

      Guidelines:
      - Use professional Markdown.
      - Use bold text for key terms.
      - Keep the tone academic, encouraging, and focused on examination success.
      - Ensure 100% alignment with Class 12 NCERT curriculum for Domain subjects.`;

      const result = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt
      });
      res.json({ content: result.text });
    } catch (error: any) {
      console.error("Server Error [Notes]:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/ai/news", async (req, res) => {
    try {
      const ai = getAI();

      const prompt = "Summarize the top 6 recent current affairs stories (National & International) relevant for the CUET General Test. Return as JSON array with title, content, and date.";

      const responseSchema = {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            content: { type: Type.STRING },
            date: { type: Type.STRING }
          },
          required: ["title", "content", "date"]
        }
      };

      const result = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: {
          responseMimeType: "application/json",
          responseSchema: responseSchema as any
        }
      });

      res.json(JSON.parse(result.text || "[]"));
    } catch (error: any) {
      console.error("Server Error [News]:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/ai/mock-paper", async (req, res) => {
    try {
      const { subject, type = 'Mock' } = req.body;
      const ai = getAI();

      const prompt = `You are a Senior CUET Paper Setter. Generate a high-quality FULL-LENGTH Mock Paper for the following:
      Subject: ${subject}
      
      TECHNICAL ACCURACY & VOLUME MANDATE (CRITICAL):
      1. Quantity: Generate exactly 50 Questions covering the ENTIRE ${subject} syllabus (full course).
      2. Content: Mix questions from every major segment/chapter of the NCERT Class 12 curriculum.
      3. Symbols: Use LaTeX for ALL scientific and mathematical symbols (e.g., $E=mc^2$, $H_2O$, $OH^-$).
      4. Formatting: Professional "Printed Exam" Markdown with strict vertical spacing.

      FORMATTING MANDATE (CRITICAL):
      - OPTIONS STACKING: Every option (A, B, C, D) MUST be on its own line. DO NOT put options in a single paragraph.
      - VERTICAL SPACING: Add a double newline (\n\n) after every question and after the set of options before the next question starts.
      - CLEAR SEPARATION: Use a horizontal rule (---) before the Answer Key section.
      
      Structure:
      - Header: CUET (UG) 2026 | Full Course Mock Paper | ${subject} | 200 Marks | 60 Mins.
      - Section A: Fundamental Concepts (Q.1 - Q.30).
      - Section B: Numerical & Analytical Reasoning (Q.31 - Q.50).
      - Answer Key: Complete step-by-step logical solutions for all 50 questions at the bottom, clearly separated from the questions.

      Example Question Format:
      Q1. What is the SI unit of electric flux?
      A) Volt-meter
      B) Newton/Coulomb
      C) Weber
      D) Tesla

      Guidelines:
      - Strictly follow Class 12 NCERT for domain subjects.
      - Return ONLY the markdown content.`;

      const result = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [{ role: "user", parts: [{ text: prompt }] }]
      });

      res.json({ content: result.text });
    } catch (error: any) {
      console.error("Server Error [Mock Paper]:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
