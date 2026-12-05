/**
 * A small editor card describing the developer as a typed object. The values are owner-approved
 * facts plus the most-used stack computed from API data (never invented). Server-rendered and fully
 * readable without JS; [data-typing] lets the motion layer type the lines in once (Phase 08).
 */
/** Typing timing per line: --i orders the lines, --chars sets the steps (CSS in globals.css). */
const typing = (i: number, chars: number) => ({ "--i": i, "--chars": Math.max(1, chars) }) as React.CSSProperties;

export function CodeCard({ stack }: { stack: string[] }) {
  const lines: { key: string; value: string; kind: "string" | "array" }[] = [
    { key: "name", value: "Farhan Zulkarnain Harahap", kind: "string" },
    { key: "role", value: "Full Stack Web Developer", kind: "string" },
    { key: "basedIn", value: "Medan, Indonesia", kind: "string" },
    { key: "secondary", value: "Data Entry", kind: "string" },
  ];
  return (
    <figure
      data-reveal
      data-ambient
      className="overflow-hidden rounded-(--card-radius) border border-hairline bg-surface shadow-(--shadow-raised)"
    >
      <div className="flex items-center gap-2 border-b border-hairline px-4 py-2.5" aria-hidden="true">
        <span className="size-2.5 rounded-pill bg-elevated" />
        <span className="size-2.5 rounded-pill bg-elevated" />
        <span className="size-2.5 rounded-pill bg-elevated" />
        <span className="ml-2 font-meta text-meta text-muted">developer.ts</span>
      </div>
      <figcaption className="sr-only">
        Summary as code: Farhan Zulkarnain Harahap, Full Stack Web Developer based in Medan,
        Indonesia, secondary expertise in data entry
        {stack.length ? `, most-used stack ${stack.join(", ")}` : ""}.
      </figcaption>
      <pre
        aria-hidden="true"
        data-typing
        className="px-4 py-4 font-meta text-meta leading-6 whitespace-pre-wrap text-body [overflow-wrap:anywhere]"
      >
        <code>
          <span className="code-line" style={typing(0, 19)}><span className="text-accent">const</span> <span className="text-ink">developer</span> = {"{"}</span>
          {"\n"}
          {lines.map((line, i) => (
            <span key={line.key}>
              <span className="code-line" style={typing(i + 1, line.key.length + line.value.length + 7)}>
                {"  "}
                <span className="text-ink">{line.key}</span>:{" "}
                <span className="text-amber">&quot;{line.value}&quot;</span>,
              </span>
              {"\n"}
            </span>
          ))}
          {stack.length > 0 && (
            <>
              <span className="code-line" style={typing(lines.length + 1, 12 + stack.join('", "').length)}>
                {"  "}
                <span className="text-ink">stack</span>: [
                {stack.map((item, i) => (
                  <span key={item}>
                    <span className="text-amber">&quot;{item}&quot;</span>
                    {i < stack.length - 1 ? ", " : ""}
                  </span>
                ))}
                ],
              </span>
              {"\n"}
            </>
          )}
          <span className="code-line" style={typing(lines.length + 2, 2)}>
            {"}"};<span className="code-caret" />
          </span>
        </code>
      </pre>
    </figure>
  );
}
