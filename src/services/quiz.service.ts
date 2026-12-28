import { apiFetch } from "@/lib/api";
import type { Quiz, GenerateQuizOptions } from "@/types/quiz";

export function generateQuiz(
  noteId: string,
  options: GenerateQuizOptions = {},
): Promise<Quiz> {
  return apiFetch<Quiz>("/quiz/generate", {
    method: "POST",
    body: JSON.stringify({ noteId, ...options }),
  });
}

export function listQuizzesByNote(noteId: string): Promise<Quiz[]> {
  return apiFetch<Quiz[]>(`/quiz/note/${noteId}`);
}

export function deleteQuiz(id: string): Promise<void> {
  return apiFetch<void>(`/quiz/${id}`, { method: "DELETE" });
}

export function submitQuiz(id: string, answers: Record<string, string>) {
  return apiFetch<{ correct: number; total: number }>(
    "/quiz/" + id + "/submit",
    { method: "POST", body: JSON.stringify({ answers }) },
  );
}

export function getLearningStats() {
  return apiFetch<{
    notesUploaded: number;
    quizzesCompleted: number;
    averageScore: number | null;
    cardsReviewed: number;
  }>("/user/learning-stats");
}
