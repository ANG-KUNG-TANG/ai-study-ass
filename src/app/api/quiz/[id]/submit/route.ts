import { withErrorHandler } from "@/server/middleware/error.middleware";
import { withAuth } from "@/server/middleware/auth.middleware";
import { submitQuizController } from "@/server/controller/quiz.controller";
export const POST = withErrorHandler(withAuth(submitQuizController));
