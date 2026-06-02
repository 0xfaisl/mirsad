/**
 * Badge — themed to MIRSAD Watchtower.
 * Variants: default (accent-tinted), source-ofac (red), source-un (neutral), band.
 */
import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const badgeVariants = cva(
  'inline-flex items-center font-mono text-[0.5625rem] tracking-[0.1em] uppercase rounded-[2px] border px-[6px] py-[2px] transition-colors duration-150',
  {
    variants: {
      variant: {
        default: 'border-[var(--line)] text-[var(--fg-2)] bg-transparent',
        accent:  'border-[var(--accent-dim)] text-[var(--accent-dim)] bg-[var(--accent-wash-2)]',
        ofac:    'border-[oklch(0.56_0.17_25_/_0.7)] text-[var(--flag)] bg-[oklch(0.56_0.17_25_/_0.08)]',
        un:      'border-[var(--line-bright)] text-[var(--fg-2)] bg-transparent',
        strong:  'border-[var(--accent)] text-[var(--accent)] bg-[var(--accent-wash-2)]',
        possible:'border-[var(--accent-dim)] text-[var(--accent-dim)] bg-transparent',
        weak:    'border-[var(--line)] text-[var(--fg-3)] bg-transparent',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
