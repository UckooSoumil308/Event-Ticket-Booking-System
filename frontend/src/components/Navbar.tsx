import { LogOut, Menu, ShieldCheck, Ticket, X } from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { RegionSelector } from './RegionSelector';

export function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/login');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-xs font-semibold uppercase tracking-[0.14em] transition-colors px-3 py-2 rounded-full ${
      isActive
        ? 'text-white bg-white/10 border border-white/15'
        : 'text-zinc-400 hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-50 glass-nav">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Mark */}
        <Link
          to="/"
          className="flex items-center gap-2.5 group"
          onClick={() => setMobileOpen(false)}
        >
          <span className="w-9 h-9 rounded-xl gradient-accent flex items-center justify-center shadow-glow transition-transform group-hover:scale-105">
            <Ticket className="w-4 h-4 text-white" />
          </span>
          <span className="font-display font-extrabold tracking-[0.18em] text-base text-white">
            QUICKETS
          </span>
        </Link>

        {/* Desktop Nav Links */}
        <nav className="hidden md:flex items-center gap-2" aria-label="Primary">
          <NavLink to="/" end className={navLinkClass}>
            Events
          </NavLink>
          <NavLink to="/bookings" className={navLinkClass}>
            My Bookings
          </NavLink>
          {isAdmin && (
            <NavLink to="/admin" className={navLinkClass}>
              Admin Studio
            </NavLink>
          )}
        </nav>

        {/* Region, User Info & Logout */}
        <div className="hidden md:flex items-center gap-3">
          <RegionSelector />

          {user && (
            <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-[#141419] border border-[#23232D]">
              <span className="text-xs font-medium text-zinc-200 max-w-[140px] truncate">
                {user.name}
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                  isAdmin
                    ? 'gradient-accent text-white'
                    : 'bg-[#FF4D3D]/15 text-[#FF4D3D] border border-[#FF4D3D]/30'
                }`}
              >
                {isAdmin && <ShieldCheck className="w-3 h-3" />}
                {user.role}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold text-zinc-300 hover:text-white bg-[#141419] hover:bg-[#1E1E26] border border-[#23232D] transition-colors"
          >
            <LogOut className="w-3.5 h-3.5 text-[#FF4D3D]" />
            Logout
          </button>
        </div>

        {/* Mobile Menu Toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="md:hidden p-2 rounded-lg bg-[#141419] border border-[#23232D] text-zinc-300 hover:text-white"
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#23232D] bg-[#0A0A0D]/95 px-4 py-4 space-y-3">
          {user && (
            <div className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-[#141419] border border-[#23232D]">
              <div>
                <p className="text-sm font-medium text-white">{user.name}</p>
                <p className="text-xs text-zinc-400">{user.email}</p>
              </div>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                  isAdmin
                    ? 'gradient-accent text-white'
                    : 'bg-[#FF4D3D]/15 text-[#FF4D3D]'
                }`}
              >
                {user.role}
              </span>
            </div>
          )}

          <div className="flex flex-col gap-1">
            <NavLink
              to="/"
              end
              className={navLinkClass}
              onClick={() => setMobileOpen(false)}
            >
              Events
            </NavLink>
            <NavLink
              to="/bookings"
              className={navLinkClass}
              onClick={() => setMobileOpen(false)}
            >
              My Bookings
            </NavLink>
            {isAdmin && (
              <NavLink
                to="/admin"
                className={navLinkClass}
                onClick={() => setMobileOpen(false)}
              >
                Admin Studio
              </NavLink>
            )}
          </div>

          <div className="pt-1">
            <RegionSelector compact />
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-[#141419] border border-[#23232D] hover:border-[#FF4D3D]/40 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5 text-[#FF4D3D]" />
            Logout
          </button>
        </div>
      )}
    </header>
  );
}
