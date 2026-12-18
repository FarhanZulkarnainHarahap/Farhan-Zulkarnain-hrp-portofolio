/**
 * Member area shell (/dashboard/user), Midnight Ocean styling from src/app/dashboard/admin.css.
 * A signed-in visitor without the ADMIN role lands here; it only points back to the portfolio.
 */
import type { ReactNode } from "react";
import Link from "next/link";
import { BrandMark } from "@/components/site/BrandMark";
import { profile } from "@/lib/site";

export default function DashboardShell({ children }: { children: ReactNode }) {
  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <header className="member-header">
        <Link href="/" className="admin-brand !m-0">
          <BrandMark id="member-mark" />
          <span>
            <strong>Farhan Zulkarnain</strong>
            <small>Member area</small>
          </span>
        </Link>
        <nav aria-label="Main navigation">
          <Link href="/about">About</Link>
          <Link href="/journey">Journey</Link>
          <Link href="/projects">Projects</Link>
        </nav>
      </header>
      <main id="main-content" className="member-main">
        {children}
      </main>
      <footer className="member-footer">
        <span>
          {`© ${new Date().getFullYear()} Farhan Zulkarnain Harahap · Full-Stack Developer & Data Entry Specialist`}
        </span>
        <nav aria-label="Elsewhere">
          <a href={profile.github} target="_blank" rel="noreferrer">
            GitHub
          </a>
          <a href={profile.linkedin} target="_blank" rel="noreferrer">
            LinkedIn
          </a>
          <a href={`mailto:${profile.email}`}>Email</a>
        </nav>
      </footer>
    </>
  );
}
