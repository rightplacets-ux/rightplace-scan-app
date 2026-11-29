import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center rounded-lg text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-brand-600 focus:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 gap-2',
  {
    variants: {
      variant: {
        default: 'bg-[#039844] text-white hover:bg-[#1B5E2B]',
        outline:
          'border border-brand-600/15 bg-white text-slate-900 hover:bg-brand-50 hover:text-brand-700 dark:border-brand-500/20 dark:bg-slate-800 dark:text-white dark:hover:bg-brand-900/30',
        destructive: 'bg-red-600 text-white hover:bg-red-700 shadow-soft',
        ghost: 'text-slate-900 hover:bg-brand-50 dark:text-white dark:hover:bg-brand-900/30',
      },
      size: {
        default: 'h-9 px-4',
        sm: 'h-8 px-3 text-xs',
        lg: 'h-10 px-5',
        icon: 'h-8 w-8 p-0',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export function Button({ className, variant, size, ...props }: ButtonProps) {
  return (
    <button className={cn(buttonVariants({ variant, size, className }))} {...props} />
  );
}
