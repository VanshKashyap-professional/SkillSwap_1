export type NavigationRouteId =
  | 'overview'
  | 'marketplace'
  | 'sessions'
  | 'wallet'
  | 'mentor-desk';

export interface NavigationRouteMeta {
  id: NavigationRouteId;
  label: string;
  pageTitle: string;
  description: string;
}
