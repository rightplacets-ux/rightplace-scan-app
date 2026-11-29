import * as React from 'react';
import { cn } from '@/lib/utils';

export interface SeparatorProps extends React.HTMLAttributes<HTMLHRElement> {}

export function Separator({ className, ...props }: SeparatorProps) {
  return (
    <hr
      className={cn(
        'mx-auto my-0 h-[1px] w-full shrink-0 border-0 bg-slate-200 dark:bg-slate-700',
        className
      )}
      {...props}
    />
  );
}
