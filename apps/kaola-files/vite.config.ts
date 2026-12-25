import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/**
 * Vite dev middleware cung cấp API đọc/tạo/đổi tên/xóa thư mục thật trên máy dev
 * để trải nghiệm Kaola Files giống hệt khi chạy native trên KaolaOS.
 */
function kaolaFsDevPlugin(): Plugin {
  const homeDir = os.homedir();

  function resolveVirtualPath(virtualPath: string): string {
    if (!virtualPath || virtualPath === 'home') return homeDir;
    const kaolaDriveLocal = fs.existsSync('C:\\laragon\\www\\Kaola-Drive-Destop\\KaolaDrive')
      ? 'C:\\laragon\\www\\Kaola-Drive-Destop\\KaolaDrive'
      : path.join(homeDir, 'KaolaDrive');

    const map: Record<string, string> = {
      'kaola-drive': kaolaDriveLocal,
      documents: path.join(homeDir, 'Documents'),
      downloads: path.join(homeDir, 'Downloads'),
      pictures: path.join(homeDir, 'Pictures'),
      music: path.join(homeDir, 'Music'),
      videos: path.join(homeDir, 'Videos'),
      desktop: path.join(homeDir, 'Desktop'),
    };
    if (map[virtualPath]) return map[virtualPath];
    return virtualPath;
  }

  return {
    name: 'kaola-fs-dev-api',
    configureServer(server) {
      server.middlewares.use('/api/fs/drives', (_req, res) => {
        const drives: {
          name: string;
          mount: string;
          kind: 'system' | 'data' | 'usb' | 'cloud';
          total: number;
          free: number;
        }[] = [];

        const letters = ['C', 'D', 'E', 'F', 'G'];
        for (const l of letters) {
          const root = `${l}:\\`;
          try {
            if (fs.existsSync(root)) {
              const st = fs.statfsSync(root);
              const total = st.blocks * st.bsize;
              const free = st.bavail * st.bsize;
              drives.push({
                name: l === 'C' ? `Ổ hệ thống (${l}:)` : `Ổ dữ liệu (${l}:)`,
                mount: root,
                kind: l === 'C' ? 'system' : 'data',
                total,
                free,
              });
            }
          } catch {
            // ignore inaccessible drive
          }
        }

        drives.push({
          name: 'Kaola Drive (Đám mây)',
          mount: 'kaola-drive',
          kind: 'cloud',
          total: 15 * 1024 * 1024 * 1024,
          free: 12.4 * 1024 * 1024 * 1024,
        });

        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ drives }));
      });

      server.middlewares.use('/api/fs/list', (req, res) => {
        const url = new URL(req.url || '/', 'http://127.0.0.1');
        const target = resolveVirtualPath(url.searchParams.get('path') || 'home');
        try {
          if (!fs.existsSync(target)) {
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ path: target, items: [] }));
            return;
          }
          const entries = fs.readdirSync(target, { withFileTypes: true });
          const items = entries
            .filter((e) => !e.name.startsWith('.'))
            .slice(0, 120)
            .map((e) => {
              const full = path.join(target, e.name);
              let size = 0;
              let mtime = 0;
              try {
                const st = fs.statSync(full);
                size = st.size;
                mtime = st.mtimeMs;
              } catch {
                // ignore unreadable system files
              }
              return {
                name: e.name,
                path: full,
                isDir: e.isDirectory(),
                ext: e.isDirectory() ? '' : path.extname(e.name).toLowerCase(),
                size,
                mtime,
              };
            })
            .sort((a, b) => Number(b.isDir) - Number(a.isDir) || a.name.localeCompare(b.name, 'vi'));

          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ path: target, items }));
        } catch (err) {
          res.statusCode = 500;
          res.end(JSON.stringify({ error: String(err) }));
        }
      });

      server.middlewares.use('/api/fs/mkdir', (req, res) => {
        let body = '';
        req.on('data', (chunk) => (body += chunk));
        req.on('end', () => {
          try {
            const { parentPath, name } = JSON.parse(body || '{}');
            const full = path.join(resolveVirtualPath(parentPath), name);
            fs.mkdirSync(full, { recursive: true });
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: true, path: full }));
          } catch (err) {
            res.statusCode = 400;
            res.end(JSON.stringify({ ok: false, error: String(err) }));
          }
        });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), kaolaFsDevPlugin()],
  server: {
    port: 1422,
    strictPort: true,
  },
});
