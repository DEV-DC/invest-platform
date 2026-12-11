# Invest platform

One Next.js app that serves four things from one codebase and one database:

| Area | URL | Who |
|---|---|---|
| Public website | `/` | Everyone |
| Investor app (mobile-first web) | `/app` | Investors, OTP login |
| Partner portal | `/partner` | Distributors / advisors |
| Super admin panel | `/admin` | Team, by role |

Working brand name is **Nivora**. Change it, the logo, colours and fonts in **Admin → Settings and theme**; no code change needed.

## What the super admin can edit

Everything below is changed from the admin panel and goes live immediately:

- **Brand and theme**: name, tagline, logo, all colours, corner radius, heading and body fonts (any Google Font), with live preview.
- **Website**: every section's heading, text and lists (hero, products, steps, trust badges, call to action), header and footer menus, FAQs. Each section can be hidden.
- **Products**: unlisted shares, listed stocks, mutual funds, baskets. Status (draft, active, hidden), visibility to investors and partners, featured on website, price, buy-back price, key facts.
- **Pricing**: quantity slabs per product, price groups with discounts.
- **People**: investors, partners, team members, roles with permissions, reporting hierarchy.
- **Rules**: price-lock time, stamp duty, partner commission, minimum order, which products are switched on, payment methods, mock or Razorpay payments.
- **Operations**: orders, payments, demat transfer queue (enter DIS number, mark credited), partner commissions.
- **Audit log**: every change, by whom and when, with before and after.

To make another table editable, add it to `src/lib/resources.ts`. The list, search, form, permissions and audit log come for free.

## Run it locally

Requires Node 20+ and PostgreSQL 14+.

```bash
cp .env.example .env        # set DATABASE_URL and AUTH_SECRET
npm install
npx prisma db push          # create tables
npm run db:seed             # sample data (all made up)
npm run dev                 # http://localhost:3000
```

Sample logins after seeding (change the password before going live: set `SEED_ADMIN_PASSWORD` before seeding, or edit the user in Admin):

- Super admin: `admin@example.in` / `Admin@12345` at `/admin/login`
- Partner: `partner@example.in` / same password at `/admin/login`
- Investor: mobile `9876543210` at `/login`, code `123456` while `DEV_OTP` is set

## Payments

`Admin → Settings → Payments → mode`:

- `mock`: payment succeeds at once. For testing the whole flow.
- `razorpay`: set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` in `.env`, and add a webhook in the Razorpay dashboard to `https://<your-domain>/api/webhooks/razorpay` for `payment.captured` and `payment.failed`. No Razorpay SDK is bundled; the integration is two REST calls and an HMAC check (`src/lib/payments.ts`).

Order flow: order placed → price locked → payment captured (webhook or checkout callback, idempotent) → order moves to the demat transfer queue → ops enters DIS number and marks credited → holding added to the investor's portfolio. Partner commission accrues when payment is captured.

## Speed

- Server components everywhere; only the buy box, payment panel and admin forms ship JavaScript.
- No UI or chart libraries. Charts are SVG or CSS.
- Theme is CSS variables written once per request; changing colours costs nothing at runtime.
- One database query batch per page (`Promise.all`), settings cached per request.

## Project layout

```
prisma/schema.prisma     database tables
prisma/seed.ts           sample data
src/lib/settings.ts      every editable setting and its default
src/lib/resources.ts     every admin-editable table
src/lib/pricing.ts       price rules: slab → group discount → stamp duty
src/lib/orders.ts        mark paid, mark credited (transactions)
src/lib/payments.ts      Razorpay
src/app/(site)           public website
src/app/app              investor app
src/app/partner          partner portal
src/app/admin            super admin panel
```

## Before going live

- Replace placeholders in Admin → Settings (legal name, address, SEBI reg. no., ARN, support phone).
- Connect an SMS / WhatsApp provider for OTP in `src/app/login/actions.ts` and remove `DEV_OTP`.
- Set a long random `AUTH_SECRET`.
- KYC provider (Digio, Signzy, HyperVerge), BSE StAR MF and a market data feed are next phases.
- Have a SEBI lawyer review the unlisted-share flow and disclosures.

## Next phases

1. KYC screens with a KYC provider, investor profile and documents.
2. Mutual fund transactions through BSE StAR MF, SIP with UPI Autopay.
3. Live NSE/BSE prices over WebSocket from a licensed vendor, watchlists, alerts.
4. Partner: place orders for clients, payout statements.
5. Flutter apps for Android and iOS on the same API.
