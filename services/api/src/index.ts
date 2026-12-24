import { createClient } from "@supabase/supabase-js";
import { createApp } from "./app.js";
import { supabaseKeyLookup } from "./middleware/apiKey.js";
import { supabaseContactStore } from "./routes/contacts.js";

const url = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required (see .env.example)");
  process.exit(1);
}

// Service-role client: bypasses RLS, so every query must be scoped to a workspace.
const db = createClient(url, serviceKey, { auth: { persistSession: false } });

const app = createApp({
  lookupKey: supabaseKeyLookup(db),
  contacts: supabaseContactStore(db),
});

const port = Number(process.env.API_PORT ?? 4000);
app.listen(port, () => console.log(`ReplyDesk API on http://localhost:${port} (docs at /docs)`));
