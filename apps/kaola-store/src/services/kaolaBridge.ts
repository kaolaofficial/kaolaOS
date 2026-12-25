import recipesData from 'virtual:kaola-recipes';
import type { MdmStorePolicy, StoreRecipe, TrustTier } from '../types';

declare global {
  interface Window {
    __TAURI_INTERNALS__?: {
      invoke: <T>(cmd: string, args?: Record<string, unknown>) => Promise<T>;
    };
  }
}

export function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && Boolean(window.__TAURI_INTERNALS__);
}

export function loadStoreRecipes(): StoreRecipe[] {
  const list = [...(recipesData as StoreRecipe[])];
  const order: Record<TrustTier, number> = { official: 0, verified: 1, community: 2 };
  return list.sort((a, b) => {
    return order[a.trust_tier] - order[b.trust_tier] || a.name.localeCompare(b.name, 'vi');
  });
}

export function buildInstallCommand(app: StoreRecipe): string {
  switch (app.format) {
    case 'flatpak':
      return `flatpak install -y kaola-flathub ${app.source.ref || app.id}`;
    case 'deb':
      return `pkexec apt-get install -y ${app.slug || app.id}`;
    case 'pwa':
      return `kaola-pwa-install --id ${app.id} --url "${app.source.url || ''}"`;
    case 'appimage':
      return `kaola-appimage-install --id ${app.id}`;
  }
}

export function isNativeLinuxHost(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.location.hostname === '127.0.0.1' &&
    window.location.port !== '1420'
  );
}

export async function executeInstall(app: StoreRecipe): Promise<{
  ok: boolean;
  message: string;
  command: string;
}> {
  const command = buildInstallCommand(app);

  if (isTauriRuntime() && window.__TAURI_INTERNALS__) {
    const res = await window.__TAURI_INTERNALS__.invoke<{
      ok: boolean;
      message: string;
      command_preview: string;
    }>('install_app', {
      appId: app.source.ref || app.id,
      format: app.format,
      sourceUrl: app.source.url ?? null,
    });
    return {
      ok: res.ok,
      message: res.message,
      command: res.command_preview || command,
    };
  }

  if (isNativeLinuxHost()) {
    const resp = await fetch('/api/install', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: app.id,
        slug: app.slug || app.id,
        name: app.name,
        format: app.format,
        ref: app.source.ref || app.id,
        url: app.source.url || '',
      }),
    });
    const data = (await resp.json()) as { ok: boolean; message: string; command?: string };
    return { ok: data.ok, message: data.message, command: data.command || command };
  }

  // Chế độ mô phỏng trực quan khi chạy dev trên Windows/Browser
  await new Promise((resolve) => setTimeout(resolve, 1100));
  return {
    ok: true,
    message: `Đã cài đặt thành công "${app.name}" (${app.format.toUpperCase()}).`,
    command,
  };
}

export async function executeLaunch(app: StoreRecipe): Promise<{ ok: boolean; message: string }> {
  if (isNativeLinuxHost()) {
    const resp = await fetch('/api/launch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: app.id,
        slug: app.slug || app.id,
        name: app.name,
        format: app.format,
        ref: app.source.ref || app.id,
        url: app.source.url || '',
      }),
    });
    return (await resp.json()) as { ok: boolean; message: string };
  }
  return { ok: true, message: `Đang mở "${app.name}" (chế độ mô phỏng trên trình duyệt).` };
}

export async function executeUninstall(app: StoreRecipe): Promise<{ ok: boolean; message: string }> {
  if (isNativeLinuxHost()) {
    const resp = await fetch('/api/uninstall', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: app.id,
        slug: app.slug || app.id,
        name: app.name,
        format: app.format,
        ref: app.source.ref || app.id,
      }),
    });
    return (await resp.json()) as { ok: boolean; message: string };
  }
  await new Promise((r) => setTimeout(r, 400));
  return { ok: true, message: `Đã gỡ bỏ "${app.name}" khỏi hệ thống.` };
}

export async function getInitialMdmPolicy(): Promise<MdmStorePolicy> {
  if (isTauriRuntime() && window.__TAURI_INTERNALS__) {
    try {
      const policy = await window.__TAURI_INTERNALS__.invoke<{ store_policy: string }>(
        'get_mdm_policy'
      );
      return policy.store_policy === 'verified_only' ? 'verified_only' : 'all';
    } catch {
      return 'all';
    }
  }
  return 'all';
}
