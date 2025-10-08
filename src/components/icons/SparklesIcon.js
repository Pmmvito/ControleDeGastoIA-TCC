import React from 'react';
import { Svg, Path } from 'react-native-svg';
export default function SparklesIcon({ color = 'white', size = 20 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M12 3L9.5 8.5L4 11L9.5 13.5L12 19L14.5 13.5L20 11L14.5 8.5L12 3z"/>
      <Path d="M5 21L7 17L5 13"/>
      <Path d="M19 21L17 17L19 13"/>
    </Svg>
  );
}
