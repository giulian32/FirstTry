import { randomUUID } from "node:crypto";

const MAX_BODY = 24_000;
const RETENTION_DAYS = Number(process.env.RETENTION_DAYS || 7);

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  if (!process.env.TELEGRAM_BOT_TOKEN || !process.env.TELEGRAM_CHAT_ID) {
    return res.status(503).json({ error: "Report delivery is not configured" });
  }
  let body = req.body;
  if (typeof body === "string") {
    if (body.length > MAX_BODY) return res.status(413).json({ error: "Report too large" });
    try { body = JSON.parse(body); } catch { return res.status(400).json({ error: "Invalid JSON" }); }
  }
  if (!body || body.consent !== true || typeof body.report !== "string") {
    return res.status(400).json({ error: "Explicit consent and report are required" });
  }
  if (body.report.length > MAX_BODY) return res.status(413).json({ error: "Report too large" });
  const id = randomUUID();
  const createdAt = new Date().toISOString();
  const expiresAt = new Date(Date.now() + Math.max(1, Math.min(RETENTION_DAYS, 30)) * 86400000).toISOString();

  // Telegram is an external recipient. Do not silently add request IP or other headers.
  const text = `DEVICE_INSPECTOR report\nID: ${id}\nReceived: ${createdAt}\nExpires: ${expiresAt}\n\n${body.report}`;
  const telegram = await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: process.env.TELEGRAM_CHAT_ID, text: text.slice(0, 3900), disable_web_page_preview: true })
  });
  if (!telegram.ok) return res.status(502).json({ error: "Telegram delivery failed; report not accepted" });

  // Optional durable database storage is intentionally not simulated.
  // Configure a real database adapter before claiming reports are retained.
  if (process.env.REPORTS_KV_REST_API_URL && process.env.REPORTS_KV_REST_API_TOKEN) {
    const key = `device-inspector:report:${id}`;
    const value = JSON.stringify({ id, createdAt, expiresAt, report: body.report });
    const endpoint = `${process.env.REPORTS_KV_REST_API_URL.replace(/\/$/, "")}/set/${encodeURIComponent(key)}/${encodeURIComponent(value)}?EX=${Math.max(1, Math.min(RETENTION_DAYS, 30)) * 86400}`;
    const saved = await fetch(endpoint, { headers: { Authorization: `Bearer ${process.env.REPORTS_KV_REST_API_TOKEN}` } });
    if (!saved.ok) return res.status(502).json({ error: "Telegram notified, but database save failed" });
  }
  return res.status(200).json({ ok: true, id, expiresAt, stored: Boolean(process.env.REPORTS_KV_REST_API_URL && process.env.REPORTS_KV_REST_API_TOKEN) });
}