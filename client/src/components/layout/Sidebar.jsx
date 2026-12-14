import { NavLink } from 'react-router-dom';
import clsx from 'clsx';
import { LogOut, X } from 'lucide-react';
import { NAV_ITEMS } from './navItems';
import { useAuth } from '../../context/AuthContext';

/** Turn the flat NAV_ITEMS list into [{ label, items }] while keeping the original order. */
function groupItems(items) {
  const groups = [];
  items.forEach((item) => {
    const label = item.group || '';
    let group = groups.find((g) => g.label === label);
    if (!group) {
      group = { label, items: [] };
      groups.push(group);
    }
    group.items.push(item);
  });
  return groups;
}

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth();
  const items = NAV_ITEMS.filter((i) => !i.roles || i.roles.includes(user?.role));
  const groups = groupItems(items);

  return (
    <>
      {open && (
        <div className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-sm lg:hidden" onClick={onClose} aria-hidden />
      )}
      <aside
        className={clsx(
          'fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200/80 bg-white transition-transform dark:border-slate-800 dark:bg-slate-900 lg:sticky lg:top-0 lg:h-screen lg:shrink-0 lg:self-start lg:translate-x-0',
          open ? 'translate-x-0 shadow-2xl lg:shadow-none' : '-translate-x-full'
        )}
      >
        {/* Brand */}
        <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-slate-200/80 px-5 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-brand-600 text-white shadow-sm shadow-brand-600/30 dark:ring-1 dark:ring-white/20">
              <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none" aria-hidden="true">
                <path d="M8 23c9 0 7-14 16-14" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                <circle cx="8" cy="23" r="4" fill="currentColor" />
                <circle cx="24" cy="9" r="4" fill="currentColor" />
              </svg>
            </div>
            <div className="leading-tight">
              <p className="text-[15px] font-semibold tracking-tight text-slate-900 dark:text-slate-100">ClientFlow</p>
              <p className="text-xs text-slate-400">Projects & clients</p>
            </div>
          </div>
          <button
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 lg:hidden dark:hover:bg-slate-800"
            onClick={onClose}
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation, grouped by category.
            The scrollbar is hidden; the list only scrolls if the screen is very short. */}
        <nav
          className="flex-1 overflow-y-auto overscroll-contain px-3 py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          aria-label="Main navigation"
        >
          {groups.map((group, index) => (
            <div
              key={group.label || 'main'}
              role="group"
              aria-label={group.label || undefined}
              className={clsx(index > 0 && 'mt-4 [@media(max-height:640px)]:mt-3')}
            >
              {group.label && (
                <p className="mb-1 flex items-center gap-2 px-3 text-xs font-medium text-slate-400 dark:text-slate-500">
                  {group.label}
                  <span className="h-px flex-1 bg-slate-100 dark:bg-slate-800" aria-hidden />
                </p>
              )}
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      onClick={onClose}
                      className={({ isActive }) =>
                        clsx(
                          // py-0.5 on very short screens so everything still fits without scrolling
                          'group flex items-center gap-3 rounded-xl py-1 pl-2 pr-3 text-sm font-medium transition-colors [@media(max-height:640px)]:py-0.5',
                          isActive
                            ? 'bg-brand-600 text-white shadow-md shadow-brand-600/20 dark:bg-brand-500'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <span
                            className={clsx(
                              'grid h-7 w-7 shrink-0 place-items-center rounded-lg transition-colors',
                              isActive
                                ? 'bg-white/20'
                                : 'group-hover:bg-white group-hover:shadow-sm dark:group-hover:bg-slate-700'
                            )}
                          >
                            <Icon
                              size={17}
                              className={clsx(
                                'transition-colors',
                                !isActive &&
                                  'text-slate-400 group-hover:text-brand-600 dark:group-hover:text-brand-300'
                              )}
                            />
                          </span>
                          <span className="truncate">{item.label}</span>
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Footer */}
        <div className="shrink-0 border-t border-slate-200/80 p-3 dark:border-slate-800">
          <button
            type="button"
            onClick={() => logout()}
            className="group flex w-full items-center gap-3 rounded-xl py-1 pl-2 pr-3 text-sm font-medium text-rose-600 transition-colors hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10 [@media(max-height:640px)]:py-0.5"
          >
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-rose-50 transition-colors group-hover:bg-white dark:bg-rose-500/10 dark:group-hover:bg-rose-500/20">
              <LogOut size={16} />
            </span>
            Sign out
          </button>
        </div>
      </aside>
    </>
  );
}