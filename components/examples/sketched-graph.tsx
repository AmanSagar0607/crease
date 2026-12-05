'use client';
import { SketchedGraph } from '@/components/ui/sketched-graph';

const generation = [0,0,0,0,0,.1,.5,1.3,2.3,3.3,4,4.5,4.8,4.6,4.2,3.3,2.3,1.3,.6,.1,0,0,0,0];
const use = [.4,.4,.4,.4,.5,.7,1.4,2.2,1.6,1.2,1.1,1.3,1.6,1.4,1.2,1.3,1.7,2.4,3.1,3.4,2.7,1.8,1,.6];
const generated = generation.reduce((sum, value) => sum + value, 0);
const consumed = use.reduce((sum, value) => sum + value, 0);
const exported = generation.reduce((sum, value, index) => sum + Math.max(0, value - use[index]), 0);

export function SketchedGraphExample() {
  return <SketchedGraph title="Kilowatts, hour by hour" description="Illustrative solar generation and home use over one day."
    data={generation.map((primary, hour) => ({ label: `${hour % 12 || 12} ${hour < 12 ? 'am' : 'pm'}`, primary, secondary: use[hour] }))}
    primaryLabel="Generation" secondaryLabel="Use" surplusLabel="Sent to the grid" unit="kW"
    totals={[{ label: 'Generated', value: `${generated.toFixed(1)} kWh` }, { label: 'Used', value: `${consumed.toFixed(1)} kWh` }, { label: 'Sent to the grid', value: `${exported.toFixed(1)} kWh` }]} />;
}
