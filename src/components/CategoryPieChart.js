import React, { useMemo } from 'react';
import { View, Text, useWindowDimensions } from 'react-native';
import { Svg, G, Path, Circle } from 'react-native-svg';

const polarToCartesian = (cx, cy, radius, angle) => ({
  x: cx + radius * Math.cos(angle),
  y: cy + radius * Math.sin(angle),
});

const createArcPath = (cx, cy, outerRadius, startAngle, endAngle) => {
  const start = polarToCartesian(cx, cy, outerRadius, startAngle);
  const end = polarToCartesian(cx, cy, outerRadius, endAngle);
  const largeArcFlag = endAngle - startAngle <= Math.PI ? '0' : '1';

  return [
    `M ${cx} ${cy}`,
    `L ${start.x} ${start.y}`,
    `A ${outerRadius} ${outerRadius} 0 ${largeArcFlag} 1 ${end.x} ${end.y}`,
    'Z',
  ].join(' ');
};

export default function CategoryPieChart({
  data,
  size = 200,
  innerRadiusFactor = 0.6,
  backgroundColor = '#FFFFFF',
  showLegend = false,
}) {
  const { width } = useWindowDimensions();
  const availableWidth = Math.max(width - 48, 140);
  const computedSize = Math.min(size, availableWidth);

  const { arcs, hasData, legendEntries } = useMemo(() => {
    if (!Array.isArray(data) || data.length === 0) {
      return { arcs: [], hasData: false, legendEntries: [] };
    }

    const total = data.reduce((sum, item) => sum + (item.amount || 0), 0);

    if (!total) {
      return { arcs: [], hasData: false, legendEntries: [] };
    }

    const center = computedSize / 2;
    const outerRadius = center * 0.95;
    let currentAngle = -Math.PI / 2; // start at top

    const mapped = data.map((item) => {
      const value = item.amount || 0;
      const sliceAngle = (value / total) * Math.PI * 2;
      const startAngle = currentAngle;
      const endAngle = currentAngle + sliceAngle;
      currentAngle = endAngle;

      if (sliceAngle === 0) {
        return null;
      }

      const path = createArcPath(center, center, outerRadius, startAngle, endAngle);

      return {
        key: item.key,
        path,
        color: item.svg?.fill || '#007AFF',
      };
    }).filter(Boolean);

    const legend = data
      .map((item) => {
        const amount = item.amount || 0;
        const percentage = total ? ((amount / total) * 100).toFixed(1) : '0.0';
        return {
          key: item.key,
          amount,
          percentage,
          color: item.svg?.fill || '#007AFF',
          order: amount,
        };
      })
      .filter((entry) => entry.amount > 0)
      .sort((a, b) => b.order - a.order);

    return { arcs: mapped, hasData: mapped.length > 0, legendEntries: legend };
  }, [data, computedSize]);

  if (!hasData) {
    return null;
  }

  const center = computedSize / 2;
  const outerRadius = center * 0.95;
  const innerRadius = outerRadius * innerRadiusFactor;

  return (
    <View style={{ alignItems: 'center', justifyContent: 'center', width: '100%' }}>
      <Svg width={computedSize} height={computedSize}>
        <G>
          {arcs.map((arc) => (
            <Path key={arc.key} d={arc.path} fill={arc.color} />
          ))}
          {innerRadiusFactor > 0 ? (
            <Circle cx={center} cy={center} r={innerRadius} fill={backgroundColor} />
          ) : null}
        </G>
      </Svg>
      {showLegend ? (
        <View style={{ marginTop: 16, width: '100%', gap: 12 }}>
          {legendEntries.map((entry) => (
            <View
              key={entry.key}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}
            >
              <View
                style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: entry.color }}
              />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 15, fontWeight: '500', color: '#1C1C1E' }}>
                  {entry.key}
                </Text>
                <Text style={{ fontSize: 13, color: '#6E6E73' }}>
                  {entry.amount.toLocaleString('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  })}{' '}
                  · {entry.percentage}%
                </Text>
              </View>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}
