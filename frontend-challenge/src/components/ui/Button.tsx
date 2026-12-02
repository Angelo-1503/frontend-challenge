import { cva } from 'class-variance-authority';
import type { VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import type { ComponentProps } from 'react';
import { twMerge } from 'tailwind-merge';

const buttonVariants = cva(
  'inline-flex min-h-10 items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        primary: 'bg-primary text-primary-foreground hover:bg-primary-light',
        outline: 'border border-border-soft text-foreground hover:bg-accent',
        ghost: 'text-text-secondary hover:bg-accent hover:text-foreground',
      },
      size: {
        default: '',
        icon: 'size-11 px-0',
      },
    },
    defaultVariants: { variant: 'primary', size: 'default' },
  },
);

type ButtonProps = ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean };

export function Button({ asChild, className, size, variant, type, ...props }: ButtonProps) {
  const Component = asChild ? Slot.Root : 'button';

  return (
    <Component
      className={twMerge(buttonVariants({ variant, size }), className)}
      type={asChild ? undefined : type ?? 'button'}
      {...props}
    />
  );
}

