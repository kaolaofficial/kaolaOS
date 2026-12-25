import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import yaml from 'js-yaml';

/**
 * Vite plugin đọc trực tiếp các file recipe.yaml thật từ ../../store-recipes/apps/
 * Giúp bản dev/preview trên Windows luôn đồng bộ 100% với kho GitOps store-recipes.
 */
function kaolaRecipesPlugin(): Plugin {
  const virtualModuleId = 'virtual:kaola-recipes';
  const resolvedVirtualModuleId = '\0' + virtualModuleId;
  const recipesRoot = path.resolve(__dirname, '../../store-recipes/apps');

  return {
    name: 'kaola-recipes-loader',
    resolveId(id) {
      if (id === virtualModuleId) return resolvedVirtualModuleId;
    },
    load(id) {
      if (id !== resolvedVirtualModuleId) return;
      const recipes: unknown[] = [];

      if (fs.existsSync(recipesRoot)) {
        const dirs = fs.readdirSync(recipesRoot, { withFileTypes: true });
        for (const dir of dirs) {
          if (!dir.isDirectory()) continue;
          const recipePath = path.join(recipesRoot, dir.name, 'recipe.yaml');
          if (fs.existsSync(recipePath)) {
            const raw = fs.readFileSync(recipePath, 'utf-8');
            const parsed = yaml.load(raw) as Record<string, unknown>;
            recipes.push({
              ...parsed,
              slug: dir.name,
            });
          }
        }
      }
      return `export default ${JSON.stringify(recipes, null, 2)};`;
    },
  };
}

export default defineConfig({
  plugins: [react(), kaolaRecipesPlugin()],
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
  },
});
