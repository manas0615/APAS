import React from 'react';
import { StyleSheet, ViewStyle, StyleProp } from 'react-native';
import { AppBadge } from '../ui/AppBadge';

export type SessionStatus = 'SCHEDULED' | 'ACTIVE' | 'ENDED' | 'CANCELLED';

interface SessionStatusBadgeProps {
  status: SessionStatus;
  style?: StyleProp<ViewStyle>;
}

export const SessionStatusBadge: React.FC<SessionStatusBadgeProps> = ({ status, style }) => {
  const getBadgeProps = () => {
    switch (status) {
      case 'ACTIVE':
        return { label: 'Active Now', variant: 'success' as const };
      case 'SCHEDULED':
        return { label: 'Scheduled', variant: 'info' as const };
      case 'ENDED':
        return { label: 'Ended', variant: 'neutral' as const };
      case 'CANCELLED':
        return { label: 'Cancelled', variant: 'error' as const };
      default:
        return { label: status, variant: 'neutral' as const };
    }
  };

  const props = getBadgeProps();

  return <AppBadge label={props.label} variant={props.variant} style={style} />;
};
