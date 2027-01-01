export type TrustTier = 'official' | 'verified' | 'community';
export type PackageFormat = 'deb' | 'flatpak' | 'pwa' | 'appimage';
export type AppCategory =
  | 'ai'
  | 'office'
  | 'business'
  | 'communication'
  | 'gov-finance'
  | 'developer'
  | 'education'
  | 'utilities'
  | 'media'
  | 'games';

export interface AppSource {
  type: 'flathub' | 'pwa_url' | 'git_build' | 'upstream_deb';
  ref?: string;
  url?: string;
  sha256?: string;
}

export interface StoreRecipe {
  id: string;
  slug?: string;
  name: string;
  summary_vi: string;
  category: AppCategory;
  format: PackageFormat;
  trust_tier: TrustTier;
  license: string;
  maintainer: string;
  source: AppSource;
}

export type MdmStorePolicy = 'all' | 'verified_only';

export interface InstallProgress {
  status: 'idle' | 'installing' | 'installed' | 'removing';
  progress: number;
  lastCommand?: string;
}
