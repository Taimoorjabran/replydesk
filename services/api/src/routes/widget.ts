import { Router } from "express";
import { z } from "zod";

const messageSchema = z.object({
  workspace: z.string().min(1),
  visitorId: z.string().min(1).max(100),
  text: z.string().min(1).max(4000),
});

/**
 * Endpoints the embeddable widget calls. For now it echoes a canned reply;
 * next step: store the message, ask the AI service and broadcast via Realtime.
 */
export function widgetRouter() {
  const router = Router();

  router.post("/messages", (req, res) => {
    const parsed = messageSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "invalid_body" });
      return;
    }
    res.status(202).json({
      reply: "Thanks for your message! A team member will be with you shortly.",
      from: "bot",
    });
  });

  return router;
}
