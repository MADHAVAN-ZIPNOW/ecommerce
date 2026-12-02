import { db } from "@/lib/db";
import { sendMail } from "@/lib/mail";
import { getSettings } from "@/lib/settings";
import { rupees, fmtDate } from "@/lib/utils";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const STATUS_TEXT: Record<string, string> = {
  PLACED: "We have received your order.", CONFIRMED: "Your order is confirmed and is being packed.", SHIPPED: "Your order is on its way.",
  DELIVERED: "Your order was delivered. We hope you love it!", CANCELLED: "Your order was cancelled.", RETURNED: "Your return was received.",
};

async function load(orderId: string) {
  const [o, s] = await Promise.all([db.order.findUnique({ where: { id: orderId }, include: { items: true } }), getSettings()]);
  return o ? { o, s } : null;
}
const table = (o: NonNullable<Awaited<ReturnType<typeof load>>>["o"]) =>
  `<table style="border-collapse:collapse;width:100%;font-size:14px;margin:12px 0">${o.items.map((i) => `<tr><td style="padding:6px 0">${esc(i.name)} × ${i.qty}</td><td style="text-align:right">${rupees(i.price * i.qty)}</td></tr>`).join("")}
  <tr><td style="padding-top:8px;border-top:1px solid #e7e5e0;color:#6b6b66">Subtotal</td><td style="text-align:right;border-top:1px solid #e7e5e0;padding-top:8px">${rupees(o.subtotal)}</td></tr>
  ${o.discount ? `<tr><td style="color:#6b6b66">Discount</td><td style="text-align:right">−${rupees(o.discount)}</td></tr>` : ""}
  <tr><td style="color:#6b6b66">Shipping</td><td style="text-align:right">${o.shipping ? rupees(o.shipping) : "Free"}</td></tr>
  <tr><td style="padding-top:6px"><b>Total</b></td><td style="text-align:right;padding-top:6px"><b>${rupees(o.total)}</b></td></tr></table>`;

/** E-mail to the shopper when an order is placed. Never throws: a mail problem must never block an order. */
export async function sendOrderPlacedEmail(orderId: string) {
  try {
    const d = await load(orderId);
    if (!d) return;
    const { o, s } = d;
    const link = `${process.env.APP_URL ?? ""}/order/${o.number}`;
    await sendMail({ to: o.email, subject: `Order ${o.number} confirmed`, html: `<h2 style="margin:0 0 8px">Thank you for your order!</h2><p>Your order <b>${o.number}</b> was placed on ${fmtDate(o.createdAt)}. Payment: ${o.paymentMethod === "COD" ? "Cash on Delivery" : o.paymentStatus === "PAID" ? "Paid online" : "Online (pending)"}.</p>${table(o)}<p><a href="${link}" style="background:#d4a03a;color:#111;padding:10px 18px;border-radius:8px;text-decoration:none;display:inline-block">Track your order</a></p><p style="color:#6b6b66;font-size:12px">${esc(s["store.name"] ?? "")}</p>` });
    if (s["store.email"]) await sendMail({ to: s["store.email"], subject: `New order ${o.number} (${rupees(o.total)})`, html: `<p>A new order was placed by ${esc(o.email)} (${esc(o.phone)}).</p>${table(o)}<p><a href="${process.env.APP_URL ?? ""}/admin/orders">Open the admin console</a></p>` });
  } catch (e) { console.error("[order-mail] placed", e); }
}

/** E-mail to the shopper when the status of an order changes (confirmed, shipped, delivered, cancelled…). */
export async function sendOrderStatusEmail(orderId: string) {
  try {
    const d = await load(orderId);
    if (!d) return;
    const { o } = d;
    const link = `${process.env.APP_URL ?? ""}/order/${o.number}`;
    const courier = [o.carrier && `<b>Courier:</b> ${esc(o.carrier)}`, o.trackingNumber && `<b>Tracking number:</b> ${esc(o.trackingNumber)}`, o.eta && `<b>Expected by:</b> ${fmtDate(o.eta, "EEE, dd MMM yyyy")}`].filter(Boolean).join("<br>");
    const track = o.trackingUrl && /^https?:\/\//i.test(o.trackingUrl) ? `<p><a href="${esc(o.trackingUrl)}">Track with the courier</a></p>` : "";
    await sendMail({ to: o.email, subject: `Order ${o.number}: ${o.status.toLowerCase()}`, html: `<p>${STATUS_TEXT[o.status] ?? "Your order was updated."}</p>${courier ? `<p>${courier}</p>` : ""}${track}${o.trackingNote ? `<p><b>Shipping details:</b> ${esc(o.trackingNote)}</p>` : ""}<p><a href="${link}" style="background:#d4a03a;color:#111;padding:10px 18px;border-radius:8px;text-decoration:none;display:inline-block">View order</a></p>` });
  } catch (e) { console.error("[order-mail] status", e); }
}
