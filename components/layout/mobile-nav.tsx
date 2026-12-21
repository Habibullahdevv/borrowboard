"use client";

import { useState } from "react";
import { Menu } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Brand } from "@/components/layout/app-sidebar";
import { NavList } from "@/components/layout/nav-list";

export function MobileNav({ pendingCount }: { pendingCount: number }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          aria-label="Open navigation menu"
          className="inline-grid h-9 w-9 place-items-center rounded-[9px] border border-transparent text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text)] md:hidden"
        >
          <Menu size={17} strokeWidth={1.9} />
        </button>
      </SheetTrigger>
      <SheetContent side="left" className="w-[260px] px-3.5 py-4">
        <SheetHeader className="p-0">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <Brand onNavigate={close} />
        </SheetHeader>
        <div className="mt-6">
          <NavList pendingCount={pendingCount} onNavigate={close} />
        </div>
        <div className="mt-auto border-t border-[var(--color-divider)] pt-3">
          <NavList variant="settings" onNavigate={close} />
        </div>
      </SheetContent>
    </Sheet>
  );
}
