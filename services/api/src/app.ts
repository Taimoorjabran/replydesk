import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import swaggerUi from "swagger-ui-express";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { requireApiKey, type KeyLookup } from "./middleware/apiKey.js";
import { contactsRouter, type ContactStore } from "./routes/contacts.js";
import { widgetRouter } from "./routes/widget.js";

export interface AppDeps {
  lookupKey: KeyLookup;
  contacts: ContactStore;
}

const openapiPath = fileURLToPath(new URL("../openapi.yaml", import.meta.url));

export function createApp(deps: AppDeps) {
  const app = express();
  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: "100kb" }));
  app.use(rateLimit({ windowMs: 60_000, limit: 120, standardHeaders: "draft-8", legacyHeaders: false }));

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  const spec = parse(readFileSync(openapiPath, "utf8"));
  app.use("/docs", swaggerUi.serve, swaggerUi.setup(spec));

  app.use("/widget", widgetRouter());
  app.use("/v1/contacts", requireApiKey(deps.lookupKey), contactsRouter(deps.contacts));

  return app;
}
