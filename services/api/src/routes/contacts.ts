import { Router } from "express";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";

export interface Contact {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  tags: string[];
}

export const newContactSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  email: z.email().optional(),
  phone: z.string().min(5).max(30).optional(),
  tags: z.array(z.string().max(50)).max(20).default([]),
});
export type NewContact = z.infer<typeof newContactSchema>;

export interface ContactStore {
  list(workspaceId: string, limit: number): Promise<Contact[]>;
  create(workspaceId: string, input: NewContact): Promise<Contact>;
}

export function contactsRouter(store: ContactStore) {
  const router = Router();

  router.get("/", async (req, res) => {
    const limit = Math.min(Number(req.query.limit ?? 50) || 50, 200);
    res.json({ data: await store.list(req.workspaceId!, limit) });
  });

  router.post("/", async (req, res) => {
    const parsed = newContactSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "invalid_body", issues: parsed.error.issues });
      return;
    }
    res.status(201).json({ data: await store.create(req.workspaceId!, parsed.data) });
  });

  return router;
}

export const supabaseContactStore = (db: SupabaseClient): ContactStore => ({
  async list(workspaceId, limit) {
    const { data, error } = await db
      .from("contacts")
      .select("id, name, email, phone, tags")
      .eq("workspace_id", workspaceId)
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw error;
    return data;
  },
  async create(workspaceId, input) {
    const { data, error } = await db
      .from("contacts")
      .insert({ ...input, workspace_id: workspaceId })
      .select("id, name, email, phone, tags")
      .single();
    if (error) throw error;
    return data;
  },
});
