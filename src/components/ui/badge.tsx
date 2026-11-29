import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-brand-600 text-white shadow-soft',
        secondary:
          'border-transparent bg-slate-200 text-slate-900 dark:bg-slate-700 dark:text-slate-100',
        destructive: 'border-transparent bg-red-600 text-white',
        outline:
          'border-slate-200 text-slate-900 bg-transparent dark:border-slate-700 dark:text-slate-300',
        success:
          'border-transparent bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400',
        warning:
          'border-transparent bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400',
        pending:
          'border-transparent bg-[#E4F3EC] text-[#1B5E2B] dark:bg-brand-900/30 dark:text-brand-100',
        approved:
          'border-transparent bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400',
        rejected:
          'border-transparent bg-rose-100 text-rose-800 dark:bg-rose-900/30 dark:text-rose-400',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
