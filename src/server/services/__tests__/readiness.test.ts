import { GET } from "@/app/api/health/ready/route";
import { checkDBHealth } from "@/server/config/database";
import { getInfrastructureHealth } from "@/server/services/system-health.service";
jest.mock("@/server/config/database", () => ({
  connectDb: jest.fn(async () => ({})),
  checkDBHealth: jest.fn(),
}));
jest.mock("@/server/services/system-health.service", () => ({
  getInfrastructureHealth: jest.fn(),
}));

beforeEach(() => {
  jest.mocked(checkDBHealth).mockResolvedValue({ status: "ok", message: "ok" });
  jest.mocked(getInfrastructureHealth).mockResolvedValue({
    redis: { connected: true },
    workers: {
      studyGeneration: { online: true },
      pdfIngestion: { online: true },
    },
    queues: {
      studyGeneration: { available: true },
      pdfIngestion: { available: true },
    },
  } as Awaited<ReturnType<typeof getInfrastructureHealth>>);
});

it("reports readiness only when the database, queues, and workers are online", async () => {
  expect((await GET()).status).toBe(200);
  const health = await getInfrastructureHealth();
  health.workers.pdfIngestion.online = false;
  expect((await GET()).status).toBe(503);
  health.workers.pdfIngestion.online = true;
  health.queues.studyGeneration.available = false;
  expect((await GET()).status).toBe(503);
});

it("does not expose dependency errors", async () => {
  jest
    .mocked(checkDBHealth)
    .mockRejectedValueOnce(new Error("private hostname"));
  const response = await GET();
  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({ ready: false });
});
