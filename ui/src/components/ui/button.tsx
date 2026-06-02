/**
 * Button — themed to MIRSAD Watchtower palette.
 * Variants: default (accent), ghost, outline.
 * Inherits --accent, --bg-2, --line from CSS tokens.
 */
import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const buttonVariants = cva(
  [
    'inline-flex items-center justify-center gap-2',
    'font-mono text-[0.75rem] tracking-[0.08em] uppercase',
    'border rounded-[2px] transition-all duration-150 ease-out',
    'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--bg-0)]',
    'disabled:pointer-events-none disabled:opacity-40',
    'select-none cursor-pointer',
  ].join(' '),
  {
    variants: {
      variant: {
        default: [
          'bg-[oklch(0.69_0.13_42_/_0.10)] border-[var(--accent)] text-[var(--accent)]',
          'hover:bg-[var(--accent-wash)] hover:text-[var(--accent-bright)] hover:border-[var(--accent-bright)]',
          'active:bg-[oklch(0.69_0.13_42_/_0.18)]',
        ].join(' '),
        ghost: [
          'bg-transparent border-transparent text-[var(--fg-2)]',
          'hover:bg-[var(--bg-2)] hover:text-[var(--fg)] hover:border-[var(--line)]',
        ].join(' '),
        outline: [
          'bg-transparent border-[var(--line)] text-[var(--fg-2)]',
          'hover:border-[var(--flag)] hover:text-[var(--flag)]',
        ].join(' '),
        dismiss: [
          'bg-transparent border-[var(--line)] text-[var(--fg-2)]',
          'hover:border-[var(--flag)] hover:text-[var(--flag)]',
        ].join(' '),
      },
      size: {
        default: 'h-9 px-4 py-2',
        sm: 'h-7 px-3 py-1 text-[0.625rem]',
        lg: 'h-11 px-6 py-3',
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
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';

export { Button, buttonVariants };
