import { z } from "zod";
import { HttpError, route } from "@/lib/api";
import { getSettings } from "@/lib/settings";
import { mailMode, sendMail } from "@/lib/mail";

const hits = new Map<string, number[]>();   // in-memory: 5 messages per hour per IP
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const schema = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(100),
  email: z.string().trim().email("Enter a valid email address.").max(200),
  message: z.string().trim().min(10, "Please write at least 10 characters.").max(3000, "Please keep the message under 3000 characters."),
});

export const POST = route({ auth: "none", body: schema }, async ({ req, body }) => {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 3_600_000);
  if (recent.length >= 5) throw new HttpError(429, "You have sent several messages already. Please try again in an hour.");
  recent.push(now);
  hits.set(ip, recent);
  const s = await getSettings();
  const to = s["store.email"]?.trim();
  if (!to) throw new HttpError(503, "This store has not set up an e-mail address yet, so your message could not be delivered. Please use the contact details shown on this page.");
  if (mailMode() === "log") throw new HttpError(503, "Sorry, your message could not be delivered because e-mail is not set up for this store. Please use the contact details shown on this page.");
  const ok = await sendMail({ to, subject: `Contact form: ${body.name}`, html: `<p><b>From:</b> ${esc(body.name)} (${esc(body.email)})</p><p style="white-space:pre-wrap">${esc(body.message)}</p>` });
  if (!ok) throw new HttpError(502, "Sorry, your message could not be delivered. Please use the contact details shown on this page.");
  return { ok: true };
});
