import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { ThemeProvider } from "@/components/site/ThemeProvider";
import { MOTION_PREF_KEY, MOTION_PREF_REDUCE, TIER_QUERY } from "@/lib/motion/config";
import { INTRO_EXCLUDED, INTRO_KEY, INTRO_REPLAY_MS } from "@/lib/motion/intro";
import { profile } from "@/lib/site";

// Fonts (Midnight Ocean): local Latin variable subsets, OFL (src/app/fonts/README.md).
// Space Grotesk for headings, Manrope for body copy; code uses the system monospace stack.
const spaceGrotesk = localFont({
  src: "./fonts/space-grotesk-latin-wght.woff2",
  weight: "300 700",
  display: "swap",
  preload: true,
  adjustFontFallback: "Arial",
  variable: "--font-space-grotesk",
});
const manrope = localFont({
  src: "./fonts/manrope-latin-wght.woff2",
  weight: "200 800",
  display: "swap",
  preload: true,
  adjustFontFallback: "Arial",
  variable: "--font-manrope",
});

// Edge to edge (safe areas are padded in CSS); browser chrome in the Midnight Ocean canvas colour
// (--ocean-950). The public site is dark only. Zoom is never disabled.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  colorScheme: "dark",
  themeColor: "#0b111b",
};

// Runs before first paint: pins a stored theme choice. Without a stored choice (or without
// JS) the CSS follows prefers-color-scheme, so there is no flash either way.
const themeScript = `try{var t=localStorage.getItem("theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;

// Motion: pre-hide entrance elements only when JS runs and motion is allowed (globals.css →
// html.js-motion:not(.motion-ready)). MotionProvider adds .motion-ready once GSAP has written the
// same initial states inline; if that has not happened within 2.5 s, the class is dropped so
// everything shows (no content is ever stuck hidden).
// hero-scrub (Phase 06): the pinned hero layout is applied before first paint under the same rules
// HeroPlayerLoader uses (motion not reduced on this site, no Save-Data, not < 2 GB memory), so it never shifts later.
// data-motion-tier (lib/motion/config.ts → currentTier, same queries) is set here too: written after
// hydration, a root attribute that changes an inherited custom property restyles the whole page.
// The site's own "Reduce motion" choice (localStorage, see lib/motion/config.ts → MOTION_PREF_KEY)
// replaces prefers-reduced-motion everywhere on the public site.
const tierScript = `var q=${JSON.stringify(TIER_QUERY)},r=false;try{r=localStorage.getItem(${JSON.stringify(MOTION_PREF_KEY)})===${JSON.stringify(MOTION_PREF_REDUCE)}}catch(e){}d.setAttribute("data-motion-tier",r?"reduced":matchMedia(q.desktop).matches?"desktop":matchMedia(q.tablet).matches?"tablet":"mobile");`;
// Site intro (components/site/SiteIntro.tsx): first public page of a visit only (not again within
// INTRO_REPLAY_MS), never under the site's "Reduce motion" choice; the class starts the CSS intro
// with the first paint.
const introScript = `try{if(!new RegExp(${JSON.stringify(INTRO_EXCLUDED)}).test(location.pathname)){var l=+localStorage.getItem(${JSON.stringify(INTRO_KEY)})||0,t=Date.now();if(t-l>${INTRO_REPLAY_MS}){d.classList.add("intro-playing");localStorage.setItem(${JSON.stringify(INTRO_KEY)},String(t))}}}catch(e){}`;
const motionScript = `try{var d=document.documentElement;${tierScript}if(!r){${introScript}d.classList.add("js-motion");var n=navigator,c=n.connection;if(!(c&&c.saveData)&&!(n.deviceMemory&&n.deviceMemory<2))d.classList.add("hero-scrub");setTimeout(function(){if(!d.classList.contains("motion-ready"))d.classList.remove("js-motion")},2500)}}catch(e){}`;

const structuredData = [
  {
    "@context": "https://schema.org",
    "@type": "Person",
    name: "Farhan Zulkarnain Harahap",
    url: "https://farhanzulkarnainhrp.com",
    jobTitle: "Full-Stack Developer & Data Entry Specialist",
    email: `mailto:${profile.email}`,
    image: profile.image,
    address: {
      "@type": "PostalAddress",
      addressLocality: "Medan",
      addressCountry: "ID",
    },
    sameAs: [profile.github, profile.linkedin],
    knowsAbout: [
      "Next.js",
      "React",
      "TypeScript",
      "Node.js",
      "Express.js",
      "UI Development",
      "Full-Stack Web Development",
    ],
  },
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Farhan Zulkarnain Portfolio",
    url: "https://farhanzulkarnainhrp.com",
    description:
      "Portfolio of Farhan Zulkarnain Harahap, a full-stack developer and data entry specialist based in Medan, Indonesia.",
  },
];

export const metadata: Metadata = {
  metadataBase: new URL("https://farhanzulkarnainhrp.com"),
  title: {
    default: "Farhan Zulkarnain Harahap — Full-Stack Developer & Data Entry Specialist",
    template: "%s · Farhan Zulkarnain Harahap",
  },
  description:
    "Full-stack developer and data entry specialist in Medan, Indonesia, building web applications end to end with Next.js, React, TypeScript, Node.js, and PostgreSQL. Selected projects, case studies, and CV.",
  keywords: [
    "Farhan Zulkarnain Harahap",
    "Farhan Zulkarnain portfolio",
    "Farhan Z portfolio",
    "Full-Stack Developer Medan",
    "Data Entry Specialist Medan",
    "Creative Web Developer",
    "UI/UX Designer",
    "Frontend Developer",
    "Backend Developer",
    "Next.js Developer",
    "React Developer",
    "TypeScript Developer",
    "Tailwind CSS",
    "Node.js",
    "Express.js",
    "PostgreSQL",
    "Prisma",
    "Portfolio Website",
    "Admin Dashboard",
    "Web Application",
  ],
  authors: [
    {
      name: "Farhan Zulkarnain Harahap",
      url: "https://farhanzulkarnainhrp.com",
    },
  ],
  creator: "Farhan Zulkarnain Harahap",
  publisher: "Farhan Zulkarnain Harahap",
  applicationName: "Farhan Zulkarnain Portfolio",
  category: "technology",
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://farhanzulkarnainhrp.com",
    siteName: "Farhan Zulkarnain Portfolio",
    title: "Farhan Zulkarnain Harahap — Full-Stack Developer & Data Entry Specialist",
    description:
      "Web applications built end to end, from interface to database. Projects, case studies, and CV.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Farhan Zulkarnain Harahap — Full-Stack Developer & Data Entry Specialist",
    description:
      "Web applications built end to end, from interface to database. Projects, case studies, and CV.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${manrope.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script dangerouslySetInnerHTML={{ __html: motionScript }} />
        <link rel="dns-prefetch" href="https://api.farhanzulkarnainhrp.com" />
      </head>
      <body className="min-h-full flex flex-col">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
