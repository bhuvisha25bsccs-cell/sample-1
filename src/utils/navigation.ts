export const ROUTES = [
  'home',
  'practice',
  'word-bank',
  'progress',
  'settings',
  'review',
  'lightning',
  'contest-setup',
  'contest',
] as const;

export type Route = (typeof ROUTES)[number];

export interface NavItem {
  route: Route;
  label: string;
  shortLabel: string;
}

export const PRIMARY_NAV: readonly NavItem[] = [
  { route: 'home', label: 'Home', shortLabel: 'Home' },
  { route: 'practice', label: 'Practice', shortLabel: 'Practice' },
  { route: 'word-bank', label: 'Word Bank', shortLabel: 'Words' },
  { route: 'progress', label: 'Progress', shortLabel: 'Progress' },
];

export function isRoute(value: string): value is Route {
  return (ROUTES as readonly string[]).includes(value);
}

export function routeHref(route: Route): string {
  return `#/${route}`;
}

export function getRouteFromHash(hash: string): Route {
  const normalized = hash.replace(/^#\/?/, '').split('?')[0];
  return isRoute(normalized) ? normalized : 'home';
}

export function navigateTo(route: Route): void {
  window.location.hash = routeHref(route);
}
