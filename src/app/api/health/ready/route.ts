import { NextResponse } from "next/server";
import { connectDb, checkDBHealth } from "@/server/config/database";
import { getInfrastructureHealth } from "@/server/services/system-health.service";

export const dynamic = "force-dynamic";

async function checkReadiness() {
  const [db, infra] = await Promise.all([
    connectDb().then(() => checkDBHealth()),
    getInfrastructureHealth(),
  ]);
  return (
    db.status === "ok" &&
    infra.redis.connected &&
    infra.queues.pdfIngestion.available &&
    infra.queues.studyGeneration.available &&
    infra.workers.pdfIngestion.online &&
    infra.workers.studyGeneration.online
  );
}

// Share concurrent polls and bound the time and work spent on an outage.
let pending: Promise<boolean> | undefined;
export async function GET() {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    pending ??= checkReadiness()
      .catch(() => false)
      .finally(() => {
        pending = undefined;
      });
    const ready = await Promise.race([
      pending,
      new Promise<boolean>((resolve) => {
        timer = setTimeout(() => resolve(false), 4000);
      }),
    ]);
    return NextResponse.json(
      { ready },
      { status: ready ? 200 : 503, headers: { "Cache-Control": "no-store" } },
    );
  } finally {
    clearTimeout(timer);
  }
}
