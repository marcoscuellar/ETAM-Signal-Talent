import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { tokens } from '../theme';
import { useUser } from '../config';
import { store } from '../store';
import { generateOutreach, transformOutreach } from '../etam-engine';
import ServerHeader from '../components/ServerHeader';
import LiveDot from '../components/LiveDot';

const VELOCITY = [10, 13, 11, 16, 19, 22, 30];
const MOVEMENT = [
  { date: 'Jun 2026', text: 'Announced multi-year Dynamics 365 platform investment', live: true, src: '#', srcLabel: 'Press release' },
  { date: 'May 2026', text: 'BA posting velocity up 140% QoQ', live: false, src: '#', srcLabel: 'ETAM index' },
  { date: 'Apr 2026', text: 'Hired new VP of Business Transformation', live: false, src: '#', srcLabel: 'LinkedIn' }
];

// Fallback shown if Company Detail is opened directly (no handoff in storage).
const FALLBACK = {
  name: 'Wayfair',
  role: 'Senior Business Analyst',
  location: 'Boston, MA',
  posted: 'Posted 2 days ago',
  source: 'LinkedIn',
  openRoles: 'Multiple open',
  jobUrl: '#',
  signal:
    'Wayfair is actively hiring against an ERP transformation initiative and currently has multiple analyst openings. The candidate’s Dynamics experience and retail background align closely with the active scope.'
};

const relAge = (d) => (d == null ? '' : d <= 1 ? '1 day ago' : d + ' days ago');

export default function CompanyDetail() {
  const fallbackUser = useUser();
  const [selected, setSelected] = useState(null);
  const [signals, setSignals] = useState(null);
  const [userObj, setUserObj] = useState(null);
  const [variant, setVariant] = useState(null);
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef(null);

  useEffect(() => {
    setSelected(store.getSelected());
    setSignals(store.getSignals());
    setUserObj(store.getUser());
    return () => {
      if (copyTimer.current) clearTimeout(copyTimer.current);
    };
  }, []);

  const user = () => userObj || fallbackUser;

  const jobObj = () => {
    if (!selected) return null;
    return {
      company_name: selected.company_name,
      role_title: selected.role_title,
      location: selected.location,
      job_description: selected.placement_signal || ''
    };
  };

  const fallbackLetter = () => {
    const u = user();
    return [
      'Hi [Name],', '',
      'Looks like your team is actively hiring and scaling around active systems work.', '',
      'My name is ' + u.name + ', and I’m with ' + u.company + '. We recently had a candidate become available who aligns closely with the scope of your current opening.', '',
      'A few quick highlights:',
      '— Deep Microsoft Dynamics experience',
      '— Led ERP transformation initiatives across retail',
      '— Strong cross-functional stakeholder management', '',
      'Happy to send the full resume if relevant. Open to a quick conversation this week?', '',
      'Best,', u.name
    ].join('\n');
  };

  const baseOutreach = () => {
    const job = jobObj();
    if (job && signals) return generateOutreach(job, signals, user());
    return fallbackLetter();
  };
  const outreachText = () => {
    let text = baseOutreach();
    if (variant) text = transformOutreach(text, variant, { job: jobObj(), signals, user: user() });
    return text;
  };
  const setVariantToggle = (v) => setVariant((cur) => (cur === v ? null : v));

  const copyEmail = () => {
    const done = () => {
      setCopied(true);
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 1800);
    };
    try {
      const text = outreachText();
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done, done);
      else done();
    } catch (e) {
      done();
    }
  };

  const sel = selected;
  const fb = FALLBACK;
  const company = sel
    ? { name: sel.company_name, jobUrl: sel.job_url || '#', signal: sel.placement_signal || fb.signal }
    : { name: fb.name, jobUrl: fb.jobUrl, signal: fb.signal };

  const snapshot = sel
    ? [
        { label: 'Job Title', value: sel.role_title },
        { label: 'Location', value: sel.location },
        { label: 'Posted', value: sel.age_days != null ? 'Posted ' + relAge(sel.age_days) : sel.posted_date || '—' },
        { label: 'Source', value: sel.source },
        { label: 'Open Roles', value: fb.openRoles }
      ]
    : [
        { label: 'Job Title', value: fb.role },
        { label: 'Location', value: fb.location },
        { label: 'Posted', value: fb.posted },
        { label: 'Source', value: fb.source },
        { label: 'Open Roles', value: fb.openRoles }
      ];

  const max = Math.max(...VELOCITY);
  const velocity = VELOCITY.map((v, i) => ({
    h: Math.round((v / max) * 26),
    color: i === VELOCITY.length - 1 ? tokens.oxide : tokens.hairline
  }));

  const mkAction = (key, label) => ({
    key,
    label,
    onClick: () => setVariantToggle(key),
    color: variant === key ? tokens.oxide : tokens.ink,
    border: variant === key ? tokens.oxide : 'transparent'
  });
  const refineActions = [mkAction('refine', 'Refine →'), mkAction('shorter', 'Shorter →'), mkAction('longer', 'Longer →')];

  const copyColor = copied ? tokens.oxide : tokens.ink;
  const copyLabel = copied ? 'Copied ✓' : 'Copy to Email →';

  return (
    <div style={{ minHeight: '100vh', background: tokens.paper, color: tokens.ink, fontFamily: tokens.ui, display: 'flex', flexDirection: 'column' }}>
      <ServerHeader />

      {/* breadcrumb */}
      <div style={{ padding: '20px 44px 0', flexShrink: 0 }}>
        <Link to="/match" className="etam-link" style={{ display: 'inline-block', fontFamily: tokens.mono, fontSize: 11.5, letterSpacing: '0.18em', color: tokens.steel, textTransform: 'uppercase', textDecoration: 'none' }}>
          ← Match Signal
        </Link>
      </div>

      {/* hero title row */}
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 24, padding: '12px 44px 26px', borderBottom: `1px solid ${tokens.hairline}`, flexShrink: 0 }}>
        <h1 style={{ fontSize: 108, lineHeight: 0.86, letterSpacing: '-0.05em', fontWeight: 700, margin: 0, color: tokens.ink }}>{company.name}</h1>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10, fontFamily: tokens.mono, fontSize: 11.5, letterSpacing: '0.2em', color: tokens.oxide, textTransform: 'uppercase', paddingBottom: 8, flexShrink: 0 }}>
          Live scan active
          <LiveDot size={8} speed="1.3s" />
        </span>
      </div>

      {/* main split */}
      <main style={{ flex: 1, display: 'grid', gridTemplateColumns: '40% 60%' }}>
        {/* LEFT — company snapshot */}
        <section style={{ borderRight: `1px solid ${tokens.hairline}`, padding: '44px 44px 56px' }}>
          <div style={{ fontFamily: tokens.mono, fontSize: 11, letterSpacing: '0.24em', color: tokens.steel, textTransform: 'uppercase', borderBottom: `1px solid ${tokens.ink}`, paddingBottom: 13 }}>
            Company Snapshot
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', marginTop: 22 }}>
            {snapshot.map((s) => (
              <div key={s.label} style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 16, padding: '13px 0', borderBottom: `1px solid ${tokens.hairline}` }}>
                <span style={{ fontFamily: tokens.mono, fontSize: 10.5, letterSpacing: '0.18em', color: tokens.steel, textTransform: 'uppercase' }}>{s.label}</span>
                <span style={{ fontSize: 17, fontWeight: 500, letterSpacing: '-0.01em', color: tokens.ink, textAlign: 'right' }}>{s.value}</span>
              </div>
            ))}
          </div>

          <a href={company.jobUrl} target="_blank" rel="noreferrer" className="etam-link bordered" style={{ display: 'inline-block', fontFamily: tokens.mono, fontSize: 12, letterSpacing: '0.16em', color: tokens.ink, textTransform: 'uppercase', textDecoration: 'none', marginTop: 24, borderBottom: `1px solid ${tokens.ink}`, paddingBottom: 5 }}>
            View Job →
          </a>

          {/* placement signal */}
          <div style={{ marginTop: 46 }}>
            <div style={{ fontFamily: tokens.mono, fontSize: 11, letterSpacing: '0.24em', color: tokens.oxide, textTransform: 'uppercase' }}>Placement Signal</div>
            <p style={{ fontSize: 19, lineHeight: 1.55, fontWeight: 400, letterSpacing: '-0.01em', color: tokens.ink, margin: '16px 0 0' }}>{company.signal}</p>
          </div>

          {/* signal strip */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 26 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontFamily: tokens.mono, fontSize: 10.5, letterSpacing: '0.14em', color: tokens.oxide, textTransform: 'uppercase', border: `1px solid ${tokens.oxideBorder}`, padding: '7px 12px' }}>
              <LiveDot size={6} speed="1.3s" />
              Hiring active
            </span>
            <span style={{ fontFamily: tokens.mono, fontSize: 10.5, letterSpacing: '0.14em', color: tokens.steel, textTransform: 'uppercase', border: `1px solid ${tokens.hairline}`, padding: '7px 12px' }}>
              ERP transformation
            </span>
            <span style={{ fontFamily: tokens.mono, fontSize: 10.5, letterSpacing: '0.14em', color: tokens.steel, textTransform: 'uppercase', border: `1px solid ${tokens.hairline}`, padding: '7px 12px' }}>
              3 open roles
            </span>
          </div>

          {/* live signals (compact intel) */}
          <div style={{ marginTop: 46 }}>
            <div style={{ fontFamily: tokens.mono, fontSize: 11, letterSpacing: '0.24em', color: tokens.steel, textTransform: 'uppercase', borderBottom: `1px solid ${tokens.ink}`, paddingBottom: 13 }}>
              Live Signals
            </div>

            {/* hiring velocity */}
            <div style={{ padding: '22px 0', borderBottom: `1px solid ${tokens.hairline}` }}>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
                <span style={{ fontFamily: tokens.mono, fontSize: 10, letterSpacing: '0.18em', color: tokens.steel, textTransform: 'uppercase' }}>Hiring Velocity</span>
                <span style={{ fontFamily: tokens.mono, fontSize: 10, letterSpacing: '0.14em', color: tokens.oxide, textTransform: 'uppercase' }}>↑ Accelerating</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 14, marginTop: 12 }}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 7, flexShrink: 0 }}>
                  <span style={{ fontSize: 32, fontWeight: 700, letterSpacing: '-0.03em', color: tokens.ink, lineHeight: 1 }}>8</span>
                  <span style={{ fontSize: 13, color: tokens.steel }}>roles · 30d</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 26, flex: 1 }}>
                  {velocity.map((b, i) => (
                    <span key={i} style={{ flex: 1, height: b.h, background: b.color, display: 'inline-block' }} />
                  ))}
                </div>
              </div>
            </div>

            {/* duplicate + growth quick stats */}
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 16, padding: '18px 0', borderBottom: `1px solid ${tokens.hairline}` }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9, fontSize: 15, color: tokens.ink }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: tokens.oxide, display: 'inline-block', flexShrink: 0 }} />
                BA role reposted 3× · 60d
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 16, padding: '16px 0', borderBottom: `1px solid ${tokens.hairline}` }}>
              <span style={{ fontSize: 15, color: tokens.ink }}>Headcount</span>
              <span style={{ fontSize: 15, fontWeight: 600, color: tokens.ink }}>↑ 18% YoY</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 16, padding: '16px 0', borderBottom: `1px solid ${tokens.hairline}` }}>
              <span style={{ fontSize: 15, color: tokens.ink }}>Tech & systems team</span>
              <span style={{ fontSize: 15, fontWeight: 600, color: tokens.ink }}>↑ 34% YoY</span>
            </div>

            {/* recent movement */}
            <div style={{ fontFamily: tokens.mono, fontSize: 10, letterSpacing: '0.18em', color: tokens.steel, textTransform: 'uppercase', marginTop: 24 }}>Recent Movement</div>
            <div style={{ display: 'flex', flexDirection: 'column', marginTop: 4 }}>
              {MOVEMENT.map((n, i) => (
                <a key={i} href={n.src} target="_blank" rel="noreferrer" className="etam-row" style={{ display: 'block', padding: '13px 0', borderBottom: `1px solid ${tokens.hairline}`, textDecoration: 'none' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 9 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {n.live && <LiveDot size={6} speed="1.3s" />}
                      <span style={{ fontFamily: tokens.mono, fontSize: 9.5, letterSpacing: '0.14em', color: tokens.steel, textTransform: 'uppercase' }}>{n.date}</span>
                    </div>
                    <span style={{ fontFamily: tokens.mono, fontSize: 9, letterSpacing: '0.1em', color: '#9A9A92', textTransform: 'uppercase' }}>↗ {n.srcLabel}</span>
                  </div>
                  <div style={{ fontSize: 14.5, lineHeight: 1.4, color: tokens.ink, marginTop: 6 }}>{n.text}</div>
                </a>
              ))}
            </div>
          </div>
        </section>

        {/* RIGHT — outreach draft */}
        <section style={{ padding: '44px 44px 56px', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', borderBottom: `1px solid ${tokens.ink}`, paddingBottom: 13 }}>
            <div style={{ fontFamily: tokens.mono, fontSize: 11, letterSpacing: '0.24em', color: tokens.steel, textTransform: 'uppercase' }}>Outreach Draft</div>
            <div style={{ fontFamily: tokens.mono, fontSize: 10.5, letterSpacing: '0.14em', color: tokens.steel, textTransform: 'uppercase' }}>Ready to send</div>
          </div>

          {/* draft sheet */}
          <div style={{ border: `1px solid ${tokens.hairline}`, background: tokens.draft, padding: '40px 44px', marginTop: 24, flex: 1 }}>
            <div style={{ fontSize: 18, lineHeight: 1.7, color: tokens.ink, maxWidth: '64ch', whiteSpace: 'pre-wrap', fontFamily: tokens.ui }}>{outreachText()}</div>
          </div>

          {/* bottom actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 30, marginTop: 24, paddingTop: 22, borderTop: `1px solid ${tokens.ink}` }}>
            <span className="etam-link bordered" onClick={copyEmail} style={{ fontFamily: tokens.mono, fontSize: 12, letterSpacing: '0.16em', color: copyColor, textTransform: 'uppercase', cursor: 'pointer', borderBottom: `1px solid ${copyColor}`, paddingBottom: 5 }}>
              {copyLabel}
            </span>
            {refineActions.map((a) => (
              <span key={a.key} className="etam-link" onClick={a.onClick} style={{ fontFamily: tokens.mono, fontSize: 12, letterSpacing: '0.16em', color: a.color, textTransform: 'uppercase', cursor: 'pointer', borderBottom: `1px solid ${a.border}`, paddingBottom: 5 }}>
                {a.label}
              </span>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
