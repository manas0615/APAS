import React from 'react';
import { Badge } from '@/components/ui/badge';

interface StatusBadgeProps {
  active: boolean;
  activeLabel?: string;
  inactiveLabel?: string;
}

export function StatusBadge({
  active,
  activeLabel = 'Active',
  inactiveLabel = 'Inactive',
}: StatusBadgeProps) {
  return (
    <Badge variant={active ? 'default' : 'secondary'} className={active ? 'bg-emerald-500 hover:bg-emerald-600' : ''}>
      {active ? activeLabel : inactiveLabel}
    </Badge>
  );
}
