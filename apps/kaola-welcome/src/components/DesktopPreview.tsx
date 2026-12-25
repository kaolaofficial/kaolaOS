import type { ColorScheme, DesktopLayout, WallpaperChoice } from '../catalog';

interface Props {
  layout: DesktopLayout;
  theme: ColorScheme;
  wallpaper: WallpaperChoice;
}

export default function DesktopPreview({ layout, theme, wallpaper }: Props) {
  const isCenter = layout === 'win11' || layout === 'minimal';
  const bgUrl =
    wallpaper === 'auto-24h'
      ? '/wallpapers/kaola-wallpaper-01.jpg'
      : `/wallpapers/${wallpaper}`;

  return (
    <div className={`preview-frame ${theme}`}>
      <div
        className="preview-wallpaper"
        style={{
          backgroundImage: `url(${bgUrl})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />

      {/* Desktop Icons */}
      <div className="preview-desktop-icons">
        <div className="mini-desk-icon">
          <div className="mini-icon-box" style={{ background: '#f59e0b', color: '#fff' }}>
            PC
          </div>
          <span>Máy tính</span>
        </div>
        <div className="mini-desk-icon">
          <div
            className="mini-icon-box"
            style={{ background: 'linear-gradient(135deg,#0f766e,#0284c7)', color: '#fff' }}
          >
            K
          </div>
          <span>Kaola Store</span>
        </div>
      </div>

      {/* Floating Start Menu Preview */}
      <div className={`mini-start-menu ${theme} ${isCenter ? 'center' : 'left'}`}>
        <div className="mini-search">Tìm ứng dụng, tệp, cài đặt...</div>
        <div className="mini-app-grid">
          <div className="mini-app-dot">
            <div className="mini-app-sq" style={{ background: '#0f766e' }} />
            <span>Store</span>
          </div>
          <div className="mini-app-dot">
            <div className="mini-app-sq" style={{ background: '#2563eb' }} />
            <span>Office</span>
          </div>
          <div className="mini-app-dot">
            <div className="mini-app-sq" style={{ background: '#f97316' }} />
            <span>Firefox</span>
          </div>
          <div className="mini-app-dot">
            <div className="mini-app-sq" style={{ background: '#0ea5e9' }} />
            <span>Zalo</span>
          </div>
          <div className="mini-app-dot">
            <div className="mini-app-sq" style={{ background: '#eab308' }} />
            <span>Tệp</span>
          </div>
          <div className="mini-app-dot">
            <div className="mini-app-sq" style={{ background: '#10b981' }} />
            <span>XML</span>
          </div>
          <div className="mini-app-dot">
            <div className="mini-app-sq" style={{ background: '#6366f1' }} />
            <span>Drive</span>
          </div>
          <div className="mini-app-dot">
            <div className="mini-app-sq" style={{ background: '#64748b' }} />
            <span>Cài đặt</span>
          </div>
        </div>
      </div>

      {/* Taskbar */}
      <div className={`mini-taskbar ${theme} ${layout === 'minimal' ? 'minimal' : ''}`}>
        <div className={`mini-tb-icons ${isCenter ? 'center' : ''}`}>
          <div
            className="mini-tb-btn"
            style={{ background: 'linear-gradient(135deg,#0f766e,#0284c7)', color: '#fff' }}
          >
            K
          </div>
          <div className="mini-tb-btn" style={{ background: '#eab308', color: '#fff' }} />
          <div className="mini-tb-btn" style={{ background: '#f97316', color: '#fff' }} />
          <div className="mini-tb-btn" style={{ background: '#2563eb', color: '#fff' }} />
          <div className="mini-tb-btn" style={{ background: '#0ea5e9', color: '#fff' }} />
        </div>
        {layout !== 'minimal' && <div className="mini-tray">VI · 12:30</div>}
      </div>
    </div>
  );
}
