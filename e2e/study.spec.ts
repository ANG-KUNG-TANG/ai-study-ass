import { test, expect } from "@playwright/test";
import { spawn, type ChildProcess } from "node:child_process";
import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { environment } from "./environment";

const workers: ChildProcess[] = [];
const userId = randomUUID(),
  noteId = randomUUID(),
  password = "Quiz!" + randomUUID();
const email = userId + "@example.com";
const quizId = new mongoose.Types.ObjectId();
const db = mongoose.createConnection();

test.beforeAll(async () => {
  await db.openUri(environment.MONGODB_URI, { serverSelectionTimeoutMS: 4000 });
  for (const worker of ["study-generation", "pdf-ingestion"]) {
    workers.push(
      spawn(
        process.execPath,
        ["--import", "tsx", "src/server/workers/" + worker + ".worker.ts"],
        {
          env: { ...process.env, ...environment },
          stdio: ["ignore", "ignore", "inherit"],
        },
      ),
    );
  }
  const now = new Date();
  await db
    .collection<{ _id: string; [field: string]: unknown }>("users")
    .insertOne({
      _id: userId,
      email,
      name: "Test Learner",
      passwordHash: await bcrypt.hash(password, 5),
      role: "user",
      emailVerified: true,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });
  await db
    .collection<{ _id: string; [field: string]: unknown }>("notes")
    .insertOne({
      _id: noteId,
      userId,
      title: "Networking",
      fileName: "networking.pdf",
      fileType: "pdf",
      fileSize: 1024,
      content: "Routers forward packets between networks.",
      adminStatus: "active",
      createdAt: now,
      updatedAt: now,
    });
  await db.collection("quizzes").insertOne({
    _id: quizId,
    noteId,
    userId,
    createdAt: now,
    questions: [
      {
        question: "What forwards packets between networks?",
        questionType: "multiple_choice",
        options: ["A router", "A cable"],
        answer: "A router",
      },
      {
        question: "A router is a cable.",
        questionType: "true_false",
        options: ["True", "False"],
        answer: "False",
      },
    ],
  });
  await db
    .collection<{ _id: string; [field: string]: unknown }>("flashcards")
    .insertOne({
      _id: randomUUID(),
      noteId,
      userId,
      front: "Router",
      back: "Forwards packets",
      difficulty: "easy",
      reviewCount: 2,
      createdAt: now,
      updatedAt: now,
    });
});

test.afterAll(async () => {
  for (const worker of workers) worker.kill("SIGTERM");
  if (db.readyState === 1) {
    for (const name of [
      "notes",
      "quizzes",
      "flashcards",
      "studygenerations",
      "intelligences",
      "groundedknowledges",
    ])
      await db.collection(name).deleteMany({ userId });
    await db
      .collection<{ _id: string; [field: string]: unknown }>("users")
      .deleteOne({ _id: userId });
  }
  await db.close();
});

test("student submits a quiz and sees a persisted score on the dashboard", async ({
  page,
  request,
}) => {
  expect((await request.get("/api/user/learning-stats")).status()).toBe(401);
  await page.goto("/student/dashboard");
  await expect(page).toHaveURL(/auth\/login/);
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(password);
  await page.locator('button[type="submit"]').click();
  await expect(page).toHaveURL(/student\/dashboard/, { timeout: 15000 });
  await expect(
    page.getByText("Networking", { exact: true }).first(),
  ).toBeVisible();
  await page.goto("/student/notes/" + noteId + "/quiz");
  const submit = page.getByRole("button", { name: "Submit quiz" });
  await expect(submit).toBeDisabled();
  await page.getByLabel("A router", { exact: true }).check();
  await page.getByLabel("True", { exact: true }).check();
  await submit.click();
  await expect(page.getByText("1 / 2", { exact: true })).toBeVisible();
  await page.goto("/student/dashboard");
  await expect(page.getByText("50%", { exact: true })).toBeVisible();
});

test("API regrades retries, isolates users and processes a PDF with both real workers", async ({
  page,
  request,
}) => {
  await expect
    .poll(async () => (await request.get("/api/health/ready")).status(), {
      timeout: 25000,
    })
    .toBe(200);
  const login = await request.post("/api/auth/login", {
    data: { email, password },
  });
  expect(login.status()).toBe(200);
  const headers = {
    Authorization: "Bearer " + (await login.json()).data.accessToken,
  };
  const endpoint = "/api/quiz/" + quizId + "/submit";
  const answers = { [quizId + "-q0"]: "A router", [quizId + "-q1"]: "False" };
  expect(
    (await request.post(endpoint, { headers, data: { answers: {} } })).status(),
  ).toBe(422);
  const otherId = new mongoose.Types.ObjectId();
  await db.collection("quizzes").insertOne({
    _id: otherId,
    userId: "other-" + userId,
    noteId,
    scorePercent: 0,
  });
  try {
    expect(
      (
        await request.post("/api/quiz/" + otherId + "/submit", {
          headers,
          data: { answers },
        })
      ).status(),
    ).toBe(404);
    for (let n = 0; n < 2; n++) {
      const result = await request.post(endpoint, {
        headers,
        data: { answers },
      });
      expect((await result.json()).data).toEqual({ correct: 2, total: 2 });
    }
    const stats = await request.get("/api/user/learning-stats", { headers });
    expect((await stats.json()).data).toEqual({
      notesUploaded: 1,
      quizzesCompleted: 1,
      averageScore: 100,
      cardsReviewed: 1,
    });
  } finally {
    await db.collection("quizzes").deleteOne({ _id: otherId });
  }

  await page.setContent(`<h1>Network fundamentals</h1>
 <p>Routers forward packets between networks by selecting a route based on the destination address. Each router maintains a routing table that describes the paths available to reach other networks. A default route is used when there is no more specific route.</p>
 <h2>Switching and addressing</h2><p>A switch forwards Ethernet frames within a local network. Switches learn the source address of incoming frames and store it in a forwarding table. Ethernet addresses identify individual network interfaces. A broadcast frame is delivered to all ports in the same broadcast domain except the incoming port.</p>
 <h2>Preventing loops</h2><p>Spanning Tree Protocol prevents switching loops by blocking redundant paths. The root bridge is selected using the lowest bridge identifier. A redundant link can become active if the primary link fails.</p>`);
  const buffer = await page.pdf();
  const upload = await request.post("/api/upload", {
    headers,
    multipart: {
      file: { name: "network.pdf", mimeType: "application/pdf", buffer },
    },
  });
  expect(upload.status()).toBe(201);
  const id = (await upload.json()).data.id;
  await expect
    .poll(
      async () =>
        (
          await db
            .collection("studygenerations")
            .findOne({ noteId: id, userId })
        )?.stage,
      { timeout: 45000 },
    )
    .toBe("complete");
  const note = await db
    .collection<{ _id: string; [field: string]: unknown }>("notes")
    .findOne({ _id: id, userId });
  expect(note?.content).toContain("Routers forward packets");
  expect(note?.summary).toEqual(expect.any(String));
  expect(note?.summary).toContain(
    "Ethernet addresses identify individual network interfaces.",
  );
  expect(note?.summary).toContain(
    "A redundant link can become active if the primary link fails.",
  );
  expect(note?.summary).not.toMatch(
    /^- (Switching and addressing|Preventing loops)$/m,
  );
  const generated = await request.post("/api/quiz/generate", {
    headers,
    data: {
      noteId: id,
      questionCount: 3,
      questionTypes: ["true_false", "multiple_choice"],
    },
  });
  expect(generated.status()).toBe(201);
  const questions = (await generated.json()).data.questions;
  expect(questions.length).toBeGreaterThan(0);
  expect(questions.length).toBeLessThanOrEqual(3);
  for (const question of questions) {
    expect(question.options).toContain(question.answer);
    expect(question.explanation).toBeTruthy();
  }
});
