import { Subject, QuizQuestion } from "../types";

export async function generatePracticeQuestions(subject: Subject, topic: string, count: number = 3): Promise<QuizQuestion[]> {
  try {
    const response = await fetch("/api/ai/questions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subject, topic, count }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || "Failed to generate questions");
    }

    return await response.json();
  } catch (error) {
    console.error("Error generating questions:", error);
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes("429") || message.toLowerCase().includes("quota") || message.toLowerCase().includes("limit")) {
      throw new Error("Target Rate Limit: Our AI tutor is helping many students right now. Please wait a minute and try again.");
    }
    throw new Error(`Generation Error: ${message.slice(0, 100)}... Please try again.`);
  }
}

export async function generateRevisionNotes(subject: Subject, topic: string): Promise<string> {
  try {
    const response = await fetch("/api/ai/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subject, topic }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || "Failed to generate notes");
    }

    const data = await response.json();
    return data.content || "Failed to generate notes. Please try again.";
  } catch (error) {
    console.error("Error generating notes:", error);
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes("429") || message.toLowerCase().includes("quota") || message.toLowerCase().includes("limit")) {
      return "Target Rate Limit: Our AI tutor is helping many students right now. Please wait a minute and try again.";
    }
    return `Generation Error: ${message.slice(0, 100)}... Please try again.`;
  }
}

export async function getRecentCurrentAffairs(): Promise<{ title: string; content: string; date: string }[]> {
  try {
    const response = await fetch("/api/ai/news");

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || "Failed to fetch news");
    }

    return await response.json();
  } catch (error) {
    console.error("Error fetching current affairs:", error);
    return [];
  }
}

export async function generateMockPaper(subject: string, type: 'PYQ' | 'Mock' = 'Mock'): Promise<string> {
  try {
    const response = await fetch("/api/ai/mock-paper", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subject, type }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || "Failed to generate paper");
    }

    const data = await response.json();
    return data.content || "Failed to generate paper. Please try again.";
  } catch (error) {
    console.error("Error generating mock paper:", error);
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes("429") || message.toLowerCase().includes("quota") || message.toLowerCase().includes("limit")) {
      return "Target Rate Limit: Our examiners are busy right now. Please wait a minute and try again.";
    }
    return `Generation Error: ${message.slice(0, 100)}... Please try again.`;
  }
}
