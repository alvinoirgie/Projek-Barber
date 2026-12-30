import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(url && key && !url.includes("YOUR_PROJECT"));
export const supabase = isSupabaseConfigured ? createClient(url, key) : null;

export const money = (value) => new Intl.NumberFormat("id-ID", {
  style: "currency", currency: "IDR", maximumFractionDigits: 0
}).format(Number(value || 0));

export const normalizePhone = (phone) => {
  let digits = String(phone || "").replace(/\D/g, "");
  if (digits.startsWith("0062")) digits = digits.slice(2);
  if (digits.startsWith("62")) digits = `0${digits.slice(2)}`;
  if (digits.startsWith("8")) digits = `0${digits}`;
  return digits;
};
export const waLink = (phone, message = "") => {
  const number = normalizePhone(phone).replace(/^0/, "62");
  return number ? `https://wa.me/${number}?text=${encodeURIComponent(message)}` : "#";
};
