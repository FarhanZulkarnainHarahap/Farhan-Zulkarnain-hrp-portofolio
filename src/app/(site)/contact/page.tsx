import type { Metadata } from "next";
import { ContactSection } from "@/components/home/ContactSection";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Contact Farhan Zulkarnain Harahap about full-time roles, freelance projects, or collaboration.",
  alternates: { canonical: "/contact" },
  // Own title/description/url for social cards (images come from ./opengraph-image.tsx).
  openGraph: {
    title: "Contact · Farhan Zulkarnain Harahap",
    description:
      "Contact Farhan Zulkarnain Harahap about full-time roles, freelance projects, or collaboration.",
    url: "/contact",
  },
  twitter: {
    card: "summary_large_image",
    title: "Contact · Farhan Zulkarnain Harahap",
    description:
      "Contact Farhan Zulkarnain Harahap about full-time roles, freelance projects, or collaboration.",
  },
};

/**
 * /contact: the same composition as the home Contact section (desk illustration, verified links,
 * working form posting to /api/contact), with the page's own H1.
 */
export default function ContactPage() {
  return (
    <main id="main-content" className="flex-1">
      <ContactSection as="h1" eyebrow="Contact" lines={["Let's talk."]} />
    </main>
  );
}
