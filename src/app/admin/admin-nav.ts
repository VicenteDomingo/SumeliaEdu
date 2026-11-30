import { NavItem } from '../shared/models/nav-item.model';

// Enllaços del menú de l'ADMIN
export const ADMIN_NAV: NavItem[] = [
  { label: 'Home', icon: 'home', route: '/admin/dashboard', enabled: true },
  { label: 'Students', icon: 'groups', route: '/admin/students', enabled: true },
  { label: 'Classes', icon: 'school', route: '/admin/classes', enabled: true },
  { label: 'Announcements', icon: 'campaign', route: '/admin/announcements', enabled: true },
  { label: 'Fees', icon: 'payments', route: '/admin/fees', enabled: false }
];