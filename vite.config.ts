import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const cloudflareEnv = (globalThis as unknown as {
  process?: { env?: Record<string, string | undefined> };
}).process?.env;

const isPreviewDeployment =
  Boolean(cloudflareEnv?.CF_PAGES_BRANCH) &&
  cloudflareEnv?.CF_PAGES_BRANCH !== "main";

export default defineConfig({
  plugins: [react()],
  define: isPreviewDeployment
    ? {
        "import.meta.env.VITE_SUPABASE_URL": JSON.stringify(
          "https://wydonesmxsfcfymiijos.supabase.co",
        ),
        "import.meta.env.VITE_SUPABASE_ANON_KEY": JSON.stringify(
          "sb_publishable_Y0cQkHYHmRA4Mjp5CXkFIA_Q5l2Jg5q",
        ),
      }
    : {},
});
