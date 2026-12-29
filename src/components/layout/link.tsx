import type { ReactNode } from 'react';
import { cn } from '@src/utils/cn';

export function Link({
  href,
  icon,
  children,
}: {
  href: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <a href={href} className={cn('odm-sidebar-link')}>
      {icon}
      {children}
    </a>
  );
}
