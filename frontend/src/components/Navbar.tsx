import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { ThemeToggle } from './ThemeToggle';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-full px-4 py-2 text-sm font-medium transition duration-200 ${
    isActive ? 'bg-white/10 text-white shadow-inner shadow-white/5' : 'text-zinc-400 hover:bg-white/5 hover:text-white'
  }`;

/** The floating top bar: brand, page links, and who is logged in. */
export function Navbar() {
  const { user, logout } = useAuth();
  if (!user) return null;

  return (
    <header className="sticky top-0 z-20 px-3 pt-3 sm:px-4 sm:pt-4">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-3xl border border-white/10 bg-canvas/60 px-4 py-2.5 shadow-2xl shadow-black/40 backdrop-blur-2xl sm:rounded-full sm:px-5">
        <Link to="/" className="text-lg font-semibold tracking-tight text-white" aria-label="TicketNest home">
          <span aria-hidden="true">🎟️ </span>
          Ticket<span className="text-gradient">Nest</span>
        </Link>

        <nav className="order-3 flex w-full justify-center gap-1 sm:order-none sm:w-auto" aria-label="Main">
          <NavLink to="/" end className={linkClass}>
            Events
          </NavLink>
          <NavLink to="/bookings" className={linkClass}>
            My bookings
          </NavLink>
          {user.role === 'admin' && (
            <NavLink to="/admin" className={linkClass}>
              Admin
            </NavLink>
          )}
        </nav>

        <div className="flex items-center gap-3">
          <p className="text-sm text-zinc-400">
            <span className="hidden sm:inline">Hi, </span>
            <span className="font-medium text-white">{user.name}</span>
            {user.role === 'admin' && (
              <span className="ml-2 rounded-full border border-violet-400/30 bg-violet-500/15 px-2 py-0.5 text-xs font-medium text-violet-200">
                admin
              </span>
            )}
          </p>
          <ThemeToggle />
          <button
            type="button"
            onClick={logout}
            className="rounded-full border border-white/10 px-3.5 py-1.5 text-sm font-medium text-zinc-300 transition duration-200 hover:border-white/25 hover:bg-white/5 hover:text-white"
          >
            Log out
          </button>
        </div>
      </div>
    </header>
  );
}
