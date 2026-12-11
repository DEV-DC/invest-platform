/**
 * Sample data so every screen has something to show. All companies, funds, people and prices are made up.
 * Run: npm run db:seed   (safe to re-run; it upserts)
 */
import { PrismaClient, SecurityType } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

async function main() {
  // ---- Roles ----
  const roles = {
    super: await db.role.upsert({ where: { name: "Super admin" }, update: {}, create: { name: "Super admin", permissions: ["*"] } }),
    ops: await db.role.upsert({ where: { name: "Operations" }, update: {}, create: { name: "Operations", permissions: ["dashboard.read", "orders.*", "payments.read", "settlements.*", "investors.*", "commissions.*", "audit.read"] } }),
    sales: await db.role.upsert({ where: { name: "Sales RM" }, update: {}, create: { name: "Sales RM", permissions: ["dashboard.read", "investors.read", "partners.*", "orders.read", "securities.read"] } }),
    content: await db.role.upsert({ where: { name: "Content editor" }, update: {}, create: { name: "Content editor", permissions: ["dashboard.read", "content.*", "securities.*", "pricing.*"] } }),
  };

  // ---- Team ----
  const pw = await bcrypt.hash(process.env.SEED_ADMIN_PASSWORD || "Admin@12345", 10);
  const admin = await db.user.upsert({ where: { email: "admin@example.in" }, update: {}, create: { kind: "STAFF", name: "Super Admin", email: "admin@example.in", passwordHash: pw, roleId: roles.super.id } });
  const hitesh = await db.user.upsert({ where: { email: "hitesh@example.in" }, update: {}, create: { kind: "STAFF", name: "Hitesh", email: "hitesh@example.in", passwordHash: pw, roleId: roles.sales.id, managerId: admin.id } });
  const kavya = await db.user.upsert({ where: { email: "kavya@example.in" }, update: {}, create: { kind: "STAFF", name: "Kavya", email: "kavya@example.in", passwordHash: pw, roleId: roles.sales.id, managerId: admin.id } });
  await db.user.upsert({ where: { email: "ops@example.in" }, update: {}, create: { kind: "STAFF", name: "Ops Desk", email: "ops@example.in", passwordHash: pw, roleId: roles.ops.id, managerId: admin.id } });

  // ---- Price groups and partners ----
  const gold = await db.priceGroup.upsert({ where: { name: "Gold partners" }, update: {}, create: { name: "Gold partners", discountPct: 1.5 } });
  await db.priceGroup.upsert({ where: { name: "Retail" }, update: {}, create: { name: "Retail", discountPct: 0 } });
  const partner = await db.user.upsert({ where: { mobile: "9000000001" }, update: {}, create: { kind: "PARTNER", name: "Mehta Wealth", mobile: "9000000001", email: "partner@example.in", passwordHash: pw, managerId: hitesh.id, priceGroupId: gold.id, kycStatus: "VERIFIED" } });
  await db.user.upsert({ where: { mobile: "9000000002" }, update: {}, create: { kind: "PARTNER", name: "Sharma Investments", mobile: "9000000002", managerId: kavya.id, kycStatus: "VERIFIED" } });

  // ---- Investors ----
  const priya = await db.user.upsert({ where: { mobile: "9876543210" }, update: {}, create: { kind: "INVESTOR", name: "Priya Nair", mobile: "9876543210", pan: "ABCPN1234K", kycStatus: "VERIFIED", bankAccount: "50100012344821", ifsc: "HDFC0001234", dematId: "1208160000012345", partnerId: partner.id } });
  const rohit = await db.user.upsert({ where: { mobile: "9876500001" }, update: {}, create: { kind: "INVESTOR", name: "Rohit Kulkarni", mobile: "9876500001", kycStatus: "VERIFIED", dematId: "IN30021400001111", partnerId: partner.id } });
  await db.user.upsert({ where: { mobile: "9876500002" }, update: {}, create: { kind: "INVESTOR", name: "Rahul Verma", mobile: "9876500002", kycStatus: "PENDING", partnerId: partner.id } });

  // ---- Products ----
  type S = { type: SecurityType; name: string; price: number; sell?: number; ch: number; sector?: string; category?: string; risk?: number; isin?: string; symbol?: string; minQty?: number; about?: string; attrs?: Record<string, string>; featured?: boolean };
  const items: S[] = [
    { type: "UNLISTED", name: "Kaveri Biologics", price: 960, sell: 905, ch: 28.4, sector: "Pharma", isin: "INE0SAMPLE01", minQty: 25, featured: true, about: "Makes vaccines and biosimilars and exports to 40 countries. Filed for IPO in Oct 2026. Pre-IPO shares are locked in for 6 months after listing.", attrs: { Valuation: "₹18,400 Cr", "Revenue FY26": "₹2,140 Cr", "P/E": "42.6", Status: "DRHP filed" } },
    { type: "UNLISTED", name: "Zenline Payments", price: 412, sell: 388, ch: 12.0, sector: "Fintech", isin: "INE0SAMPLE02", minQty: 50, featured: true, about: "Payment gateway and UPI switch for small merchants.", attrs: { Valuation: "₹9,100 Cr", "Revenue FY26": "₹1,320 Cr", Status: "Private" } },
    { type: "UNLISTED", name: "Orbit Quick Commerce", price: 1185, sell: 1120, ch: -6.5, sector: "Consumer tech", isin: "INE0SAMPLE03", minQty: 20, about: "10-minute grocery delivery in 30 cities.", attrs: { Valuation: "₹22,000 Cr", "Revenue FY26": "₹3,900 Cr" } },
    { type: "UNLISTED", name: "Airlife Industrial Gases", price: 238, sell: 222, ch: 9.2, sector: "Manufacturing", isin: "INE0SAMPLE04", minQty: 100, attrs: { Valuation: "₹2,600 Cr", "P/E": "24.1" } },
    { type: "UNLISTED", name: "Sahyadri Rentals", price: 74, sell: 68, ch: 4.1, sector: "Services", isin: "INE0SAMPLE05", minQty: 300 },
    { type: "UNLISTED", name: "National Exchange Ltd (sample)", price: 1968, sell: 1890, ch: 31.0, sector: "Stock exchange", isin: "INE0SAMPLE06", minQty: 10, featured: true },
    { type: "MUTUAL_FUND", name: "Bharat Flexi Cap Fund, Direct Growth", price: 82.41, ch: 18.2, category: "Equity · Flexi cap", risk: 6, featured: true, attrs: { "Fund size": "₹48,210 Cr", "Expense ratio": "0.68%", "Exit load": "1% within 1 year", "Min. SIP": "₹500" } },
    { type: "MUTUAL_FUND", name: "Sampada Nifty 50 Index Fund, Direct", price: 24.06, ch: 13.6, category: "Index · Nifty 50", risk: 6, attrs: { "Expense ratio": "0.18%", "Min. SIP": "₹100" } },
    { type: "MUTUAL_FUND", name: "Setu Balanced Advantage Fund, Direct", price: 41.9, ch: 11.4, category: "Hybrid · Balanced advantage", risk: 4, attrs: { "Expense ratio": "0.74%", "Min. SIP": "₹1,000" } },
    { type: "MUTUAL_FUND", name: "Lakshya Liquid Fund, Direct", price: 3120.5, ch: 7.1, category: "Debt · Liquid", risk: 2 },
    { type: "LISTED", name: "Infra Power Ltd", price: 1640, ch: -2.3, sector: "Power", symbol: "INFRAPWR" },
    { type: "LISTED", name: "Trident Bank", price: 1712.45, ch: 0.84, sector: "Banking", symbol: "TRIDENTBK" },
    { type: "LISTED", name: "Sunrise Software", price: 1904.1, ch: 1.62, sector: "IT", symbol: "SUNSOFT" },
    { type: "LISTED", name: "NIFTY 50", price: 24812.4, ch: 0.62, sector: "Index" },
    { type: "LISTED", name: "SENSEX", price: 81640.15, ch: 0.55, sector: "Index" },
    { type: "LISTED", name: "BANK NIFTY", price: 53210.7, ch: -0.18, sector: "Index" },
  ];
  const secs: Record<string, { id: string }> = {};
  for (const i of items) {
    const sec = await db.security.upsert({
      where: { slug: slug(i.name) },
      update: {},
      create: {
        type: i.type, name: i.name, slug: slug(i.name), price: i.price, sellPrice: i.sell, change1y: i.ch, sector: i.sector, category: i.category,
        riskLevel: i.risk, isin: i.isin, symbol: i.symbol, minQty: i.minQty ?? 1, about: i.about, attributes: i.attrs, featured: !!i.featured, status: "ACTIVE",
      },
    });
    secs[i.name] = sec;
    if ((await db.pricePoint.count({ where: { securityId: sec.id } })) === 0) {
      const start = i.price / (1 + i.ch / 100);
      let seed = i.name.length * 7919;
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5);
      const pts = Array.from({ length: 52 }, (_, w) => {
        const t = w / 51;
        const p = start + (i.price - start) * t + (w === 51 ? 0 : rnd() * i.price * 0.04);
        return { securityId: sec.id, date: new Date(Date.now() - (51 - w) * 7 * 864e5), price: Math.round(p * 100) / 100 };
      });
      await db.pricePoint.createMany({ data: pts });
    }
  }
  if ((await db.priceSlab.count()) === 0) {
    await db.priceSlab.createMany({ data: [
      { securityId: secs["Kaveri Biologics"].id, minQty: 500, price: 945 },
      { securityId: secs["Kaveri Biologics"].id, minQty: 2000, price: 930 },
      { securityId: secs["Zenline Payments"].id, minQty: 1000, price: 404 },
    ] });
  }

  // ---- Website content ----
  const blocks = [
    { key: "hero", sort: 1, title: "Pre-IPO shares, stocks and mutual funds in one portfolio", body: "Buy unlisted shares at clear prices, follow live NSE and BSE markets, start a SIP in two taps, and see everything you own on one screen. Pay by UPI. Shares land in your own demat account." },
    { key: "products", sort: 2, title: "Three ways to grow your money, one login", data: [
      { title: "Unlisted and pre-IPO", text: "Own companies before they list. Clear buy price, research, price history, and a tracker until shares reach your demat.", href: "/app/markets?tab=unlisted", icon: "building" },
      { title: "Live stocks", text: "NSE and BSE prices, watchlists and alerts. Link your broker and see listed holdings beside the rest.", href: "/app/markets?tab=stocks", icon: "chart" },
      { title: "Mutual funds", text: "Direct plans from every AMC. Compare returns, risk and costs in plain words, then start a SIP with UPI Autopay.", href: "/app/markets?tab=funds", icon: "clock" },
    ] },
    { key: "steps", sort: 3, title: "From sign-up to shares in your demat", data: [
      { title: "KYC in 5 minutes", text: "PAN, DigiLocker Aadhaar, bank and demat details." },
      { title: "Pick and lock the price", text: "Choose quantity. Your price is held while you pay." },
      { title: "Pay by UPI or netbanking", text: "Only from your own bank account. Confirmed instantly." },
      { title: "Shares in your demat", text: "Usually within 1 to 3 working days, with live status." },
    ] },
    { key: "trust", sort: 4, title: "Built on rules you can check", body: "Every registration number is printed here and in the app. Your money and shares move only between your own accounts.", data: [
      { title: "SEBI-registered broker partner", text: "Reg. no. {sebiReg}" },
      { title: "AMFI-registered distributor", text: "ARN {arn}" },
      { title: "Transfers through CDSL and NSDL", text: "Proof of every transfer in the app" },
      { title: "Bank-grade security", text: "Encrypted data, stored in India" },
    ] },
    { key: "cta", sort: 5, title: "Open your free account and see today’s prices" },
  ];
  for (const b of blocks) await db.contentBlock.upsert({ where: { page_key: { page: "home", key: b.key } }, update: {}, create: { page: "home", ...b } });

  if ((await db.navItem.count()) === 0) {
    await db.navItem.createMany({ data: [
      { area: "header", label: "Unlisted shares", href: "/#prices", sort: 1 },
      { area: "header", label: "Stocks", href: "/app/markets?tab=stocks", sort: 2 },
      { area: "header", label: "Mutual funds", href: "/app/markets?tab=funds", sort: 3 },
      { area: "header", label: "Partners", href: "/admin/login", sort: 4 },
      { area: "footer", label: "Terms", href: "/", sort: 1 },
      { area: "footer", label: "Privacy", href: "/", sort: 2 },
      { area: "footer", label: "Grievance officer", href: "/", sort: 3 },
    ] });
  }
  if ((await db.faq.count()) === 0) {
    await db.faq.createMany({ data: [
      { sort: 1, question: "What are unlisted shares?", answer: "Shares of companies not yet traded on NSE or BSE. You buy them from existing holders. When the company lists, your shares can be sold on the exchange." },
      { sort: 2, question: "How long until shares show in my demat?", answer: "Usually 1 to 3 working days after payment. The app shows each step and the transfer proof." },
      { sort: 3, question: "Can I sell before the IPO?", answer: "Yes. Place a sell request; we quote a price and pay to your bank once the shares are received." },
      { sort: 4, question: "Is there a lock-in after the IPO?", answer: "Pre-IPO shares are usually locked in for 6 months from listing under SEBI rules. The app shows the date for each holding." },
    ] });
  }

  // ---- Sample orders and holdings ----
  if ((await db.order.count()) === 0) {
    const mk = async (userId: string, name: string, qty: number, rate: number, status: "TRANSFER_PENDING" | "CREDITED", n: string, costRate: number) => {
      const amount = qty * rate;
      const o = await db.order.create({ data: { number: n, userId, partnerId: partner.id, securityId: secs[name].id, qty, rate, costRate, amount, charges: Math.ceil(amount * 0.00015), status } });
      await db.payment.create({ data: { orderId: o.id, gateway: "mock", gatewayRef: `mock_${o.id}`, paymentRef: `SEED${n}`, method: "upi", amount: amount + Math.ceil(amount * 0.00015), status: "CAPTURED" } });
      await db.settlement.create({ data: { orderId: o.id, ...(status === "CREDITED" ? { disNumber: "DIS" + n.slice(-4), transferredAt: new Date(), creditedAt: new Date() } : {}) } });
      await db.commission.create({ data: { orderId: o.id, partnerId: partner.id, amount: Math.round(amount) / 100 } });
      if (status === "CREDITED") await db.holding.upsert({ where: { userId_securityId: { userId, securityId: secs[name].id } }, update: {}, create: { userId, securityId: secs[name].id, qty, avgCost: rate } });
    };
    await mk(priya.id, "Kaveri Biologics", 400, 748, "CREDITED", "NV-2611-000101", 706);
    await mk(priya.id, "Zenline Payments", 50, 412, "TRANSFER_PENDING", "NV-2612-000458", 388);
    await mk(rohit.id, "Kaveri Biologics", 200, 960, "TRANSFER_PENDING", "NV-2612-000451", 905);
    await db.holding.upsert({ where: { userId_securityId: { userId: priya.id, securityId: secs["Bharat Flexi Cap Fund, Direct Growth"].id } }, update: {}, create: { userId: priya.id, securityId: secs["Bharat Flexi Cap Fund, Direct Growth"].id, qty: 5003.2, avgCost: 72.2 } });
    await db.holding.upsert({ where: { userId_securityId: { userId: priya.id, securityId: secs["Infra Power Ltd"].id } }, update: {}, create: { userId: priya.id, securityId: secs["Infra Power Ltd"].id, qty: 120, avgCost: 1679 } });
  }
  console.log("Seed done. Admin: admin@example.in / " + (process.env.SEED_ADMIN_PASSWORD ? "(SEED_ADMIN_PASSWORD)" : "Admin@12345"));
}

main().finally(() => db.$disconnect());
