import { Columns3, LayoutDashboard, ListTodo, Settings, type LucideIcon } from 'lucide-react';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/board', label: 'Board', icon: Columns3 },
  { to: '/list', label: 'List', icon: ListTodo },
  { to: '/settings', label: 'Settings', icon: Settings },
];
