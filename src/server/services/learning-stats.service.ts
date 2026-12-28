import { Quiz } from "@/server/models/Quiz";
import { Flashcard } from "@/server/models/Flashcard";
import { Note } from "@/server/models/Note";
import { getQuiz } from "@/server/services/quiz/quiz.service";
import { NotFoundError, ValidationError } from "@/server/utils/errors";

export async function submitQuiz(
  id: string,
  userId: string,
  answers: Record<string, string>,
) {
  const quiz = (await getQuiz(id, userId)).toJSON();
  if (
    Object.keys(answers).length !== quiz.questions.length ||
    quiz.questions.some((q) => !answers[q.id]?.trim())
  ) {
    throw new ValidationError("Submit one answer for each question");
  }
  const correct = quiz.questions.filter(
    (q) => answers[q.id].trim().toLowerCase() === q.answer.trim().toLowerCase(),
  ).length;
  const total = quiz.questions.length;
  // Store one result per current quiz. Retries replace the score without inflating totals.
  const result = await Quiz.updateOne(
    { _id: id, userId },
    {
      $set: { scorePercent: (100 * correct) / total, completedAt: new Date() },
    },
  );
  if (!result.matchedCount) throw new NotFoundError("Quiz");
  return { correct, total };
}

export async function getLearningStats(userId: string) {
  const [notesUploaded, cardsReviewed, [quizStats]] = await Promise.all([
    Note.countDocuments({ userId }),
    Flashcard.countDocuments({ userId, reviewCount: { $gt: 0 } }),
    Quiz.aggregate<{ completed: number; average: number }>([
      { $match: { userId, scorePercent: { $type: "number" } } },
      {
        $group: {
          _id: null,
          completed: { $sum: 1 },
          average: { $avg: "$scorePercent" },
        },
      },
    ]),
  ]);
  return {
    notesUploaded,
    cardsReviewed,
    quizzesCompleted: quizStats?.completed ?? 0,
    averageScore: quizStats ? Math.round(quizStats.average) : null,
  };
}
