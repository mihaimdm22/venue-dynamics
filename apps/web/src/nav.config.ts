export interface NavItem {
  href: string;
  label: string;
  /** active when the pathname starts with this (falls back to href) */
  match?: string;
  exact?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/concierge", label: "Concierge" },
  { href: "/admin", label: "Admin" },
  { href: "/order/demo", label: "Class Plan", match: "/order" },
  { href: "/", label: "Landing", exact: true },
];

export function isActive(pathname: string, item: NavItem): boolean {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(item.match ?? item.href);
}
