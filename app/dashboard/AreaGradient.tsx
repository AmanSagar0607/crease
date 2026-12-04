export const areaGradientStops = [
  { offset: 0.05, opacity: 0.8 },
  { offset: 0.95, opacity: 0.1 },
] as const;

export function AreaGradient({ id, color }: { id: string; color: string }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      {areaGradientStops.map(({ offset, opacity }) => (
        <stop key={offset} offset={offset} stopColor={color} stopOpacity={opacity} />
      ))}
    </linearGradient>
  );
}
