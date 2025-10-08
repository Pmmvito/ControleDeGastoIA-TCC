import React from 'react';
import { Svg, Line as SvgLine } from 'react-native-svg';
export default function PlusIcon({ color = '#007AFF', size = 20 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <SvgLine x1="12" y1="5" x2="12" y2="19"/>
      <SvgLine x1="5" y1="12" x2="19" y2="12"/>
    </Svg>
  );
}
