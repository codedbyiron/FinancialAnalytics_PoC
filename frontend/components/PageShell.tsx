"use client";

import { ReactNode, useEffect } from "react";
import { usePathname } from "next/navigation";

type PageShellProps = {
  children: ReactNode;
  className?: string;
  /** Use on full-height pages (e.g. chat) so min-height does not block internal scrolling. */
  constrainHeight?: boolean;
};

function unlockPageScroll() {
  document.documentElement.style.removeProperty("overflow");
  document.body.style.removeProperty("overflow");
}

export function PageShell({ children, className = "", constrainHeight = false }: PageShellProps) {
  const pathname = usePathname();

  useEffect(() => {
    unlockPageScroll();
  }, [pathname]);

  const heightClass = constrainHeight
    ? "flex min-h-0 flex-1 flex-col overflow-hidden"
    : "flex-1";

  return <main className={`app-shell ${heightClass} ${className}`}>{children}</main>;
}
