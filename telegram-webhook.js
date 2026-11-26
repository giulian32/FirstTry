export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).send("Method not allowed");
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!secret || req.headers["x-telegram-bot-api-secret-token"] !== secret) return res.status(401).send("Unauthorized");
  const update = req.body || {};
  const message = update.message;
  if (!message?.text || !message.chat?.id) return res.status(200).send("OK");
  const allowed = String(process.env.TELEGRAM_CHAT_ID || "");
  if (String(message.chat.id) !== allowed) return res.status(200).send("OK");
  const command = message.text.trim().split(/\s+/)[0].split("@")[0];
  let reply = "Commands: /start, /help, /status";
  if (command === "/start" || command === "/help") reply = "DEVICE_INSPECTOR admin bot. /status shows configuration status. Reports are sent only after visitor consent.";
  if (command === "/status") reply = `DEVICE_INSPECTOR status\nTelegram configured: ${Boolean(process.env.TELEGRAM_BOT_TOKEN)}\nReport storage configured: ${Boolean(process.env.REPORTS_KV_REST_API_URL && process.env.REPORTS_KV_REST_API_TOKEN)}\nRetention days: ${Math.max(1, Math.min(Number(process.env.RETENTION_DAYS || 7), 30))}`;
  await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: message.chat.id, text: reply })
  });
  return res.status(200).send("OK");
}