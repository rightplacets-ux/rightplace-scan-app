import type { ReactNode } from 'react';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { BottomNav } from './BottomNav';
import { Breadcrumb } from './Breadcrumb';
import { cn } from '@/lib/utils';

export function Shell({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn('min-h-screen bg-[#F5FAF7] dark:bg-slate-950', className)}>
      <Header />
      <div className="flex">
        <Sidebar />
        <div className="flex-1 relative">
          <main className="min-h-[calc(100vh-5rem)] px-4 py-4 pb-20 md:px-6 md:pb-6">
            <Breadcrumb className="mb-4" />
            {children}
          </main>
          <BottomNav className="md:hidden" />
        </div>
      </div>
    </div>
  );
}
