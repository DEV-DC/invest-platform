/**
 * Admin resources. Each entry becomes a list page, a search box, a create/edit form
 * and delete, with permission checks, under /admin/r/<key>. Add a model here to make it editable.
 */
export type FieldType = "text" | "textarea" | "number" | "money" | "bool" | "select" | "json" | "relation" | "password" | "tags" | "date";

export type Field = {
  name: string;
  label: string;
  type: FieldType;
  options?: string[];
  relation?: { resource: string; labelField: string; where?: Record<string, unknown> };
  required?: boolean;
  readOnly?: boolean;
  help?: string;
  hideInList?: boolean;
};

export type Resource = {
  key: string;
  model: string; // Prisma delegate name
  label: string;
  singular: string;
  group: string;
  perm: string; // permission area, e.g. "securities" → securities.read / securities.write
  fields: Field[];
  list: string[];
  search: string[];
  where?: Record<string, unknown>;
  defaults?: Record<string, unknown>;
  orderBy?: Record<string, "asc" | "desc">;
  readOnly?: boolean;
  noCreate?: boolean;
  noDelete?: boolean;
};

const userCore: Field[] = [
  { name: "name", label: "Full name", type: "text", required: true },
  { name: "email", label: "Email", type: "text" },
  { name: "mobile", label: "Mobile", type: "text" },
  { name: "pan", label: "PAN", type: "text" },
  { name: "active", label: "Active", type: "bool" },
];

export const RESOURCES: Resource[] = [
  // ---------- People ----------
  {
    key: "investors", model: "user", label: "Investors", singular: "investor", group: "People", perm: "investors",
    where: { kind: "INVESTOR" }, defaults: { kind: "INVESTOR" }, orderBy: { createdAt: "desc" },
    fields: [
      ...userCore,
      { name: "kycStatus", label: "KYC status", type: "select", options: ["NOT_STARTED", "PENDING", "VERIFIED", "REJECTED"] },
      { name: "bankAccount", label: "Bank account", type: "text", hideInList: true },
      { name: "ifsc", label: "IFSC", type: "text", hideInList: true },
      { name: "dematId", label: "Demat (DP ID + client ID)", type: "text", hideInList: true },
      { name: "partnerId", label: "Introduced by partner", type: "relation", relation: { resource: "partners", labelField: "name" } },
      { name: "priceGroupId", label: "Price group", type: "relation", relation: { resource: "priceGroups", labelField: "name" } },
    ],
    list: ["name", "mobile", "pan", "kycStatus", "partnerId", "active"], search: ["name", "mobile", "email", "pan"],
  },
  {
    key: "partners", model: "user", label: "Partners", singular: "partner", group: "People", perm: "partners",
    where: { kind: "PARTNER" }, defaults: { kind: "PARTNER" }, orderBy: { createdAt: "desc" },
    fields: [
      ...userCore,
      { name: "kycStatus", label: "Onboarding status", type: "select", options: ["NOT_STARTED", "PENDING", "VERIFIED", "REJECTED"] },
      { name: "managerId", label: "Relationship manager", type: "relation", relation: { resource: "staff", labelField: "name" } },
      { name: "priceGroupId", label: "Price group", type: "relation", relation: { resource: "priceGroups", labelField: "name" } },
      { name: "password", label: "Password (leave blank to keep)", type: "password", hideInList: true },
    ],
    list: ["name", "mobile", "email", "managerId", "priceGroupId", "active"], search: ["name", "mobile", "email"],
  },
  {
    key: "staff", model: "user", label: "Team and admins", singular: "team member", group: "People", perm: "staff",
    where: { kind: "STAFF" }, defaults: { kind: "STAFF" }, orderBy: { name: "asc" },
    fields: [
      ...userCore,
      { name: "roleId", label: "Role", type: "relation", relation: { resource: "roles", labelField: "name" }, required: true },
      { name: "managerId", label: "Reports to", type: "relation", relation: { resource: "staff", labelField: "name" } },
      { name: "password", label: "Password (leave blank to keep)", type: "password", hideInList: true },
    ],
    list: ["name", "email", "roleId", "managerId", "active"], search: ["name", "email", "mobile"],
  },
  {
    key: "roles", model: "role", label: "Roles and permissions", singular: "role", group: "People", perm: "roles", orderBy: { name: "asc" },
    fields: [
      { name: "name", label: "Role name", type: "text", required: true },
      { name: "permissions", label: "Permissions", type: "tags", help: "Comma separated. * = everything. area.* = all in an area. Areas: investors, partners, staff, roles, securities, pricing, orders, payments, settlements, commissions, content, settings, audit" },
    ],
    list: ["name", "permissions"], search: ["name"],
  },

  // ---------- Products ----------
  {
    key: "securities", model: "security", label: "Products", singular: "product", group: "Products", perm: "securities", orderBy: { updatedAt: "desc" },
    defaults: { status: "DRAFT" },
    fields: [
      { name: "type", label: "Type", type: "select", options: ["UNLISTED", "LISTED", "MUTUAL_FUND", "BASKET"], required: true },
      { name: "name", label: "Name", type: "text", required: true },
      { name: "slug", label: "URL slug", type: "text", help: "Leave blank to make one from the name", hideInList: true },
      { name: "status", label: "Status", type: "select", options: ["DRAFT", "ACTIVE", "HIDDEN"] },
      { name: "isin", label: "ISIN", type: "text" },
      { name: "symbol", label: "Exchange symbol", type: "text", hideInList: true },
      { name: "sector", label: "Sector", type: "text" },
      { name: "category", label: "Fund category", type: "text", hideInList: true },
      { name: "riskLevel", label: "Risk level (1 low – 6 very high)", type: "number", hideInList: true },
      { name: "price", label: "Price / NAV (₹)", type: "money", required: true },
      { name: "sellPrice", label: "Buy-back price (₹)", type: "money", hideInList: true },
      { name: "change1y", label: "1 year change (%)", type: "number" },
      { name: "minQty", label: "Minimum quantity", type: "number", hideInList: true },
      { name: "lotSize", label: "Lot size", type: "number", hideInList: true },
      { name: "visibleInvestor", label: "Show to investors", type: "bool" },
      { name: "visiblePartner", label: "Show to partners", type: "bool" },
      { name: "featured", label: "Feature on website", type: "bool" },
      { name: "about", label: "About the company or fund", type: "textarea", hideInList: true },
      { name: "attributes", label: "Key facts (JSON)", type: "json", hideInList: true, help: '{"Valuation":"₹18,400 Cr","Revenue FY26":"₹2,140 Cr"}' },
    ],
    list: ["name", "type", "status", "price", "change1y", "visibleInvestor", "featured"], search: ["name", "isin", "symbol", "sector"],
  },
  {
    key: "slabs", model: "priceSlab", label: "Quantity price slabs", singular: "slab", group: "Pricing", perm: "pricing", orderBy: { minQty: "asc" },
    fields: [
      { name: "securityId", label: "Product", type: "relation", relation: { resource: "securities", labelField: "name" }, required: true },
      { name: "minQty", label: "From quantity", type: "number", required: true },
      { name: "price", label: "Price per share (₹)", type: "money", required: true },
    ],
    list: ["securityId", "minQty", "price"], search: [],
  },
  {
    key: "priceGroups", model: "priceGroup", label: "Price groups", singular: "price group", group: "Pricing", perm: "pricing", orderBy: { name: "asc" },
    fields: [
      { name: "name", label: "Group name", type: "text", required: true },
      { name: "discountPct", label: "Discount on all prices (%)", type: "number" },
    ],
    list: ["name", "discountPct"], search: ["name"],
  },

  // ---------- Orders and money ----------
  {
    key: "orders", model: "order", label: "Orders", singular: "order", group: "Orders and money", perm: "orders", orderBy: { createdAt: "desc" },
    noCreate: true, noDelete: true,
    fields: [
      { name: "number", label: "Order no.", type: "text", readOnly: true },
      { name: "userId", label: "Investor", type: "relation", relation: { resource: "investors", labelField: "name" }, readOnly: true },
      { name: "securityId", label: "Product", type: "relation", relation: { resource: "securities", labelField: "name" }, readOnly: true },
      { name: "side", label: "Side", type: "select", options: ["BUY", "SELL"], readOnly: true },
      { name: "qty", label: "Qty", type: "number", readOnly: true },
      { name: "rate", label: "Rate", type: "money", readOnly: true },
      { name: "amount", label: "Amount", type: "money", readOnly: true },
      { name: "status", label: "Status", type: "select", options: ["CREATED", "PAID", "TRANSFER_PENDING", "CREDITED", "CANCELLED", "REFUNDED"] },
      { name: "createdAt", label: "Placed", type: "date", readOnly: true },
    ],
    list: ["number", "userId", "securityId", "qty", "amount", "status", "createdAt"], search: ["number"],
  },
  {
    key: "payments", model: "payment", label: "Payments", singular: "payment", group: "Orders and money", perm: "payments", orderBy: { createdAt: "desc" },
    readOnly: true, noCreate: true, noDelete: true,
    fields: [
      { name: "orderId", label: "Order", type: "relation", relation: { resource: "orders", labelField: "number" } },
      { name: "gateway", label: "Gateway", type: "text" },
      { name: "gatewayRef", label: "Gateway order", type: "text" },
      { name: "paymentRef", label: "Payment ref", type: "text" },
      { name: "method", label: "Method", type: "text" },
      { name: "amount", label: "Amount", type: "money" },
      { name: "status", label: "Status", type: "select", options: ["CREATED", "CAPTURED", "FAILED", "REFUNDED"] },
      { name: "createdAt", label: "Time", type: "date" },
    ],
    list: ["orderId", "gateway", "paymentRef", "method", "amount", "status", "createdAt"], search: ["paymentRef", "gatewayRef"],
  },
  {
    key: "commissions", model: "commission", label: "Partner commissions", singular: "commission", group: "Orders and money", perm: "commissions", orderBy: { createdAt: "desc" },
    noCreate: true, noDelete: true,
    fields: [
      { name: "partnerId", label: "Partner", type: "relation", relation: { resource: "partners", labelField: "name" }, readOnly: true },
      { name: "orderId", label: "Order", type: "relation", relation: { resource: "orders", labelField: "number" }, readOnly: true },
      { name: "amount", label: "Amount", type: "money" },
      { name: "status", label: "Status", type: "select", options: ["ACCRUED", "APPROVED", "PAID"] },
      { name: "createdAt", label: "Earned", type: "date", readOnly: true },
    ],
    list: ["partnerId", "orderId", "amount", "status", "createdAt"], search: [],
  },

  // ---------- Website and content ----------
  {
    key: "content", model: "contentBlock", label: "Website sections", singular: "section", group: "Website", perm: "content", orderBy: { sort: "asc" },
    fields: [
      { name: "page", label: "Page", type: "text", required: true },
      { name: "key", label: "Section key", type: "text", required: true, help: "home: hero, products, steps, trust, partners, cta" },
      { name: "title", label: "Heading", type: "text" },
      { name: "body", label: "Text", type: "textarea" },
      { name: "data", label: "Extra data (JSON)", type: "json", hideInList: true, help: "Lists such as steps or trust badges: [{\"title\":\"…\",\"text\":\"…\"}]" },
      { name: "sort", label: "Order on page", type: "number" },
      { name: "active", label: "Show", type: "bool" },
    ],
    list: ["page", "key", "title", "sort", "active"], search: ["title", "key"],
  },
  {
    key: "nav", model: "navItem", label: "Menus", singular: "menu link", group: "Website", perm: "content", orderBy: { sort: "asc" },
    defaults: { area: "header" },
    fields: [
      { name: "area", label: "Menu", type: "select", options: ["header", "footer"], required: true },
      { name: "label", label: "Label", type: "text", required: true },
      { name: "href", label: "Link", type: "text", required: true },
      { name: "sort", label: "Order", type: "number" },
      { name: "active", label: "Show", type: "bool" },
    ],
    list: ["area", "label", "href", "sort", "active"], search: ["label"],
  },
  {
    key: "faqs", model: "faq", label: "FAQs", singular: "FAQ", group: "Website", perm: "content", orderBy: { sort: "asc" },
    fields: [
      { name: "question", label: "Question", type: "text", required: true },
      { name: "answer", label: "Answer", type: "textarea", required: true },
      { name: "sort", label: "Order", type: "number" },
      { name: "active", label: "Show", type: "bool" },
    ],
    list: ["question", "sort", "active"], search: ["question"],
  },
  {
    key: "audit", model: "auditLog", label: "Audit log", singular: "entry", group: "Admin", perm: "audit", orderBy: { createdAt: "desc" },
    readOnly: true, noCreate: true, noDelete: true,
    fields: [
      { name: "createdAt", label: "Time", type: "date" },
      { name: "actorId", label: "By", type: "relation", relation: { resource: "staff", labelField: "name" } },
      { name: "action", label: "Action", type: "text" },
      { name: "entity", label: "Record", type: "text" },
      { name: "entityId", label: "Record id", type: "text" },
      { name: "after", label: "Change", type: "json", hideInList: true },
    ],
    list: ["createdAt", "actorId", "action", "entity", "entityId"], search: ["action", "entity"],
  },
];

export const resourceByKey = (k: string) => RESOURCES.find((r) => r.key === k);
