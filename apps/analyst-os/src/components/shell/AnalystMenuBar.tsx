import { useEffect, useRef, useState } from "react";
import { cn } from "@valstine/ui/lib/utils";

export interface MenuItem {
  label: string;
  shortcut?: string;
  action?: () => void;
  separator?: boolean;
  disabled?: boolean;
}

export interface MenuDef {
  label: string;
  items: MenuItem[];
}

/**
 * Token-styled clone of Studio's MenuBar.tsx dropdown pattern, generic over
 * a `menus` prop instead of reading from the shared app-store — analyst-os's
 * File/Edit/View/Go/Run/Terminal/Help menu definitions live in the Workbench
 * itself (chromeMenus) and get passed in here.
 */
function DropdownMenu({ menu, onClose }: { menu: MenuDef; onClose: () => void }) {
  return (
    <div className="absolute left-0 top-full z-[100] mt-0.5 min-w-[220px] rounded-md border border-border bg-popover py-1 shadow-xl">
      {menu.items.map((item, i) =>
        item.separator ? (
          <div key={i} className="mx-2 my-1 h-px bg-border" />
        ) : (
          <button
            key={i}
            disabled={item.disabled}
            onClick={() => {
              item.action?.();
              onClose();
            }}
            className={cn(
              "flex w-full items-center justify-between px-3 py-1.5 text-left text-xs transition-colors",
              item.disabled
                ? "cursor-default text-muted-foreground/50"
                : "text-foreground hover:bg-accent",
            )}
          >
            <span>{item.label}</span>
            {item.shortcut && (
              <span className="ml-8 text-[10px] text-muted-foreground">
                {item.shortcut}
              </span>
            )}
          </button>
        ),
      )}
    </div>
  );
}

export function AnalystMenuBar({ menus }: { menus: MenuDef[] }) {
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const menuBarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openMenu) return;
    const handler = (e: MouseEvent) => {
      if (menuBarRef.current && !menuBarRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [openMenu]);

  return (
    <div ref={menuBarRef} className="flex shrink-0 items-center gap-0 max-md:hidden">
      {menus.map((menu) => (
        <div key={menu.label} className="relative">
          <button
            onMouseDown={() => setOpenMenu(openMenu === menu.label ? null : menu.label)}
            onMouseEnter={() => (openMenu ? setOpenMenu(menu.label) : null)}
            className={cn(
              "rounded-sm px-2.5 py-1 text-xs transition-colors",
              openMenu === menu.label
                ? "bg-accent text-foreground"
                : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
            )}
          >
            {menu.label}
          </button>
          {openMenu === menu.label && (
            <DropdownMenu menu={menu} onClose={() => setOpenMenu(null)} />
          )}
        </div>
      ))}
    </div>
  );
}
