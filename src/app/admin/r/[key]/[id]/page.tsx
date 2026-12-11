import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff, can } from "@/lib/auth";
import { delegate, relationOptions } from "@/lib/admin-data";
import { resourceByKey } from "@/lib/resources";
import { deleteRecord, saveRecord } from "../../../actions";
import { RecordForm } from "./RecordForm";

export default async function EditRecord({ params, searchParams }: { params: Promise<{ key: string; id: string }>; searchParams: Promise<{ error?: string }> }) {
  const { key, id } = await params;
  const sp = await searchParams;
  const r = resourceByKey(key);
  if (!r) notFound();
  const user = await requireStaff(`${r.perm}.read`);
  const isNew = id === "new";
  const record = isNew ? { ...(r.defaults ?? {}) } : await delegate(r).findUnique({ where: { id } });
  if (!record) notFound();
  const values = JSON.parse(JSON.stringify(record)) as Record<string, unknown>;
  const options: Record<string, { value: string; label: string }[]> = {};
  for (const f of r.fields.filter((f) => f.type === "relation")) options[f.name] = await relationOptions(f);
  const writable = can(user, `${r.perm}.write`) && !r.readOnly;

  return (
    <div className="flex flex-col gap-5 max-w-4xl">
      <Link href={`/admin/r/${key}`} className="text-sm text-primary font-semibold">← {r.label}</Link>
      <h1 className="text-3xl font-extrabold">{isNew ? `New ${r.singular}` : String(values.name ?? values.title ?? values.number ?? values.question ?? values.label ?? r.singular)}</h1>
      {sp.error === "in-use" && <p role="alert" className="text-sm text-loss">This record is used elsewhere, so it can’t be deleted. Turn it off instead.</p>}
      <RecordForm fields={r.fields} values={values} options={options} action={saveRecord.bind(null, key, id)} readOnly={!writable} />
      {writable && !isNew && !r.noDelete && (
        <form action={deleteRecord.bind(null, key, id)}>
          <button className="text-sm text-loss font-semibold">Delete this {r.singular}</button>
        </form>
      )}
    </div>
  );
}
