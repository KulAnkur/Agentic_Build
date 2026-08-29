import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { BuildStore, STAGE_NAMES } from "../src/buildStore.js";

describe("Agentic Build API", () => {
  it("reports health", async () => {
    const { app } = createApp();
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
    expect(typeof res.body.uptimeSeconds).toBe("number");
  });

  it("starts with no builds", async () => {
    const { app } = createApp();
    const res = await request(app).get("/api/builds");
    expect(res.status).toBe(200);
    expect(res.body.builds).toEqual([]);
  });

  it("creates a build", async () => {
    const { app } = createApp();
    const res = await request(app)
      .post("/api/builds")
      .send({ name: "web-app", branch: "feature/login" });
    expect(res.status).toBe(201);
    expect(res.body.build.name).toBe("web-app");
    expect(res.body.build.branch).toBe("feature/login");
    expect(res.body.build.status).toBe("queued");
    expect(res.body.build.stages).toHaveLength(STAGE_NAMES.length);
  });

  it("rejects a build without a name", async () => {
    const { app } = createApp();
    const res = await request(app).post("/api/builds").send({});
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/name/i);
  });

  it("returns 404 for an unknown build", async () => {
    const { app } = createApp();
    const res = await request(app).get("/api/builds/does-not-exist");
    expect(res.status).toBe(404);
  });

  it("runs a build to success across ticks", async () => {
    const store = new BuildStore();
    const { app } = createApp(store);

    const created = await request(app).post("/api/builds").send({ name: "api" });
    const id = created.body.build.id;

    await request(app).post(`/api/builds/${id}/run`);
    expect(store.get(id)?.status).toBe("running");

    // Advance through every stage plus the final completion tick.
    for (let i = 0; i < STAGE_NAMES.length + 1; i++) store.tick();

    const done = store.get(id);
    expect(done?.status).toBe("success");
    expect(done?.progress).toBe(100);
    expect(done?.stages.every((s) => s.status === "success")).toBe(true);
  });

  it("fails a build whose name contains 'fail' at the Test stage", async () => {
    const store = new BuildStore();
    const { app } = createApp(store);

    const created = await request(app)
      .post("/api/builds")
      .send({ name: "should-fail" });
    const id = created.body.build.id;
    await request(app).post(`/api/builds/${id}/run`);

    for (let i = 0; i < STAGE_NAMES.length + 1; i++) store.tick();

    const done = store.get(id);
    expect(done?.status).toBe("failed");
    const testStage = done?.stages.find((s) => s.name === "Test");
    expect(testStage?.status).toBe("failed");
  });
});
