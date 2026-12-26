import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const recipesRoot = path.resolve(__dirname, '../../../store-recipes/apps');
const outputPath = path.resolve(__dirname, '../../../store-recipes/catalog.json');

const trustOrder = { official: 0, verified: 1, community: 2 };

const apps = [];
if (fs.existsSync(recipesRoot)) {
  const dirs = fs.readdirSync(recipesRoot, { withFileTypes: true });
  for (const dir of dirs) {
    if (!dir.isDirectory()) continue;
    const recipePath = path.join(recipesRoot, dir.name, 'recipe.yaml');
    if (!fs.existsSync(recipePath)) continue;
    const raw = fs.readFileSync(recipePath, 'utf-8');
    const parsed = yaml.load(raw);
    if (parsed && typeof parsed === 'object') {
      apps.push({
        ...parsed,
        slug: dir.name,
      });
    }
  }
}

apps.sort((a, b) => {
  const ta = trustOrder[a.trust_tier] ?? 99;
  const tb = trustOrder[b.trust_tier] ?? 99;
  return ta - tb || String(a.name || '').localeCompare(String(b.name || ''), 'vi');
});

const catalog = {
  schema_version: 1,
  generated_at: new Date().toISOString(),
  count: apps.length,
  apps,
};

fs.writeFileSync(outputPath, JSON.stringify(catalog, null, 2) + '\n', 'utf-8');
console.log(`[Kaola Store] Generated ${outputPath} (${apps.length} apps).`);
