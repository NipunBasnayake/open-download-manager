import { forwardRef, type InputHTMLAttributes } from 'react';
import { cn } from '@src/utils/cn';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...props }, ref) {
    return <input ref={ref} className={cn('odm-input', className)} {...props} />;
  },
);
