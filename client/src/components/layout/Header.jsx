import { useNavigate } from 'react-router-dom';
import { ChevronDown, LogOut, Menu, Moon, Sun, User as UserIcon } from 'lucide-react';
import Avatar from '../ui/Avatar';
import Badge from '../ui/Badge';
import Dropdown, { DropdownItem } from '../ui/Dropdown';
import NotificationBell from './NotificationBell';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

export default function Header({ onMenuClick }) {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/80 px-4 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80 sm:px-6 lg:px-8">
      {/* Left: menu button (mobile) + greeting */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          onClick={onMenuClick}
          className="grid h-10 w-10 place-items-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40 lg:hidden dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          aria-label="Open menu"
        >
          <Menu size={20} />
        </button>

        <span className="text-[15px] font-semibold tracking-tight text-slate-900 dark:text-slate-100 sm:hidden">
          Meridian
        </span>

        <div className="hidden min-w-0 leading-tight sm:block">
          <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
            {greeting()}, {user?.name?.split(' ')[0]}
          </p>
          <p className="mt-0.5 truncate text-xs text-slate-400">{today()}</p>
        </div>
      </div>

      {/* Right: theme, notifications, profile */}
      <div className="flex items-center gap-1 sm:gap-1.5">
        <button
          onClick={toggle}
          className="grid h-10 w-10 place-items-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        <NotificationBell />

        <div className="mx-1.5 hidden h-6 w-px bg-slate-200 dark:bg-slate-800 sm:block" aria-hidden />

        <Dropdown
          align="right"
          className="w-64"
          trigger={
            <button className="flex items-center gap-2.5 rounded-xl p-1 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40 dark:hover:bg-slate-800 sm:pr-2">
              <Avatar name={user?.name} src={user?.avatar_url} size="sm" />
              <div className="hidden text-left sm:block">
                <p className="text-sm font-medium leading-tight text-slate-800 dark:text-slate-100">{user?.name}</p>
                <p className="text-xs leading-tight text-slate-400">{user?.email}</p>
              </div>
              <ChevronDown size={16} className="hidden text-slate-400 sm:block" />
            </button>
          }
        >
          <div className="flex items-center gap-3 px-3 py-3">
            <Avatar name={user?.name} src={user?.avatar_url} size="md" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{user?.name}</p>
              <p className="truncate text-xs text-slate-400">{user?.email}</p>
              <div className="mt-1.5">
                <Badge value={user?.role} />
              </div>
            </div>
          </div>
          <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
          <DropdownItem onClick={() => navigate('/settings')}>
            <UserIcon size={16} /> Profile & settings
          </DropdownItem>
          <DropdownItem danger onClick={() => logout()}>
            <LogOut size={16} /> Sign out
          </DropdownItem>
        </Dropdown>
      </div>
    </header>
  );
}

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

function today() {
  return new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
}