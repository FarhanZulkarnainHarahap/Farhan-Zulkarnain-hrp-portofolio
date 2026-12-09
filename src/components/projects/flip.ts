/**
 * GSAP Flip for the /projects filters: imported on demand by ProjectsExplorer the first time the
 * visitor reaches the filters, so the Flip plugin is not part of the page's first load. GSAP
 * itself comes from the shared registry (lib/gsap.ts).
 */
import { Flip } from "gsap/Flip";
import { gsap, prefersMotion, setupGsap, tokens } from "@/lib/gsap";

setupGsap();
gsap.registerPlugin(Flip);

export { Flip, gsap, prefersMotion, tokens };
