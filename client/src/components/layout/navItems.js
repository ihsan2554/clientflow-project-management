import {
  LayoutDashboard,
  Users,
  FolderKanban,
  CheckSquare,
  UsersRound,
  ReceiptText,
  CalendarDays,
  Bell,
  Activity,
} from 'lucide-react';

/**
 * `group` = judul kategori tempat menu ini ditampilkan di sidebar.
 *           Menu tanpa group (Dashboard) tampil paling atas tanpa judul.
 *           Urutan kategori mengikuti urutan pemakaiannya di bawah ini.
 * `roles` omitted = visible to everyone. Otherwise restricted.
 *           Kategori yang semua menunya tersembunyi akan ikut disembunyikan.
 */
export const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },

  { to: '/projects', label: 'Projects', icon: FolderKanban, group: 'Work' },
  { to: '/tasks', label: 'Tasks', icon: CheckSquare, group: 'Work' },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays, group: 'Work' },

  { to: '/clients', label: 'Clients', icon: Users, group: 'People' },
  { to: '/team', label: 'Team', icon: UsersRound, group: 'People' },

  { to: '/invoices', label: 'Invoices', icon: ReceiptText, group: 'Finance', roles: ['admin', 'manager'] },

  { to: '/notifications', label: 'Notifications', icon: Bell, group: 'Updates' },
  { to: '/activity', label: 'Activity', icon: Activity, group: 'Updates' },
];