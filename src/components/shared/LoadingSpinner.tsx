import React from 'react';
import { twMerge } from 'tailwind-merge';

interface LoadingSpinnerProps extends React.HTMLAttributes<HTMLDivElement> {
  size?: 'sm' | 'md' | 'lg';
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  className,
  size = 'md',
  ...props
}) => {
  const sizes = {
    sm: 'h-4 w-4',
    md: 'h-6 w-6',
    lg: 'h-8 w-8'
  };

  return (
    <div
      className={twMerge(
        'animate-spin rounded-full border-2 border-slate-300 border-t-slate-900',
        sizes[size],
        className
      )}
      {...props}
    />
  );
};