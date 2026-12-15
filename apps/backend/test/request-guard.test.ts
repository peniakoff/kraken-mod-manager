import { createApp } from "../src/app.js";
import { apiErrorSchema } from "@kraken/contracts";
import request from "supertest";
import { describe, expect, it } from "vitest";

const app = createApp("test-version");

describe("loopback request guard", () => {
  describe("Host header", () => {
    it.each(["127.0.0.1:31415", "localhost:5173", "LOCALHOST", "[::1]:31415"])("accepts loopback host %s", async (host) => {
      const response = await request(app).get("/api/v1/health").set("Host", host);

      expect(response.status).toBe(200);
    });

    it.each(["evil.example", "evil.example:31415", "127.0.0.1.evil.example", "192.168.1.10:31415", "[::1]evil", "localhost:70000"])(
      "rejects a request addressed to %s (DNS rebinding)",
      async (host) => {
        const response = await request(app).get("/api/v1/health").set("Host", host);

        expect(response.status).toBe(403);
        expect(apiErrorSchema.parse(response.body).code).toBe("FORBIDDEN_HOST");
      },
    );

    it("rejects non-API paths too, so a rebound page cannot load the UI", async () => {
      const response = await request(app).get("/").set("Host", "evil.example");

      expect(response.status).toBe(403);
    });
  });

  describe("cross-origin state changes", () => {
    it("rejects a POST from another origin", async () => {
      const response = await request(app)
        .post("/api/v1/jobs/clear-finished")
        .set("Origin", "https://evil.example");

      expect(response.status).toBe(403);
      expect(apiErrorSchema.parse(response.body).code).toBe("FORBIDDEN_ORIGIN");
    });

    it("rejects a POST from another local port", async () => {
      const response = await request(app)
        .post("/api/v1/jobs/clear-finished")
        .set("Host", "127.0.0.1:31415")
        .set("Origin", "http://127.0.0.1:8080");

      expect(response.status).toBe(403);
    });

    it.each(["null", "not a url"])("rejects a POST with Origin %s", async (origin) => {
      const response = await request(app).post("/api/v1/jobs/clear-finished").set("Origin", origin);

      expect(response.status).toBe(403);
    });

    it("rejects a POST from a page on another local port, marked same-site", async () => {
      const response = await request(app).post("/api/v1/jobs/clear-finished").set("Sec-Fetch-Site", "same-site");

      expect(response.status).toBe(403);
    });

    it("rejects an https Origin for the same host", async () => {
      const response = await request(app)
        .post("/api/v1/jobs/clear-finished")
        .set("Host", "127.0.0.1:31415")
        .set("Origin", "https://127.0.0.1:31415");

      expect(response.status).toBe(403);
    });

    it("treats the default port in Origin as the same origin", async () => {
      const response = await request(app)
        .post("/api/v1/jobs/clear-finished")
        .set("Host", "localhost")
        .set("Origin", "http://localhost:80");

      expect(response.status).not.toBe(403);
    });

    it("rejects a POST that the browser marks as cross-site without an Origin", async () => {
      const response = await request(app).post("/api/v1/jobs/clear-finished").set("Sec-Fetch-Site", "cross-site");

      expect(response.status).toBe(403);
      expect(apiErrorSchema.parse(response.body).code).toBe("FORBIDDEN_ORIGIN");
    });

    it.each([
      ["put", "/api/v1/config"],
      ["patch", "/api/v1/config"],
      ["delete", "/api/v1/jobs/unknown"],
    ] as const)("checks %s requests", async (method, path) => {
      const response = await request(app)[method](path).set("Origin", "https://evil.example");

      expect(response.status).toBe(403);
    });

    it("accepts a same-origin POST, including through the dev proxy", async () => {
      const response = await request(app)
        .post("/api/v1/jobs/clear-finished")
        .set("Host", "127.0.0.1:5173")
        .set("Origin", "http://127.0.0.1:5173")
        .set("Sec-Fetch-Site", "same-origin");

      expect(response.status).not.toBe(403);
    });

    it("accepts a POST without browser headers, as sent by command-line clients", async () => {
      const response = await request(app).post("/api/v1/jobs/clear-finished");

      expect(response.status).not.toBe(403);
    });

    it("does not check the Origin of read-only requests", async () => {
      const response = await request(app).get("/api/v1/health").set("Origin", "https://evil.example");

      expect(response.status).toBe(200);
    });
  });
});
