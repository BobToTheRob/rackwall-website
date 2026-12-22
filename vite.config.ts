import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// The demo video's link. While it is empty, /u1/ shows no video button.
const VIDEO_URL: string = "";

/** Puts the video button into /u1/'s HTML at build time, so the page needs no script. */
function videoButton(): Plugin {
  const button = VIDEO_URL
    ? `<a href="${VIDEO_URL}" class="inline-flex items-center justify-center rounded-lg border border-rw-border px-6 py-3 text-sm font-semibold text-rw-text hover:border-rw-border-strong">Watch the video</a>`
    : "";
  return {
    name: "video-button",
    transformIndexHtml: (html) => html.replace("<!--VIDEO_BUTTON-->", button),
  };
}

export default defineConfig({
  plugins: [tailwindcss(), react(), videoButton()],
  build: {
    rollupOptions: {
      input: { main: "index.html", u1: "u1/index.html" },
    },
  },
});
