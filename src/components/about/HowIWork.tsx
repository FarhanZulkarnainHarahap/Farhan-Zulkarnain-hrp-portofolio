import { Reveal } from "@/components/motion/Reveal";
import { RevealText } from "@/components/motion/RevealText";
import { Container } from "@/components/ui/container";

const principles = [
  {
    title: "Start with the problem.",
    body: "I begin with the people who will use the product and what they need to get done.",
  },
  {
    title: "One clear structure.",
    body: "Interface, API, and data model are designed together, so each part stays simple.",
  },
  {
    title: "Built to be maintained.",
    body: "Reusable components, typed code, and responsive layouts make the next change easy.",
  },
];

/** Editorial: a sticky statement on the left, three habits as large rows on the right. */
export function HowIWork() {
  return (
    <section id="how-i-work" aria-labelledby="how-i-work-title" className="border-t border-hairline py-section">
      <Container size="wide" className="grid gap-12 lg:grid-cols-12 lg:gap-16 [&>*]:min-w-0">
        <div className="flex flex-col gap-4 lg:sticky lg:top-[calc(var(--nav-height)+2rem)] lg:col-span-4 lg:self-start">
          <p className="font-meta text-label text-muted uppercase">How I work</p>
          <RevealText as="h2" variant="words" id="how-i-work-title" className="font-heading text-headline text-ink text-balance">
            Three habits behind every project.
          </RevealText>
        </div>
        <Reveal as="ol" variant="tilt" stagger className="flex flex-col lg:col-span-8">
          {principles.map((item) => (
            <li key={item.title} className="habit grid gap-3 border-t border-hairline py-8 md:grid-cols-12 md:gap-8">
              <h3 className="font-heading text-title text-ink md:col-span-5">{item.title}</h3>
              <p className="text-copy-lg text-body text-pretty md:col-span-7">{item.body}</p>
            </li>
          ))}
        </Reveal>
      </Container>
    </section>
  );
}
