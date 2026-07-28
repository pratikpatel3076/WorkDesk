import { defineConfig, normalizePath, transformWithOxc } from "vite";
import react from "@vitejs/plugin-react";

const jsAsJsxPlugin = () => ({
  name: "WorkDesk-js-as-jsx",
  enforce: "pre",
  async transform(code, id) {
    const normalizedId = normalizePath(id);

    if (!normalizedId.includes("/src/") || !normalizedId.endsWith(".js")) {
      return null;
    }

    const result = await transformWithOxc(code, normalizedId.replace(/\.js$/, ".jsx"), {
      jsx: {
        runtime: "automatic",
        importSource: "react",
      },
    });

    return {
      code: result.code,
      map: result.map,
    };
  },
});

export default defineConfig({
  plugins: [jsAsJsxPlugin(), react()],
  optimizeDeps: {
    rolldownOptions: {
      moduleTypes: {
        ".js": "jsx",
      },
    },
  },
  server: {
    port: 3000,
  },
});
