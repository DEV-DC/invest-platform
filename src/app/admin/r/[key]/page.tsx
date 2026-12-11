import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff, can } from "@/lib/auth";
import { listRecords, PAGE_SIZE } from "@/lib/admin-data";
import { resourceByKey, type Field } from "@/lib/resources";
import { inr } from "@/lib/format";

function cell(f: Field, v: unknown, labels: Record<string, Record<string, string>>) {
  if (v == null || v === "") return <span className="text-muted">—</span>;
  switch (f.type) {
    case "bool": return v ? <span className="chip bg-[color-mix(in_srgb,var(--gain)_15%,white)] text-gain">Yes</span> : <span className="chip bg-surface text-muted">No</span>;
    case "money": return <span className="num">{inr(v as number, 2)}</span>;
    case "relation": return labels[f.name]?.[String(v)] ?? <span className="text-muted">—</span>;
    case "date": return <span className="num">{new Date(v as string).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</span>;
    case "tags": return (v as string[]).join(", ");
    case "select": return <span className="chip bg-surface">{String(v).replaceAll("_", " ").toLowerCase()}</span>;
    default: return String(v).length > 60 ? String(v).slice(0, 60) + "…" : String(v);
  }
}

export default async function ResourceList({ params, searchParams }: { params: Promise<{ key: string }>; searchParams: Promise<{ q?: string; page?: string; saved?: string }> }) {
  const { key } = await params;
  const sp = await searchParams;
  const r = resourceByKey(key);
  if (!r) notFound();
  const user = await requireStaff(`${r.perm}.read`);
  const page = Math.max(1, Number(sp.page) || 1);
  const { rows, total, labels } = await listRecords(r, sp.q ?? "", page);
  const cols = r.list.map((n) => r.fields.find((f) => f.name === n)!).filter(Boolean);
  const pages = Math.ceil(total / PAGE_SIZE);
  const writable = can(user, `${r.perm}.write`) && !r.readOnly;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-3xl font-extrabold">{r.label}</h1><p className="text-muted text-sm">{total.toLocaleString("en-IN")} {total === 1 ? r.singular : r.singular + "s"}</p></div>
        <div className="flex flex-wrap gap-2">
          {r.search.length > 0 && (
            <form className="flex"><input name="q" defaultValue={sp.q} placeholder={`Search ${r.label.toLowerCase()}`} aria-label="Search" className="input w-64" /></form>
          )}
          {writable && !r.noCreate && <Link href={`/admin/r/${key}/new`} className="btn-primary h-11">Add {r.singular}</Link>}
        </div>
      </div>
      {sp.saved && <p role="status" className="rounded-lg bg-[color-mix(in_srgb,var(--gain)_12%,white)] text-gain px-4 py-2.5 text-sm font-medium">Saved. Live on the site now.</p>}
      <div className="card overflow-x-auto">
        <table className="tbl min-w-[720px]">
          <thead><tr>{cols.map((c) => <th key={c.name} className={c.type === "money" || c.type === "number" ? "text-right" : ""}>{c.label}</th>)}<th /></tr></thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={cols.length + 1} className="text-center text-muted py-10">Nothing here yet.</td></tr>}
            {rows.map((row) => (
              <tr key={String(row.id)} className="hover:bg-surface">
                {cols.map((c) => <td key={c.name} className={c.type === "money" || c.type === "number" ? "text-right" : ""}>{cell(c, row[c.name], labels)}</td>)}
                <td className="text-right"><Link href={`/admin/r/${key}/${row.id}`} className="font-semibold text-primary">{writable ? "Edit" : "View"}</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="flex gap-2 items-center text-sm">
          {page > 1 && <Link className="btn-ghost h-10" href={`?q=${sp.q ?? ""}&page=${page - 1}`}>Previous</Link>}
          <span className="text-muted">Page {page} of {pages}</span>
          {page < pages && <Link className="btn-ghost h-10" href={`?q=${sp.q ?? ""}&page=${page + 1}`}>Next</Link>}
        </div>
      )}
    </div>
  );
}
