import type { LucideIcon } from 'lucide-react';

import { Building, CalendarClock, Gauge, Users } from 'lucide-react';

export interface NavItem {
  title: string;
  to: string;
  icon: LucideIcon;
  mobileOnly?: boolean;
}




export const navItems: NavItem[] = [
  { title: 'Dashboard', to: '/', icon: Gauge },
  { title: 'Employees', to: '/employees', icon: Users },
  { title: 'Departments', to: '/departments', icon: Building },
  { title: 'Leave', to: '/leave', icon: CalendarClock },
];

export function titleFor(pathname: string): string {
  if (pathname === '/') {
    return 'Dashboard';
  }
  const item = navItems.find((nav) => pathname === nav.to || pathname.startsWith(`${nav.to}/`));
  return item === undefined ? 'Page' : item.title;
}
