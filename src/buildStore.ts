import { randomUUID } from "node:crypto";

export type BuildStatus = "queued" | "running" | "success" | "failed";
export type StageStatus = "pending" | "running" | "success" | "failed";

export interface Stage {
  name: string;
  status: StageStatus;
  startedAt: string | null;
  finishedAt: string | null;
}

export interface Build {
  id: string;
  name: string;
  branch: string;
  status: BuildStatus;
  stages: Stage[];
  progress: number;
  createdAt: string;
  updatedAt: string;
}

export const STAGE_NAMES = ["Checkout", "Install", "Build", "Test", "Deploy"] as const;

/**
 * In-memory pipeline store. Builds progress one stage at a time on each `tick`,
 * which lets the HTTP layer drive a timer while tests advance state deterministically.
 */
export class BuildStore {
  private builds = new Map<string, Build>();

  private static makeStages(): Stage[] {
    return STAGE_NAMES.map((name) => ({
      name,
      status: "pending",
      startedAt: null,
      finishedAt: null,
    }));
  }

  create(name: string, branch = "main"): Build {
    const now = new Date().toISOString();
    const build: Build = {
      id: randomUUID(),
      name,
      branch,
      status: "queued",
      stages: BuildStore.makeStages(),
      progress: 0,
      createdAt: now,
      updatedAt: now,
    };
    this.builds.set(build.id, build);
    return build;
  }

  get(id: string): Build | undefined {
    return this.builds.get(id);
  }

  list(): Build[] {
    return [...this.builds.values()].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    );
  }

  start(id: string): Build | undefined {
    const build = this.builds.get(id);
    if (!build) return undefined;
    if (build.status === "running") return build;
    build.status = "running";
    build.updatedAt = new Date().toISOString();
    return build;
  }

  /**
   * Advance every running build by a single stage. A build whose name contains
   * "fail" fails at the Test stage, which exercises the failure path in demos and tests.
   */
  tick(): void {
    for (const build of this.builds.values()) {
      if (build.status !== "running") continue;
      this.advance(build);
    }
  }

  private advance(build: Build): void {
    const now = new Date().toISOString();
    const current = build.stages.find((s) => s.status === "running");

    if (current) {
      const shouldFail =
        current.name === "Test" && /fail/i.test(build.name);
      current.status = shouldFail ? "failed" : "success";
      current.finishedAt = now;
      if (shouldFail) {
        build.status = "failed";
        build.progress = this.computeProgress(build);
        build.updatedAt = now;
        return;
      }
    }

    const next = build.stages.find((s) => s.status === "pending");
    if (next) {
      next.status = "running";
      next.startedAt = now;
    } else {
      build.status = "success";
    }

    build.progress = this.computeProgress(build);
    build.updatedAt = now;
  }

  private computeProgress(build: Build): number {
    const done = build.stages.filter((s) => s.status === "success").length;
    return Math.round((done / build.stages.length) * 100);
  }
}
