import { tokens } from '../theme';

/* The pulsing oxide live dot. Used ONLY for live/active indicators. */
export default function LiveDot({ size = 8, speed = '1.3s', color = tokens.oxide, style }) {
  return (
    <span
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        background: color,
        display: 'inline-block',
        flexShrink: 0,
        animation: `etamcaret ${speed} ease-in-out infinite`,
        ...style
      }}
    />
  );
}
