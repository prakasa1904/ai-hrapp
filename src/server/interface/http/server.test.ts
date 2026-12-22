import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { createApp } from "./app.js";
import { createPeopleHubServer } from "./server.js";
import { buildTestContext } from "../../infrastructure/tests/context.js";
import { errorResponseSchema, healthResponseSchema } from "../../../shared/contracts/health.js";

const UUID = "11111111-1111-4111-8111-111111111111";

describe("production server", () => {
  let ctx: ReturnType<typeof buildTestContext>;
  let staticRoot: string;

  beforeEach(async () => {
    ctx = buildTestContext();
    staticRoot = await mkdtemp(path.join(tmpdir(), "people-hub-"));
    await mkdir(path.join(staticRoot, "assets"));
    await writeFile(path.join(staticRoot, "index.html"), "<html><body>app</body></html>");
    await writeFile(path.join(staticRoot, "assets", "app-a1b2c3d4e5f6.js"), "console.log('app');");
  });

  afterEach(async () => {
    await rm(staticRoot, { recursive: true, force: true });
    ctx.db.close();
  });

  async function startServer() {
    const app = createApp({
      dashboard: ctx.useCases.dashboard,
      departments: ctx.useCases.departments,
      employees: ctx.useCases.employees,
      leaveRequests: ctx.useCases.leaveRequests,
    });
    const server = createPeopleHubServer({ app, port: 0, dev: false, staticRoot });
    const handle = server.listen();
    await new Promise<void>((resolve) => {
      handle.on("listening", () => {
        resolve();
      });
    });
    const address = handle.address();
    const port = typeof address === "object" && address !== null ? address.port : 0;
    return { server, baseUrl: `http://127.0.0.1:${port}` };
  }

  it("serves index.html for the root and SPA routes", async () => {
    const { server, baseUrl } = await startServer();
    try {
      const root = await fetch(`${baseUrl}/`);
      expect(root.status).toBe(200);
      expect(await root.text()).toContain("<html>");
      expect(root.headers.get("cache-control")).toContain("max-age=0");

      const spaRoute = await fetch(`${baseUrl}/employees`);
      expect(spaRoute.status).toBe(200);
      expect(await spaRoute.text()).toContain("<html>");
    } finally {
      await server.close();
    }
  });

  it("serves hashed assets with a long immutable cache", async () => {
    const { server, baseUrl } = await startServer();
    try {
      const asset = await fetch(`${baseUrl}/assets/app-a1b2c3d4e5f6.js`);
      expect(asset.status).toBe(200);
      expect(asset.headers.get("content-type")).toContain("javascript");
      expect(asset.headers.get("cache-control")).toContain("immutable");
    } finally {
      await server.close();
    }
  });

  it("returns JSON 404 for missing assets and unknown /api paths", async () => {
    const { server, baseUrl } = await startServer();
    try {
      const missingAsset = await fetch(`${baseUrl}/assets/missing-a1b2c3d4.js`);
      expect(missingAsset.status).toBe(404);
    expect(errorResponseSchema.parse(await missingAsset.json()).error.code).toBe("not_found");

      const missingApi = await fetch(`${baseUrl}/api/missing`, { headers: { accept: "application/json" } });
      expect(missingApi.status).toBe(404);
    expect(errorResponseSchema.parse(await missingApi.json()).error.code).toBe("not_found");
    } finally {
      await server.close();
    }
  });

  it("serves the API on the same origin", async () => {
    const { server, baseUrl } = await startServer();
    try {
      const health = await fetch(`${baseUrl}/api/health`);
      expect(health.status).toBe(200);
    expect(healthResponseSchema.parse(await health.json())).toEqual({ status: "ok" });

      const dashboard = await fetch(`${baseUrl}/api/dashboard`);
      expect(dashboard.status).toBe(200);

      const notFoundId = await fetch(`${baseUrl}/api/departments/${UUID}`);
      expect(notFoundId.status).toBe(404);
    } finally {
      await server.close();
    }
  });
});
