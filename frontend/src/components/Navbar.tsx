import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm transition-colors ${
      isActive
        ? 'font-medium text-[#18181B] underline decoration-[#9A3412] decoration-1 underline-offset-6'
        : 'text-[#6B665E] hover:text-[#18181B]'
    }`;

  return (
    <header className="border-b border-[#E4E0D8] bg-[#FAF9F5]/95 backdrop-blur-xs">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <Link
          to="/"
          className="font-serif text-2xl font-medium tracking-tight text-[#18181B]"
        >
          Jegyzetek<span className="text-[#9A3412]">.</span>
        </Link>

        <nav className="flex flex-wrap items-center gap-5">
          <NavLink to="/" end className={navLinkClass}>
            Cikkek
          </NavLink>

          {user ? (
            <>
              <NavLink to="/admin/posts" className={navLinkClass}>
                Szerkesztő
              </NavLink>

              {isAdmin && (
                <NavLink to="/admin/comments" className={navLinkClass}>
                  Moderálás
                </NavLink>
              )}

              <div className="flex items-center gap-3 border-l border-[#E4E0D8] pl-4">
                <span className="hidden text-xs text-[#6B665E] sm:inline">
                  {user.name}{' '}
                  <span className="font-mono text-[11px] text-[#9A3412]">[{user.role}]</span>
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="cursor-pointer text-xs font-medium text-[#6B665E] underline-offset-4 transition-colors hover:text-[#18181B] hover:underline"
                >
                  Kilépés
                </button>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-4 border-l border-[#E4E0D8] pl-4">
              <NavLink to="/login" className={navLinkClass}>
                Belépés
              </NavLink>
              <Link
                to="/register"
                className="rounded-md bg-[#18181B] px-3 py-1.5 text-xs font-medium text-[#FAF9F5] transition-colors hover:bg-[#302F2C]"
              >
                Regisztráció
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
