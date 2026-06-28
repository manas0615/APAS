import React, { useMemo } from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { spacing } from '../../theme/tokens';

export interface ResponsiveGridProps {
  children: React.ReactNode;
  style?: ViewStyle;
  columns?: number;
  gap?: number;
}

export const ResponsiveGrid: React.FC<ResponsiveGridProps> = ({
  children,
  style,
  columns = 2,
  gap = spacing.md,
}) => {
  const rows = useMemo(() => {
    const validChildren = React.Children.toArray(children).filter(React.isValidElement);
    const chunked: React.ReactNode[][] = [];
    
    for (let i = 0; i < validChildren.length; i += columns) {
      const rowChunk = validChildren.slice(i, i + columns);
      
      // Pad the last row with empty views to ensure graceful left-alignment and equal sizing
      while (rowChunk.length < columns) {
        rowChunk.push(<View key={`dummy-${i}-${rowChunk.length}`} style={styles.gridItem} />);
      }
      
      chunked.push(rowChunk);
    }
    
    return chunked;
  }, [children, columns]);

  return (
    <View style={[styles.container, { gap }, style]}>
      {rows.map((row, rowIndex) => (
        <View key={`row-${rowIndex}`} style={[styles.row, { gap }]}>
          {row.map((child, childIndex) => (
            <View key={`cell-${rowIndex}-${childIndex}`} style={styles.gridItem}>
              {child}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    // No explicit width — inherits from padded parent (ScreenContent)
  },
  row: {
    flexDirection: 'row',
    // No explicit width — flex row children size via flex: 1
  },
  gridItem: {
    flex: 1,
  },
});
