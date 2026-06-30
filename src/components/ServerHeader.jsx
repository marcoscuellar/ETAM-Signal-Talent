import { tokens } from '../theme';
import { useConfig } from '../config';
import LiveDot from './LiveDot';

/* Full-width sticky "server context" header shared across all screens:
   firm name (left) · instance (center) · operator + Live (right). */
export default function ServerHeader({ pad = '22px 40px' }) {
  const { firmName, operator } = useConfig();
  return (
    <header
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: pad,
        borderBottom: `1px solid ${tokens.hairline}`,
        flexShrink: 0
      }}
    >
      <span style={{ fontFamily: tokens.mono, fontSize: 11, letterSpacing: '0.26em', color: tokens.ink, textTransform: 'uppercase' }}>
        {firmName}
      </span>
      <span style={{ fontFamily: tokens.mono, fontSize: 11, letterSpacing: '0.26em', color: tokens.steel, textTransform: 'uppercase' }}>
        Instance: ETAM
      </span>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 11, fontFamily: tokens.mono, fontSize: 11, letterSpacing: '0.2em', color: tokens.steel, textTransform: 'uppercase' }}>
        <span style={{ color: tokens.ink }}>{operator}</span>
        <span style={{ color: tokens.steel }}>•</span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <LiveDot size={6} speed="1.9s" />
          Live
        </span>
      </span>
    </header>
  );
}
