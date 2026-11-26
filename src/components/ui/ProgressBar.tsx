import { StyleSheet, View } from 'react-native';

import { colors, radii } from '@/theme';

interface ProgressBarProps {
  /** 0 to 1. Values outside are clamped for drawing (e.g. 1.5 = over budget draws full). */
  progress: number;
  color: string;
  /** What the bar represents, e.g. "Food, 40% of spending". Read by screen readers. */
  accessibilityLabel: string;
  height?: number;
  trackColor?: string;
}

/**
 * A plain-View bar chart primitive: a track with a filled inner View whose
 * width is a percentage. No SVG or chart library needed.
 */
export function ProgressBar({ progress, color, accessibilityLabel, height = 8, trackColor = colors.surfaceMuted }: ProgressBarProps) {
  // Guard against NaN/Infinity as well as out-of-range values.
  const clamped = Number.isFinite(progress) ? Math.min(Math.max(progress, 0), 1) : 0;
  const percent = Math.round(clamped * 100);

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: percent }}
      style={[styles.track, { height, backgroundColor: trackColor, borderRadius: height / 2 }]}
    >
      <View style={[styles.fill, { width: `${percent}%`, backgroundColor: color, borderRadius: height / 2 }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { width: '100%', overflow: 'hidden', borderRadius: radii.pill },
  fill: { height: '100%' },
});
