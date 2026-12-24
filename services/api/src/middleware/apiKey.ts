import { createHash } from "node:crypto";
import type { RequestHandler } from "express";
import type { SupabaseClient } from "@supabase/supabase-js";

/** Returns the workspace id that owns this key hash, or null. */
export type KeyLookup = (keyHash: string) => Promise<string | null>;

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      workspaceId?: string;
    }
  }
}

export const hashKey = (key: string) => createHash("sha256").update(key).digest("hex");

/** Accepts `Authorization: Bearer rd_live_...` and attaches the key's workspace to the request. */
export function requireApiKey(lookup: KeyLookup): RequestHandler {
  return async (req, res, next) => {
    const header = req.header("authorization") ?? "";
    const key = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
    if (!key) {
      res.status(401).json({ error: "missing_api_key" });
      return;
    }
    const workspaceId = await lookup(hashKey(key));
    if (!workspaceId) {
      res.status(401).json({ error: "invalid_api_key" });
      return;
    }
    req.workspaceId = workspaceId;
    next();
  };
}

export const supabaseKeyLookup =
  (db: SupabaseClient): KeyLookup =>
  async (keyHash) => {
    const { data } = await db
      .from("api_keys")
      .select("workspace_id")
      .eq("key_hash", keyHash)
      .maybeSingle();
    return data?.workspace_id ?? null;
  };
