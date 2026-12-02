import type { Metadata } from "next";
import { TooltipProvider } from "@/components/ui/tooltip";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Auth pages: Midnight Ocean tokens (dark only), no site header. Logic is unchanged. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <TooltipProvider>
      <div className="site-frame site-scheme contents">{children}</div>
    </TooltipProvider>
  );
}
