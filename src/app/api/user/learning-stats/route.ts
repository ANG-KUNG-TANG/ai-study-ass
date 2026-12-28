import { withErrorHandler } from "@/server/middleware/error.middleware";
import { withAuth } from "@/server/middleware/auth.middleware";
import { successResponse } from "@/server/utils/response";
import { getLearningStats } from "@/server/services/learning-stats.service";

export const GET = withErrorHandler(
  withAuth(async (_req, _ctx, auth) =>
    successResponse(await getLearningStats(auth.userId)),
  ),
);
