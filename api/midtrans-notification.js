import { createClient } from "@supabase/supabase-js";
import crypto from "node:crypto";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();

  const { order_id, status_code, gross_amount, signature_key, transaction_status, fraud_status } = req.body || {};
  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  const expected = crypto.createHash("sha512")
    .update(`${order_id}${status_code}${gross_amount}${serverKey}`)
    .digest("hex");

  if (!signature_key || expected !== signature_key) return res.status(401).json({ error: "Invalid signature" });

  const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
  let paymentStatus = "pending";
  if (transaction_status === "settlement" || (transaction_status === "capture" && fraud_status === "accept")) paymentStatus = "paid";
  else if (["deny", "cancel", "expire"].includes(transaction_status)) paymentStatus = "failed";

  const { error } = await supabase.from("bookings")
    .update({ payment_status: paymentStatus, status: paymentStatus === "paid" ? "confirmed" : undefined })
    .eq("booking_code", order_id);

  if (error) return res.status(500).json({ error: "Database update failed" });
  return res.status(200).json({ received: true });
}
