import { createContext, useContext, type ReactNode } from "react";

export interface AdminHeaderContextValue {
  headerActions: ReactNode;
  setHeaderActions: (actions: ReactNode) => void;
  /** Extra breadcrumb levels after the current section, e.g. ["Viết bài mới"]. */
  crumbs: string[];
  setCrumbs: (crumbs: string[]) => void;
  /** Optional node rendered right next to the breadcrumb capsule, e.g. the streak badge. */
  titleExtra: ReactNode;
  setTitleExtra: (node: ReactNode) => void;
}

export const AdminHeaderContext = createContext<AdminHeaderContextValue | null>(null);

/** Page actions registered by `AdminPageHeader` and rendered in the admin top header. */
export function useAdminHeader() {
  return useContext(AdminHeaderContext);
}
