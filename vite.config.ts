import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Links that aren't known yet. While one is empty, /u1/ shows no button for it.
const VIDEO_URL: string = "";
const EARLY_ACCESS_URL: string =
  "https://forum.snapmaker.com/t/rackwall-your-whole-workshop-in-view-now-with-all-four-u1-heads/45321";

// /u1/'s hero picture: the demo's screens, or the photo of the real printer
// (public/u1/hero-photo-*.webp, made by scripts/optimize-u1-screenshots.mjs).
const HERO: "screens" | "photo" = "screens";

/** A secondary button in the page's style, or nothing without a link. */
function button(url: string, label: string): string {
  return url
    ? `<a href="${url}" class="inline-flex items-center justify-center rounded-lg border border-rw-border px-6 py-3 text-sm font-semibold text-rw-text hover:border-rw-border-strong">${label}</a>`
    : "";
}

/** Keeps the chosen hero's markup and drops the other. */
function hero(html: string): string {
  const drop = HERO === "screens" ? "HERO_PHOTO" : "HERO_SCREENS";
  return html.replace(new RegExp(`<!--${drop}-->[\\s\\S]*?<!--/${drop}-->`), "");
}

/** Puts the optional buttons into /u1/'s HTML at build time, so the page needs no script. */
function optionalButtons(): Plugin {
  const earlyAccess = button(EARLY_ACCESS_URL, "Request early access");
  return {
    name: "optional-buttons",
    transformIndexHtml: (html) =>
      hero(html)
        .replace("<!--VIDEO_BUTTON-->", button(VIDEO_URL, "Watch the video"))
        .replace("<!--EARLY_ACCESS_TOP-->", earlyAccess)
        .replace("<!--EARLY_ACCESS_SECTION-->", earlyAccess && `<div class="mt-5 flex flex-col sm:flex-row">${earlyAccess}</div>`),
  };
}

export default defineConfig({
  plugins: [tailwindcss(), react(), optionalButtons()],
  build: {
    rollupOptions: {
      input: { main: "index.html", u1: "u1/index.html" },
    },
  },
});
