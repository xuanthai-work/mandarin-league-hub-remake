import { useMemo, useState, type ReactNode } from "react";
import { AdminHeaderContext } from "@/components/admin/admin-header-context";

/** Shares page-level actions and crumbs with the admin top header. */
export function AdminHeaderProvider({ children }: { children: ReactNode }) {
  const [headerActions, setHeaderActions] = useState<ReactNode>(null);
  const [crumbs, setCrumbs] = useState<string[]>([]);
  const [titleExtra, setTitleExtra] = useState<ReactNode>(null);
  const value = useMemo(
    () => ({ headerActions, setHeaderActions, crumbs, setCrumbs, titleExtra, setTitleExtra }),
    [headerActions, crumbs, titleExtra],
  );
  return <AdminHeaderContext.Provider value={value}>{children}</AdminHeaderContext.Provider>;
}
