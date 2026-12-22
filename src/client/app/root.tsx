import { useEffect, useState, type ReactNode } from 'react';
import { Outlet, useLocation, useNavigate } from '@tanstack/react-router';

import { Menu, X } from 'lucide-react';

import { Avatar } from '../shared/ui/avatar';
import { Button } from '../shared/ui/button';

import { navItems, titleFor } from './nav';

export function RootLayout(): ReactNode {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const pathname = location.pathname;
  const pageTitle = titleFor(pathname);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && sidebarOpen) {
        setSidebarOpen(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => { window.removeEventListener('keydown', onKeyDown); };
  }, [sidebarOpen]);

  return (
    <div className="flex min-h-screen bg-background text-sm">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          aria-hidden="true"
          onClick={() => {
            setSidebarOpen(false);
          }}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-screen w-64 flex-shrink-0 flex-col overflow-y-auto border-r border-border bg-white p-4 transition-transform duration-200 lg:sticky lg:top-0 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between py-3 lg:hidden">
          <span className="text-lg font-semibold tracking-tight text-foreground">People Hub</span>
          <Button
            aria-label="Close navigation"
            className="h-8 w-8 p-0"
            onClick={() => {
              setSidebarOpen(false);
            }}
            size="sm"
            variant="ghost"
          >
            <X className="h-4 w-4" aria-hidden="true" strokeWidth={2} />
          </Button>
        </div>
        <div className={`hidden items-center justify-between py-3 lg:flex`}>
          <span className="text-lg font-semibold tracking-tight text-foreground">People Hub</span>
          <div className="grid place-items-center rounded-full bg-indigo-50 px-2 py-0.5">
            <span className="text-xs font-medium text-primary">Beta</span>
          </div>
        </div>
        <nav aria-label="Main">
          {navItems.map((item) => {
            const active = item.to === pathname;
            const Icon = item.icon;
            return (
              <button
                aria-current={active ? 'page' : undefined}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-indigo-50 text-primary'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
                key={item.to}
                onClick={() => {
                  setSidebarOpen(false);
                  void navigate({ to: item.to });
                }}
                type="button"
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.title}
              </button>
            );
          })}
        </nav>
      </aside>
      <div className="flex-1 min-w-0">
        <header className="sticky top-0 z-30 flex min-h-14 items-center gap-4 border-b border-border bg-white px-4 shadow-sm lg:h-16 lg:px-6">
          <Button
            aria-label="Open navigation"
            className="h-8 w-8 p-0 lg:hidden"
            onClick={() => {
              setSidebarOpen(true);
            }}
            size="sm"
            variant="ghost"
          >
            <Menu className="h-4 w-4" aria-hidden="true" strokeWidth={2} />
          </Button>
          <div className={`grow font-semibold tracking-tight text-foreground lg:text-base`}>
            {pageTitle}
          </div>
          <div className="grid place-items-center rounded-full bg-indigo-50 px-3 py-1.5">
            <Avatar name="HR Admin" size="sm" />
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl px-4 py-6 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
