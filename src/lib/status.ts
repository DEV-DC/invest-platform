export const STATUS: Record<string, { label: string; cls: string }> = {
  CREATED: { label: "Waiting for payment", cls: "bg-[color-mix(in_srgb,var(--accent)_22%,white)] text-[#6B4A0C]" },
  PAID: { label: "Paid", cls: "bg-surface text-primary" },
  TRANSFER_PENDING: { label: "Transfer in progress", cls: "bg-[color-mix(in_srgb,var(--accent)_22%,white)] text-[#6B4A0C]" },
  CREDITED: { label: "Completed", cls: "bg-[color-mix(in_srgb,var(--gain)_15%,white)] text-gain" },
  CANCELLED: { label: "Cancelled", cls: "bg-surface text-muted" },
  REFUNDED: { label: "Refunded", cls: "bg-surface text-muted" },
};
