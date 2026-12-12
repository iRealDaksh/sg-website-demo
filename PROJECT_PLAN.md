# SG Packaging: E-commerce Website Project Plan

Client: manufacturer of crystal-clear acrylic and PP boxes and jars for sweets, biscuits, candies and dry fruits.
Goal: a live commercial store on its own domain, with online payments, COD, courier delivery and GST invoices. Expected load: under 100 visitors at a time.

---

## 1. Where we are (Phase 0: demo, done)

The demo frontend is in this folder. Open `index.html` in a browser; no server is needed.

| Page | What it shows |
|---|---|
| `index.html` | Hero where one box cycles through fillings, 6 categories, the "Fill studio" (pick a box, pick a filling), bestsellers, pack-price ladder, factory story, FAQ |
| `shop.html` | Catalogue with filters (category, material, use), search by name/size/SG code, and sorting |
| `product.html?id=sg2024` | Empty/filled toggle, "what fits inside" previews, pack sizes up to full carton, live total, pincode check, WhatsApp enquiry, specs |
| `cart.html`, `checkout.html` | Cart, GST at 18% shown separately, shipping, COD, GSTIN for business invoices, simulated order |
| `bulk.html` | Wholesale/custom enquiry that opens WhatsApp with the enquiry prefilled |

The 14 products, rates and carton quantities come from the client's price list. Two gold-tray items are demo extras, marked `demo: true` in `data.js`. Until the client's photos are added, products show drawn illustrations. Photos plug in per product (see `assets/img/README.md`).

**Simulated in the demo (no backend yet):** payment, order creation, pincode/delivery dates, stock.

---

## 2. Recommended production stack (₹0/month hosting to start)

| Need | Choice | Why / free-tier facts |
|---|---|---|
| Frontend + server code | **Next.js** (React), reusing this demo's design and CSS | SEO-friendly product pages; API routes for payments and webhooks |
| Hosting | **Cloudflare Workers** (Next.js via the OpenNext adapter) | The free plan allows commercial use, and 100k requests/day covers ~100 concurrent users. ⚠ Don't use Vercel's free Hobby plan: it's non-commercial only (Pro is $20/month). |
| Database + auth + file storage | **Supabase** (Postgres) | Free plan: 500 MB DB and 1 GB storage. ⚠ Free projects pause after 7 days with no activity. A live store won't hit that, but add an uptime ping or move to Pro ($25/month) once orders grow. |
| Product images | Supabase Storage, or Cloudflare R2 (10 GB free) | Serve resized WebP |
| Payments | **Razorpay** | UPI, cards, netbanking and wallets. Standard plan: ~2% per transaction + 18% GST on the fee, no setup fee. Payments are verified server-side by signature, plus a webhook. |
| Shipping | **Shiprocket** | APIs for pincode serviceability, live rates, AWB/label, pickup and tracking webhooks. COD remittance handled by them. Pay per shipment. |
| Transactional email | **Resend** (free: 3,000/month, 100/day) | Order confirmation, invoice PDF, shipped/delivered |
| WhatsApp | Click-to-chat now (free); WhatsApp Business API later (Meta Cloud API or a BSP) | Automated order/tracking messages are charged per conversation, so this is optional |
| Domain | `.in` ~₹500–900/year or `.com` ~₹900–1,300/year | Buy from any registrar, DNS on Cloudflare (free SSL) |
| Business email | Zoho Mail (free plan, up to 5 users) or Google Workspace | e.g. orders@brand.in |

**Running cost at launch:** domain (~₹1,000/year) plus Razorpay/Shiprocket per-order fees. Hosting is free until traffic or orders justify paid tiers.

---

## 3. Full feature list (production)

**Store**
- Catalogue from the database: categories, products, variants (size), pack tiers (25/50/100/carton), stock, "demo/coming soon" flag
- Product photos: empty + filled-with-X gallery (the site's signature feature)
- Search, filters, SEO (meta tags, sitemap, structured product data, fast pages)
- Cart, guest checkout (phone + email), optional account with order history
- Pincode check showing real courier ETA and COD availability (Shiprocket)
- Coupons and festive offers
- Order tracking page (order ID + phone)

**Payments & invoices**
- Razorpay Checkout → server verifies the signature → order marked paid. A webhook acts as backup if the customer closes the tab.
- COD with limit and fee, plus rules to block COD for repeat refusals
- GST invoice PDF: HSN 3923 (plastic packing articles, 18%), CGST+SGST within the client's state, IGST for other states, sequential invoice numbers, buyer GSTIN when given
- Refunds through the Razorpay API from the admin panel

**Delivery**
- Order placed → create Shiprocket order → AWB + label → pickup scheduled → tracking webhooks → email/WhatsApp to customer
- Shipping fee from real carton weight and dimensions (see §6, this matters a lot)

**Admin panel** (for the client, mobile-friendly)
- Add/edit products, prices, pack tiers, photos and stock
- Orders: view, change status, print invoice/label, refund
- Bulk enquiries inbox, customers list, simple sales dashboard

**Legal pages (Razorpay requires these before activation):** Terms, Privacy, Refund & Cancellation, Shipping & Delivery, Contact Us, all showing the business name, address, phone and email.

---

## 4. Timeline

| Phase | Work | Time |
|---|---|---|
| 0 | Demo frontend (this) | Done |
| 1 | Client sign-off on design + collect everything in §5 | ~1 week (depends on client) |
| 2 | Next.js build: catalogue from DB, cart, checkout, admin panel | ~2 weeks |
| 3 | Razorpay + Shiprocket + GST invoices + emails | ~1 week |
| 4 | Legal pages, SEO, real photos, testing on phones, test orders in sandbox | ~1 week |
| 5 | Razorpay KYC activation (often a few days), domain live, first real order | Launch |

Start Razorpay and Shiprocket KYC in Phase 1, because approval runs in parallel with the build.

---

## 5. What we need from the client

- [ ] **Brand name and logo** (the demo uses "SG Packaging" as a placeholder)
- [ ] **GSTIN, PAN, current bank account, registered address** (for Razorpay/Shiprocket KYC and invoices)
- [ ] **Pickup address + pincode** (factory/warehouse)
- [ ] Phone, WhatsApp number, order email
- [ ] **Full product list:** code, name, size, rate, carton qty, plus **carton weight (kg) and carton dimensions (cm)**
- [ ] Photos: each box empty on a plain background + filled photos (already sent some)
- [ ] Decisions: small-pack pricing (demo uses +25% / +15% / +8% over carton rate), minimum order, free-shipping threshold, COD yes/no and limit, return policy
- [ ] Permission to use photos showing other brands (some photos show a customer's branded ribbons/stickers). Use them only with that brand's OK, or reshoot/crop.

---

## 6. Points the client must decide (important)

1. **Shipping cost vs product value.** Clear boxes are light but bulky, and couriers charge by *volumetric* weight (L×W×H in cm ÷ 5000). A full carton can bill as 5–10 kg even if it weighs 2 kg, so shipping can be a big share of a small order. We need real carton sizes to set the free-shipping threshold and pack prices correctly. Options: charge actual courier rates, add a flat per-carton fee, or offer free shipping only above a high order value.
2. **Small-pack pricing:** the list rates are wholesale carton rates. Confirm what to charge for 25/50/100 pieces.
3. **Material claims:** say "food-grade" or anything similar only if the client can back it up (supplier/material certificate). The demo deliberately avoids such claims.

## 7. Data issues spotted in the client's material

- SG2025 / SG2026: the price list says SG2025 = 6×9 (12 pc), SG2026 = 6×6 (9 pc), but the photo labels say SG2025 = 6×6×2 and SG2026 = 6×9×2. The demo follows the price list.
- The photo labelled "SG2023 6×4×3" matches the list's SG2007 (6×4×3 Sukki Bhajji). SG2023 on the list is the 8×8×1.25 Panjiri box.
- SG2023 Panjiri: the list says 8×8×1.25", the photo label says 8×8×1".
- SG2001 photo label reads "4x42.5" (should be 4×4×2.5").
