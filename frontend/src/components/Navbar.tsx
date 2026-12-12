import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3 py-2 text-sm font-semibold transition ${
    isActive ? 'bg-white/20 text-white' : 'text-indigo-100 hover:bg-white/10 hover:text-white'
  }`;

/** The top bar: brand, page links, and who is logged in. */
export function Navbar() {
  const { user, logout } = useAuth();
  if (!user) return null;

  return (
    <header className="sticky top-0 z-10 bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 shadow-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
        <Link to="/" className="text-xl font-extrabold tracking-tight text-white" aria-label="TicketNest home">
          <span aria-hidden="true">🎟️ </span>TicketNest
        </Link>

        <nav className="order-3 flex w-full gap-1 sm:order-none sm:w-auto" aria-label="Main">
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
          <p className="text-sm text-indigo-100">
            <span className="hidden sm:inline">Hi, </span>
            <span className="font-semibold text-white">{user.name}</span>
            {user.role === 'admin' && (
              <span className="ml-2 rounded-full bg-white/20 px-2 py-0.5 text-xs font-semibold text-white">
                admin
              </span>
            )}
          </p>
          <button
            type="button"
            onClick={logout}
            className="rounded-lg border border-white/40 px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-white/10"
          >
            Log out
          </button>
        </div>
      </div>
    </header>
  );
}
