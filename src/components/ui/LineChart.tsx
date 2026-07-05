import { useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

export interface LineChartPoint {
  date: Date;
  value: number;
}

export interface LineChartProps {
  data: LineChartPoint[];
  height?: number;
  color?: string;
}

export function LineChart({ data, height = 160, color = '#4F46E5' }: LineChartProps) {
  const [width, setWidth] = useState(0);

  if (data.length < 2) {
    return (
      <View style={{ height }} className="items-center justify-center">
        <Text className="text-ink-muted dark:text-ink-muted-dark">Log a few more entries to see a trend</Text>
      </View>
    );
  }

  const values = data.map((point) => point.value);
  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);
  const valueRange = maxValue - minValue || 1;
  const padding = 12;

  const points = data.map((point, index) => {
    const x = padding + (index / (data.length - 1)) * (width - padding * 2);
    const y = padding + (1 - (point.value - minValue) / valueRange) * (height - padding * 2);
    return { x, y };
  });

  const pathD = points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ');

  return (
    <View>
      <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)} style={{ height }}>
        {width > 0 ? (
          <Svg width={width} height={height}>
            <Path
              d={pathD}
              stroke={color}
              strokeWidth={2.5}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Circle cx={points[points.length - 1]!.x} cy={points[points.length - 1]!.y} r={4} fill={color} />
          </Svg>
        ) : null}
      </View>
      <View className="mt-2 flex-row justify-between">
        <Text className="text-ink-muted text-xs dark:text-ink-muted-dark">{minValue.toFixed(1)}</Text>
        <Text className="text-ink-muted text-xs dark:text-ink-muted-dark">{maxValue.toFixed(1)}</Text>
      </View>
    </View>
  );
}
