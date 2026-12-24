import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { hashKey } from "../src/middleware/apiKey.js";
import type { Contact, ContactStore } from "../src/routes/contacts.js";

const VALID_KEY = "rd_test_123";
const WORKSPACE = "ws-1";

function memoryStore(): ContactStore {
  const rows: (Contact & { workspaceId: string })[] = [];
  return {
    async list(workspaceId, limit) {
      return rows.filter((r) => r.workspaceId === workspaceId).slice(0, limit);
    },
    async create(workspaceId, input) {
      const row = { id: String(rows.length + 1), name: null, email: null, phone: null, ...input, workspaceId };
      rows.push(row);
      return row;
    },
  };
}

const app = createApp({
  lookupKey: async (h) => (h === hashKey(VALID_KEY) ? WORKSPACE : null),
  contacts: memoryStore(),
});

describe("API", () => {
  it("reports health", async () => {
    await request(app).get("/health").expect(200, { status: "ok" });
  });

  it("rejects requests without an API key", async () => {
    const res = await request(app).get("/v1/contacts").expect(401);
    expect(res.body.error).toBe("missing_api_key");
  });

  it("rejects an unknown API key", async () => {
    await request(app).get("/v1/contacts").set("Authorization", "Bearer nope").expect(401);
  });

  it("creates and lists contacts for the key's workspace", async () => {
    const auth = { Authorization: `Bearer ${VALID_KEY}` };
    await request(app)
      .post("/v1/contacts")
      .set(auth)
      .send({ name: "Aisha", email: "aisha@example.com", tags: ["vip"] })
      .expect(201);
    const res = await request(app).get("/v1/contacts").set(auth).expect(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].email).toBe("aisha@example.com");
  });

  it("validates the request body", async () => {
    await request(app)
      .post("/v1/contacts")
      .set("Authorization", `Bearer ${VALID_KEY}`)
      .send({ email: "not-an-email" })
      .expect(400);
  });
});
