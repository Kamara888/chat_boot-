'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import { useState, useEffect } from 'react';

interface SidebarProps {
  onToggleDashboard?: () => void;
}

export default function Sidebar({ onToggleDashboard }: SidebarProps) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const user = session?.user;
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [showLogout, setShowLogout] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  const navItems = [
    { href: '/chat', icon: '💬', label: 'Chat' },
    { href: '/mood', icon: '😊', label: 'Mood Tracker' },
    { href: '/crisis', icon: '🆘', label: 'Crisis Help' },
    { href: '/resources', icon: '📚', label: 'Resources' },
  ];

  const handleNavClick = () => {
    if (isMobile) setMobileOpen(false);
  };

  const closeMobile = () => setMobileOpen(false);

  const content = (
    <>
      <div
        className="sidebar-header clickable"
        onClick={() => { if (isMobile) closeMobile(); else onToggleDashboard?.(); }}
        title="Toggle dashboard panel"
        role="button"
        tabIndex={0}
        onKeyDown={e => {
          if ((e.key === 'Enter' || e.key === ' ') && onToggleDashboard) onToggleDashboard();
        }}
      >
        <div className="logo-icon">M</div>
        <div>
          <div className="logo-text">Mindful<span>Chat</span></div>
          <div className="logo-sub">Wellness Assistant</div>
        </div>
      </div>

      <nav className="nav" onClick={handleNavClick}>
        {navItems.map(item => (
          <Link
            key={item.href}
            href={item.href}
            className={`nav-item ${pathname === item.href ? 'active' : ''}`}
          >
            <span className="icon">{item.icon}</span>
            {item.label}
          </Link>
        ))}
      </nav>

      <div className="sidebar-footer">
        {user ? (
          <>
            <div
              className="user-card"
              onClick={() => setShowLogout(v => !v)}
              role="button"
              tabIndex={0}
              onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') setShowLogout(v => !v); }}
              style={{ cursor: 'pointer' }}
            >
              <div className="user-avatar">
                {user.name?.charAt(0) || 'U'}
              </div>
              <div className="user-info">
                <div className="user-name">{user.name || 'User'}</div>
                <div className="user-status">
                  <span className="status-dot online" />
                  Online
                </div>
              </div>
              <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--text3)', transition: 'transform 0.2s ease', transform: showLogout ? 'rotate(180deg)' : 'rotate(0deg)' }}>
                ▾
              </span>
            </div>
            <div style={{
              maxHeight: showLogout ? 60 : 0,
              opacity: showLogout ? 1 : 0,
              overflow: 'hidden',
              transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
            }}>
              <button
                onClick={() => signOut({ callbackUrl: '/login' })}
                style={{
                  width: '100%', marginTop: 6, padding: '8px 14px', borderRadius: 'var(--radius-sm)',
                  border: 'none', background: 'rgba(255,107,107,0.1)', color: 'var(--danger)',
                  fontSize: 12.5, cursor: 'pointer', fontFamily: 'inherit', fontWeight: 500,
                  transition: 'var(--transition)',
                }}
                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,107,107,0.2)'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,107,107,0.1)'; }}
                onKeyDown={e => { if (e.key === 'Escape') setShowLogout(false); }}
              >
                Sign Out
              </button>
            </div>
          </>
        ) : (
          <div className="user-card">
            <div className="user-avatar">G</div>
            <div className="user-info">
              <div className="user-name">Guest</div>
              <div className="user-status">
                <Link href="/login" style={{ color: 'var(--accent)', textDecoration: 'none', fontSize: '11px' }}>
                  Sign in to save progress
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );

  return (
    <>
      {isMobile && (
        <button
          className="sidebar-hamburger"
          onClick={() => setMobileOpen(v => !v)}
          aria-label="Toggle navigation menu"
        >
          ☰
        </button>
      )}

      {isMobile ? (
        <>
          {mobileOpen && <div className="backdrop-fixed" onClick={closeMobile} />}
          <aside className={`sidebar sidebar-mobile ${mobileOpen ? 'sidebar-mobile-open' : ''}`}>
            {content}
          </aside>
        </>
      ) : (
        <aside className="sidebar">{content}</aside>
      )}
    </>
  );
}
