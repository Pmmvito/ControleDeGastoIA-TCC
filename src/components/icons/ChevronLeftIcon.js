import React from 'react';
import { Svg, Path } from 'react-native-svg';
export default function ChevronLeftIcon({ color = '#007AFF', size = 24 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M15 18l-6-6 6-6"/>
    </Svg>
  );
}
