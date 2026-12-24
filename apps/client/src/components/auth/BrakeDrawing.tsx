import React, { useMemo } from 'react';
import Svg, { Circle, G, Line, Path, Text as SvgText } from 'react-native-svg';

import { fontFamily } from '@/src/theme/tokens';

const R = 300;
const ACCENT = '#FF6B2C';
// Caliper position, clockwise from three o’clock.
const FROM = 160;
const TO = 226;
const MID = (FROM + TO) / 2;
const rad = (deg: number) => (deg * Math.PI) / 180;
const at = (r: number, deg: number) => [Math.cos(rad(deg)) * r, Math.sin(rad(deg)) * r] as const;
const deg = (r: number, length: number) => (length / r) * (180 / Math.PI);
const pt = (r: number, a: number) => at(r, a).map((n) => n.toFixed(2)).join(' ');

/** Ring segment between two radii and two angles, with rounded corners. */
function segment(outer: number, inner: number, from: number, to: number, corner: number) {
  const o = deg(outer, corner);
  const i = deg(inner, corner);
  return [
    `M${pt(outer, from + o)}`,
    `A${outer} ${outer} 0 0 1 ${pt(outer, to - o)}`,
    `Q${pt(outer, to)} ${pt(outer - corner, to)}`,
    `L${pt(inner + corner, to)}`,
    `Q${pt(inner, to)} ${pt(inner, to - i)}`,
    `A${inner} ${inner} 0 0 0 ${pt(inner, from + i)}`,
    `Q${pt(inner, from)} ${pt(inner + corner, from)}`,
    `L${pt(outer - corner, from)}`,
    `Q${pt(outer, from)} ${pt(outer, from + o)}Z`,
  ].join('');
}

/**
 * A drilled brake disc and caliper, drafted the way a workshop manual would: front elevation,
 * centre lines, two dimensions. The caliper is the one painted part. Decorative only.
 */
export function BrakeDrawing({ size }: { size: number }) {
  const holes = useMemo(() => {
    const out: { x: number; y: number }[] = [];
    // Curved rows of drillings, as on a real vented disc.
    for (let row = 0; row < 18; row++) {
      for (let i = 0; i < 4; i++) {
        const [x, y] = at(206 + i * 25, row * 20 + i * 6.2);
        out.push({ x, y });
      }
    }
    return out;
  }, []);
  const line = '#FFFFFF';

  return (
    <Svg width={size} height={size} viewBox="-370 -370 740 740" aria-hidden accessible={false}>
      <G fill="none" stroke={line} strokeOpacity={0.34} strokeWidth={1.25}>
        <Circle r={R} />
        <Circle r={R - 7} strokeOpacity={0.18} />
        <Circle r={188} />
        <Circle r={180} strokeOpacity={0.18} />
        <Circle r={112} />
        <Circle r={48} />
        <Circle r={42} strokeOpacity={0.18} />
        {holes.map((h, i) => (
          <Circle key={i} cx={h.x} cy={h.y} r={5.4} strokeOpacity={0.28} />
        ))}
        {[0, 1, 2, 3, 4].map((i) => {
          const [x, y] = at(80, i * 72 - 90);
          return <Circle key={i} cx={x} cy={y} r={10.5} />;
        })}
      </G>

      {/* Centre lines and pitch circle */}
      <G stroke={line} strokeOpacity={0.22} strokeWidth={1} strokeDasharray="22 6 4 6" fill="none">
        <Line x1={-362} y1={0} x2={362} y2={0} />
        <Line x1={0} y1={-362} x2={0} y2={362} />
        <Circle r={80} />
      </G>

      <Path d={segment(330, 194, FROM, TO, 26)} fill="#17191C" />
      <Path d={segment(330, 194, FROM, TO, 26)} fill={ACCENT} fillOpacity={0.12} stroke={ACCENT} strokeWidth={2.25} />
      <Path d={segment(319, 205, FROM + 2.4, TO - 2.4, 18)} fill="none" stroke={ACCENT} strokeOpacity={0.45} strokeWidth={1.25} />
      <G fill="none" stroke={ACCENT} strokeWidth={1.75}>
        {[-17, 0, 17].map((offset) => {
          const [x, y] = at(252, MID + offset);
          const r = offset ? 28 : 33;
          return (
            <G key={offset}>
              <Circle cx={x} cy={y} r={r} />
              <Circle cx={x} cy={y} r={r - 7} strokeOpacity={0.45} />
            </G>
          );
        })}
        {[FROM + 6.5, TO - 6.5].map((a) => {
          const [x, y] = at(302, a);
          return <Circle key={a} cx={x} cy={y} r={6.5} />;
        })}
      </G>

      {/* Dimensions */}
      <G stroke={line} strokeOpacity={0.5} strokeWidth={1.25} fill="none">
        <Path d={`M${pt(300, 254)}L${pt(334, 254)}H-32`} />
        <Path d={`M${pt(80, 18)}m10 5L132 66H186`} />
      </G>
      <G fill={line} fillOpacity={0.7} fontFamily={fontFamily.plate} fontSize={16}>
        <SvgText x={-82} y={at(334, 254)[1] - 7}>
          Ø 330
        </SvgText>
        <SvgText x={134} y={59}>
          5 × 112
        </SvgText>
      </G>
    </Svg>
  );
}
