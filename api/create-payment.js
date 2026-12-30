export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { bookingId, bookingCode, amount, customerName, customerPhone, serviceName } = req.body || {};
  if (!bookingId || !bookingCode || !amount || !customerName || !customerPhone) {
    return res.status(400).json({ error: "Data pembayaran belum lengkap." });
  }
  if (!process.env.MIDTRANS_SERVER_KEY) {
    return res.status(503).json({ error: "Midtrans belum dikonfigurasi. Tambahkan MIDTRANS_SERVER_KEY di Vercel." });
  }

  const production = process.env.MIDTRANS_IS_PRODUCTION === "true";
  const base = production ? "https://app.midtrans.com" : "https://app.sandbox.midtrans.com";
  const auth = Buffer.from(process.env.MIDTRANS_SERVER_KEY + ":").toString("base64");

  try {
    const response = await fetch(`${base}/snap/v1/transactions`, {
      method: "POST",
      headers: {
        "Accept": "application/json",
        "Content-Type": "application/json",
        "Authorization": `Basic ${auth}`
      },
      body: JSON.stringify({
        transaction_details: {
          order_id: bookingCode,
          gross_amount: Number(amount)
        },
        customer_details: {
          first_name: customerName,
          phone: customerPhone
        },
        item_details: [{
          id: String(bookingId),
          price: Number(amount),
          quantity: 1,
          name: String(serviceName || "Barber service").slice(0, 50)
        }],
        enabled_payments: ["qris"],
        callbacks: { finish: `${req.headers.origin || ""}/?booking=${encodeURIComponent(bookingCode)}` }
      })
    });

    const data = await response.json();
    if (!response.ok) return res.status(response.status).json({ error: data.message || "Gagal membuat pembayaran.", detail: data });
    return res.status(200).json({ token: data.token, redirect_url: data.redirect_url });
  } catch (error) {
    return res.status(500).json({ error: "Tidak dapat menghubungi payment gateway." });
  }
}
