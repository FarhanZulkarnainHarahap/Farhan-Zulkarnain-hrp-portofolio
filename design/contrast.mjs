// WCAG 2.x contrast check for the Midnight Ocean pairings used on the site.
// Usage: node design/contrast.mjs   (exit 1 if a required pairing fails)
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const L = (h) => {
  const [r, g, b] = hex(h).map(lin);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [x, y] = [L(a), L(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

const bg = { background: "#0B111B", surface: "#141F2E", elevated: "#233447" };
const text = { primary: "#E5EDF5", secondary: "#9CAFC1", muted: "#7E92A6", blue: "#78A6C8", blueHover: "#9BC4E0", amber: "#E4B87D", success: "#86B6A0", error: "#E58B8B" };
// [foreground, background, minimum, use]
const checks = [];
for (const [bn, b] of Object.entries(bg)) {
  checks.push([text.primary, b, 4.5, `primary text on ${bn}`]);
  checks.push([text.secondary, b, 4.5, `secondary text on ${bn}`]);
  // Muted text is only allowed on background and surface (DESIGN.md rule); elevated uses secondary.
  if (bn !== "elevated") checks.push([text.muted, b, 4.5, `muted text on ${bn}`]);
  checks.push([text.blue, b, 4.5, `blue link on ${bn}`]);
  checks.push([text.amber, b, 4.5, `amber text on ${bn}`]);
  checks.push([text.success, b, 4.5, `success message on ${bn}`]);
  checks.push([text.error, b, 4.5, `error message on ${bn}`]);
  checks.push(["#62809B", b, 3, `field outline (#62809B) on ${bn} (non-text, 3:1)`]);
}
checks.push(["#0B111B", text.blue, 4.5, "button text on blue"]);
checks.push(["#0B111B", text.blueHover, 4.5, "button text on blue hover"]);
checks.push(["#0B111B", text.amber, 4.5, "CTA text on amber"]);
checks.push(["#0B111B", "#F0CEA0", 4.5, "CTA text on amber hover"]);
checks.push([text.blueHover, bg.background, 3, "focus ring on background (non-text, 3:1)"]);
checks.push([text.blueHover, bg.surface, 3, "focus ring on surface (non-text, 3:1)"]);
checks.push(["#2C4055", bg.background, 1, "decorative hairline (no requirement)"]);

let failed = 0;
for (const [f, b, min, use] of checks) {
  const r = ratio(f, b);
  const ok = r >= min;
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${r.toFixed(2).padStart(5)}:1  (min ${min})  ${f} on ${b}  ${use}`);
}
console.log(failed ? `${failed} pairing(s) below the minimum` : "all required pairings pass");
process.exit(failed ? 1 : 0);
