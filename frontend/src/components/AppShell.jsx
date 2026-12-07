import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import AppHeader from './AppHeader';

export default function AppShell({ nav = [], user, onLogout, children }) {
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  return (
    <div className="app-shell">
      <AppHeader user={user} onLogout={onLogout} />

      <div className="app-body">
        <aside className={`sidebar${menuOpen ? ' is-open' : ''}`}>
          <div className="side-brand">SIASAT</div>
          <nav className="side-nav" aria-label="Menu utama">
            {nav.map((entry) => (
              entry.items ? (
                <div className="nav-group" key={entry.label}>
                  <p className="nav-group-label">{entry.label}</p>
                  {entry.items.map((item) => (
                    <NavLink key={item.to} to={item.to} end={item.end} className="nav-link">
                      {item.label}
                    </NavLink>
                  ))}
                </div>
              ) : (
                <NavLink key={entry.to} to={entry.to} end={entry.end} className="nav-link nav-link-top">
                  {entry.label}
                </NavLink>
              )
            ))}
          </nav>
        </aside>

        {menuOpen ? (
          <button type="button" className="sidebar-backdrop" aria-label="Tutup menu" onClick={() => setMenuOpen(false)} />
        ) : null}

        <div className="app-main">
          <button type="button" className="app-menu" onClick={() => setMenuOpen(true)}>Menu</button>
          <main className="page">{children}</main>
        </div>
      </div>
    </div>
  );
}
