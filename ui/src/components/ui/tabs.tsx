/**
 * Tabs — themed to MIRSAD Watchtower palette.
 * Wraps Radix UI Tabs. Console / Benchmark switcher.
 */
import * as React from 'react';
import * as TabsPrimitive from '@radix-ui/react-tabs';
import { cn } from '../../lib/utils';

const Tabs = TabsPrimitive.Root;

const TabsList = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.List
    ref={ref}
    className={cn(
      'inline-flex items-center gap-1 p-0',
      className
    )}
    {...props}
  />
));
TabsList.displayName = TabsPrimitive.List.displayName;

const TabsTrigger = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Trigger
    ref={ref}
    className={cn(
      // Base
      'font-mono text-[0.6875rem] tracking-[0.08em] uppercase',
      'px-3 py-1 border rounded-[2px]',
      'cursor-pointer select-none',
      'transition-colors duration-150 ease-out',
      // Inactive
      'border-transparent text-[var(--fg-3)]',
      'hover:text-[var(--fg-2)] hover:border-[var(--line)]',
      // Active (data-state=active)
      'data-[state=active]:bg-[var(--bg-2)] data-[state=active]:border-[var(--accent)] data-[state=active]:text-[var(--accent)] data-[state=active]:cursor-default',
      // Focus
      'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--bg-1)]',
      'disabled:pointer-events-none disabled:opacity-40',
      className
    )}
    {...props}
  />
));
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName;

const TabsContent = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Content
    ref={ref}
    className={cn('flex-1 min-h-0 flex flex-col overflow-hidden', className)}
    {...props}
  />
));
TabsContent.displayName = TabsPrimitive.Content.displayName;

export { Tabs, TabsList, TabsTrigger, TabsContent };
