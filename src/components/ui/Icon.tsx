import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';

/**
 * Every valid Ionicons name as a TypeScript union, derived from the library's
 * own prop types. A typo like "hom-outline" becomes a compile error.
 * Browse names at https://icons.expo.fyi (filter: Ionicons).
 */
export type IconName = ComponentProps<typeof Ionicons>['name'];

interface IconProps {
  name: IconName;
  size?: number;
  color: string;
}

/** Decorative by default: hidden from screen readers, since nearby text carries the meaning. */
export function Icon({ name, size = 20, color }: IconProps) {
  return (
    <Ionicons
      name={name}
      size={size}
      color={color}
      accessible={false}
      importantForAccessibility="no"
    />
  );
}
