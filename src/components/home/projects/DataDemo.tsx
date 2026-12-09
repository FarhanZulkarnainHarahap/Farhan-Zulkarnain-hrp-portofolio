"use client";
import { ArrowDownUp } from "lucide-react";
import { useMemo, useState } from "react";
import { Reveal } from "@/components/motion/Reveal";
import { cn } from "@/lib/utils";

/**
 * Data-entry skill demo with an explicitly labelled SAMPLE dataset (invented placeholder rows, no
 * client, no real person). Shows the raw import, the cleaning rules applied, and the cleaned table,
 * which can be sorted and filtered. Nothing here is presented as client work or a result.
 */
type Raw = { name: string; city: string; phone: string; joined: string; amount: string };
type Clean = { name: string; city: string; phone: string; joined: string; amount: number };

const RAW: Raw[] = [
  { name: "  sample customer A", city: "medan", phone: "0812-3456-7890", joined: "03/01/2024", amount: "1.250.000" },
  { name: "SAMPLE CUSTOMER B ", city: "Medan ", phone: "+62 813 1111 2222", joined: "2024-01-05", amount: "Rp 980000" },
  { name: "Sample Customer C", city: "BINJAI", phone: "081322223333", joined: "7 Jan 2024", amount: "2,100,000" },
  { name: "sample customer A", city: "Medan", phone: "0812 3456 7890", joined: "03-01-2024", amount: "1250000" },
  { name: "Sample Customer D", city: "deli serdang", phone: "", joined: "2024/01/09", amount: "450.000" },
];

const title = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
const phone = (s: string) => {
  const digits = s.replace(/\D/g, "").replace(/^62/, "0");
  return digits ? `+62 ${digits.slice(1, 4)}-${digits.slice(4, 8)}-${digits.slice(8)}` : "—";
};
const MONTHS: Record<string, string> = { jan: "01" };
function isoDate(s: string) {
  const t = s.trim();
  let m = t.match(/^(\d{4})[-/](\d{2})[-/](\d{2})$/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = t.match(/^(\d{2})[-/](\d{2})[-/](\d{4})$/); // day first (Indonesian format)
  if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  m = t.match(/^(\d{1,2}) (\w{3}) (\d{4})$/);
  if (m) return `${m[3]}-${MONTHS[m[2].toLowerCase()] ?? "01"}-${m[1].padStart(2, "0")}`;
  return t;
}
const amount = (s: string) => Number(s.replace(/rp/i, "").replace(/[.,\s]/g, ""));

function clean(rows: Raw[]): { rows: Clean[]; removed: number } {
  const seen = new Set<string>();
  const out: Clean[] = [];
  for (const r of rows) {
    const row = { name: title(r.name), city: title(r.city), phone: phone(r.phone), joined: isoDate(r.joined), amount: amount(r.amount) };
    const key = `${row.name}|${row.phone}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(row);
  }
  return { rows: out, removed: rows.length - out.length };
}

const RULES = [
  "Trim spaces and normalise name and city casing",
  "Format phone numbers as +62 and flag missing ones",
  "Convert mixed date formats to ISO (YYYY-MM-DD)",
  "Parse amounts written with Rp, dots and commas",
  "Remove duplicates (same name and phone)",
];
const idr = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });
type Key = keyof Clean;

export function DataDemo() {
  const result = useMemo(() => clean(RAW), []);
  const [sort, setSort] = useState<{ key: Key; dir: 1 | -1 }>({ key: "joined", dir: 1 });
  const [city, setCity] = useState("All");
  const cities = ["All", ...new Set(result.rows.map((r) => r.city))];
  const rows = result.rows
    .filter((r) => city === "All" || r.city === city)
    .sort((a, b) => (a[sort.key] > b[sort.key] ? 1 : a[sort.key] < b[sort.key] ? -1 : 0) * sort.dir);

  const head = (key: Key, label: string, numeric = false) => (
    <th scope="col" aria-sort={sort.key === key ? (sort.dir === 1 ? "ascending" : "descending") : "none"} className={cn("border-b border-hairline px-3 py-2 font-medium", numeric && "text-right")}>
      <button
        type="button"
        onClick={() => setSort((s) => ({ key, dir: s.key === key ? (s.dir === 1 ? -1 : 1) : 1 }))}
        className="inline-flex min-h-(--hit-area-min) items-center gap-1 text-ink hover:text-accent [&_svg]:size-3.5"
      >
        {label}
        <ArrowDownUp aria-hidden="true" />
      </button>
    </th>
  );

  return (
    <Reveal as="section" variant="rise" aria-labelledby="data-demo-title" className="flex flex-col gap-6 rounded-(--card-radius) border border-hairline bg-surface p-(--card-padding)" data-testid="data-demo">
      <div className="flex flex-col gap-2">
        <p className="font-meta text-label text-amber uppercase">Demo · sample data, not client data</p>
        <h3 id="data-demo-title" className="font-heading text-title text-ink">From a messy import to a clean table</h3>
        <p className="max-w-reading text-small text-body">
          Five invented rows, the kind of input a data-entry job starts with. The rules on the left are
          applied in the browser; sort or filter the result.
        </p>
      </div>
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-4 lg:col-span-4">
          <details className="rounded-(--radius-control) border border-hairline bg-canvas p-3 text-small text-body">
            <summary className="min-h-(--hit-area-min) cursor-pointer content-center font-medium text-ink">Raw import ({RAW.length} rows)</summary>
            <ul className="mt-2 flex flex-col gap-1 font-meta text-meta">
              {RAW.map((r, i) => (
                <li key={i} className="[overflow-wrap:anywhere]">&quot;{r.name}&quot;, {r.city}, {r.phone || "(empty)"}, {r.joined}, {r.amount}</li>
              ))}
            </ul>
          </details>
          <ol className="flex flex-col gap-2 text-small text-body">
            {RULES.map((rule, i) => (
              <li key={rule} className="flex gap-3"><span className="font-meta text-meta text-accent">{i + 1}</span>{rule}</li>
            ))}
          </ol>
          <p className="font-meta text-meta text-success">{result.removed} duplicate removed · {result.rows.length} clean rows</p>
        </div>
        <div className="flex min-w-0 flex-col gap-3 lg:col-span-8">
          <label className="flex items-center gap-3 text-small text-body">
            City
            <select value={city} onChange={(e) => setCity(e.target.value)} className="min-h-(--hit-area-min) rounded-(--field-radius) border border-(color:--field-border) bg-(--field-bg) px-3 text-ink">
              {cities.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <div className="overflow-x-auto rounded-(--radius-control) border border-hairline">
            <table className="w-full min-w-[34rem] border-collapse text-left text-small">
              <caption className="sr-only">Cleaned sample data, sortable by column</caption>
              <thead className="bg-canvas">
                <tr>{head("name", "Name")}{head("city", "City")}{head("phone", "Phone")}{head("joined", "Joined")}{head("amount", "Amount", true)}</tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.name + r.phone} className="border-b border-hairline last:border-0">
                    <td className="px-3 py-2 text-ink">{r.name}</td>
                    <td className="px-3 py-2 text-body">{r.city}</td>
                    <td className={cn("px-3 py-2 font-meta text-meta", r.phone === "—" ? "text-danger" : "text-body")}>{r.phone === "—" ? "missing" : r.phone}</td>
                    <td className="px-3 py-2 font-meta text-meta text-body">{r.joined}</td>
                    <td className="px-3 py-2 text-right font-meta text-meta text-ink">{idr.format(r.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Reveal>
  );
}
