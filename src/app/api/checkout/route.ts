import { NextResponse } from "next/server";
import { PREORDER, bySlug, givingLine } from "@/data/shop";
import { SHOP_LIVE } from "@/data/site";

export const runtime = "nodejs";

/**
 * Buy button to Stripe Checkout (hosted). A plain form post, so it works
 * with JavaScript off; the answer is a 303 to Stripe's page.
 *
 * Price and name resolve SERVER-SIDE from src/data/shop.ts; the form sends
 * only a slug and a size, so a tampered post cannot invent a price. Raw
 * fetch against Stripe's API rather than the SDK: one call, one shape, no
 * dependency to keep current.
 *
 * Until SHOP_LIVE (STRIPE_SECRET_KEY and SHOP_OPEN=1, see site.ts) the store
 * is built but switched off, and the visitor is told exactly that rather
 * than shown a fake receipt.
 */
/**
 * Every failure is a 303 to /sorry, a real page of the site with the header
 * and nav, keyed by `why` (the page owns the copy; no text rides in the URL).
 * A redirect drops the 4xx status, which is fine: the poster is a person on
 * a form, and the success path is a 303 as well.
 */
function sorry(request: Request, why: string, back: string) {
  const u = new URL("/sorry", request.url);
  u.searchParams.set("why", why);
  u.searchParams.set("back", back);
  return NextResponse.redirect(u, 303);
}

export async function POST(request: Request) {
  let slug = "";
  let size = "";
  try {
    const fd = await request.formData();
    slug = String(fd.get("slug") ?? "");
    size = String(fd.get("size") ?? "");
  } catch {
    return sorry(request, "form", "/shop");
  }

  const product = bySlug(slug);
  if (!product) return sorry(request, "product", "/shop");
  if (!product.sizes.includes(size)) return sorry(request, "size", `/shop/${product.slug}`);

  const key = process.env.STRIPE_SECRET_KEY;
  if (!SHOP_LIVE || !key) {
    return sorry(request, "closed", `/shop/${product.slug}`);
  }

  const origin = process.env.SITE_URL || new URL(request.url).origin;
  const body = new URLSearchParams({
    mode: "payment",
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": "usd",
    "line_items[0][price_data][unit_amount]": String(product.priceCents),
    "line_items[0][price_data][product_data][name]": `${product.name} (${size})${PREORDER.on ? ", pre-order" : ""}`,
    "line_items[0][price_data][product_data][description]": `${PREORDER.on ? `${product.print} Pre-order: ships ${PREORDER.ships}.` : product.print} ${givingLine()}`,
    "metadata[slug]": product.slug,
    "metadata[size]": size,
    "shipping_address_collection[allowed_countries][0]": "US",
    success_url: `${origin}/shop/thanks`,
    cancel_url: `${origin}/shop/${product.slug}`,
  });

  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  const json = (await res.json().catch(() => ({}))) as { url?: string; error?: { message?: string } };
  if (!res.ok || !json.url) {
    console.error("[checkout] stripe refused", json.error?.message ?? res.status);
    return sorry(request, "stripe", `/shop/${product.slug}`);
  }
  return NextResponse.redirect(json.url, 303);
}
