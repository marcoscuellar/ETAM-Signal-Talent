import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { tokens } from '../theme';
import { useUser } from '../config';
import { store } from '../store';
import { runPipeline } from '../etam-engine';
import ServerHeader from '../components/ServerHeader';
import LiveDot from '../components/LiveDot';

const CANDIDATE_DEFAULT =
  'Senior Business Analyst with Microsoft Dynamics, ERP transformation, retail background, based in Boston. Available now.';

const relAge = (d) => (d == null ? '' : d <= 1 ? '1d ago' : d + 'd ago');

export default function MatchSignal() {
  const user = useUser();
  const navigate = useNavigate();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);

  const candidateInput = () => store.getCandidateInput(CANDIDATE_DEFAULT);

  // Persist the chosen result (+ signals + user) for Company Detail.
  const persist = useCallback(
    (res, idx) => {
      const sel = res && res.results[idx];
      if (!sel) return;
      store.persistSelection(sel, res.signals, user);
    },
    [user]
  );

  const runScan = useCallback(() => {
    setLoading(true);
    // SEARCH BROAD → VERIFY HARD → RANK SMART, all inside runPipeline().
    runPipeline(candidateInput(), user).then((res) => {
      setResult(res);
      setLoading(false);
      persist(res, 0);
    });
  }, [user, persist]);

  useEffect(() => {
    runScan();
  }, [runScan]);

  const openCompany = (idx) => {
    if (result) persist(result, idx);
    navigate('/company');
  };

  const signals = result ? result.signals : null;
  const extracted = signals
    ? [
        { label: 'Role', value: signals.role, colorDark: tokens.onDark, live: false },
        { label: 'Location', value: signals.location, colorDark: tokens.onDark, live: false },
        { label: 'Key System', value: signals.systems[0] || '—', colorDark: tokens.onDark, live: false },
        {
          label: 'Status',
          value: signals.availability,
          colorDark: signals.availability === 'Available now' ? tokens.oxide : tokens.onDark,
          live: signals.availability === 'Available now'
        }
      ]
    : [
        { label: 'Role', value: 'Scanning…', colorDark: tokens.onDarkMuted, live: false },
        { label: 'Location', value: '—', colorDark: tokens.onDarkMuted, live: false },
        { label: 'Key System', value: '—', colorDark: tokens.onDarkMuted, live: false },
        { label: 'Status', value: '—', colorDark: tokens.onDarkMuted, live: false }
      ];

  const results = result ? result.results : [];
  const companies = results.map((r, i) => {
    const isTop = i === 0;
    return {
      key: r.company_name + '|' + r.role_title,
      rank: String(i + 1).padStart(2, '0'),
      name: r.company_name,
      role: r.role_title,
      location: r.location,
      reason: r.source + (r.age_days != null ? ' · ' + relAge(r.age_days) : ''),
      tick: isTop ? tokens.oxide : 'transparent',
      rowBg: isTop ? tokens.topResult : 'transparent',
      tag: isTop ? 'Top match' : '',
      onSelect: () => openCompany(i)
    };
  });
  const matchCount = results.length;

  return (
    <div style={{ minHeight: '100vh', background: tokens.paper, color: tokens.ink, fontFamily: tokens.ui, display: 'flex', flexDirection: 'column' }}>
      <ServerHeader />

      {/* title row */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: 24,
          padding: '34px 40px 26px',
          borderBottom: `1px solid ${tokens.hairline}`,
          flexShrink: 0
        }}
      >
        <div>
          <div style={{ fontFamily: tokens.mono, fontSize: 11.5, letterSpacing: '0.3em', color: tokens.steel, textTransform: 'uppercase' }}>
            Live Placement Index
          </div>
          <h1 style={{ fontSize: 108, lineHeight: 0.86, letterSpacing: '-0.05em', fontWeight: 700, margin: '16px 0 0', color: tokens.ink }}>
            Match Signal
          </h1>
        </div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, fontFamily: tokens.mono, fontSize: 11.5, letterSpacing: '0.2em', color: tokens.oxide, textTransform: 'uppercase', paddingBottom: 8 }}>
          Live scan active
          <LiveDot size={8} speed="1.3s" />
        </div>
      </div>

      {/* main split */}
      <main style={{ flex: 1, display: 'grid', gridTemplateColumns: '40% 60%' }}>
        {/* LEFT — extracted summary */}
        <section style={{ background: tokens.darkGround, padding: '44px 40px' }}>
          <div style={{ fontFamily: tokens.mono, fontSize: 11, letterSpacing: '0.24em', color: tokens.onDarkMuted, textTransform: 'uppercase', fontWeight: 500, borderBottom: `1px solid ${tokens.onDarkDivider}`, paddingBottom: 13 }}>
            Extracted Profile
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {extracted.map((e) => (
              <div key={e.label} style={{ padding: '26px 0', borderBottom: `1px solid ${tokens.onDarkDivider}` }}>
                <div style={{ fontFamily: tokens.mono, fontSize: 11, letterSpacing: '0.2em', color: tokens.onDarkMuted, textTransform: 'uppercase', fontWeight: 500 }}>
                  {e.label}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 11, marginTop: 11 }}>
                  {e.live && <LiveDot size={8} speed="1.3s" />}
                  <span style={{ fontSize: 30, fontWeight: 700, letterSpacing: '-0.02em', color: e.colorDark }}>{e.value}</span>
                </div>
              </div>
            ))}
          </div>
          <div style={{ fontFamily: tokens.mono, fontSize: 11, letterSpacing: '0.14em', color: tokens.onDarkMuted, textTransform: 'uppercase', fontWeight: 500, marginTop: 34, lineHeight: 1.7 }}>
            Signals read from resume
            <br />
            Edit upstream to re-scan
          </div>
        </section>

        {/* RIGHT — live matches */}
        <section style={{ padding: '44px 40px', display: 'flex', flexDirection: 'column' }}>
          {/* live signal strip */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap', marginBottom: 24, fontFamily: tokens.mono, fontSize: 12, letterSpacing: '0.14em', textTransform: 'uppercase' }}>
            <span style={{ color: tokens.steel }}>
              <span style={{ color: tokens.ink, fontWeight: 500 }}>127</span> Live matches
            </span>
            <span style={{ color: tokens.hairline }}>•</span>
            <span style={{ color: tokens.oxide }}>
              <span style={{ fontWeight: 500 }}>{matchCount}</span> High priority
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', borderBottom: `1px solid ${tokens.ink}`, paddingBottom: 13 }}>
            <div style={{ fontFamily: tokens.mono, fontSize: 11, letterSpacing: '0.24em', color: tokens.steel, textTransform: 'uppercase' }}>Live Matching Companies</div>
            <div style={{ fontFamily: tokens.mono, fontSize: 11, letterSpacing: '0.14em', color: tokens.steel, textTransform: 'uppercase' }}>{matchCount} active openings</div>
          </div>

          <div style={{ marginTop: 22, display: 'flex', flexDirection: 'column', borderTop: `1px solid ${tokens.ink}`, flex: 1 }}>
            {loading && companies.length === 0 && (
              <div style={{ padding: '26px 16px', fontFamily: tokens.mono, fontSize: 11, letterSpacing: '0.14em', color: tokens.steel, textTransform: 'uppercase' }}>
                Scanning live sources…
              </div>
            )}
            {companies.map((c) => (
              <div
                key={c.key}
                className="etam-row"
                onClick={c.onSelect}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '34px 1fr auto',
                  gap: 26,
                  alignItems: 'center',
                  padding: '26px 16px',
                  borderBottom: `1px solid ${tokens.hairline}`,
                  borderLeft: `3px solid ${c.tick}`,
                  background: c.rowBg,
                  cursor: 'pointer'
                }}
              >
                <span style={{ fontFamily: tokens.mono, fontSize: 12, letterSpacing: '0.04em', color: tokens.steel, alignSelf: 'start', paddingTop: 8 }}>{c.rank}</span>
                <div>
                  <div style={{ fontSize: 34, fontWeight: 700, letterSpacing: '-0.03em', color: tokens.ink, lineHeight: 1 }}>{c.name}</div>
                  <div style={{ fontSize: 18, fontWeight: 400, letterSpacing: '-0.012em', color: tokens.ink, marginTop: 8 }}>{c.role}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 11, flexWrap: 'wrap' }}>
                    <span style={{ fontFamily: tokens.mono, fontSize: 11, letterSpacing: '0.1em', color: tokens.steel, textTransform: 'uppercase' }}>{c.location}</span>
                    <span style={{ color: tokens.hairline }}>·</span>
                    <span style={{ fontFamily: tokens.mono, fontSize: 11, letterSpacing: '0.06em', color: tokens.steel, textTransform: 'uppercase' }}>{c.reason}</span>
                  </div>
                </div>
                <span style={{ fontFamily: tokens.mono, fontSize: 10, letterSpacing: '0.2em', color: tokens.oxide, textTransform: 'uppercase', alignSelf: 'start', paddingTop: 8 }}>{c.tag}</span>
              </div>
            ))}
          </div>

          {/* action bar */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 32, marginTop: 26, paddingTop: 22, borderTop: `1px solid ${tokens.ink}` }}>
            <span className="etam-link" onClick={() => openCompany(0)} style={{ fontFamily: tokens.mono, fontSize: 11.5, letterSpacing: '0.16em', color: tokens.ink, textTransform: 'uppercase' }}>
              View Company →
            </span>
            <span className="etam-link" style={{ fontFamily: tokens.mono, fontSize: 11.5, letterSpacing: '0.16em', color: tokens.ink, textTransform: 'uppercase' }}>
              Save Match →
            </span>
            <span className="etam-link" onClick={runScan} style={{ fontFamily: tokens.mono, fontSize: 11.5, letterSpacing: '0.16em', color: tokens.ink, textTransform: 'uppercase' }}>
              Run Again →
            </span>
          </div>
        </section>
      </main>
    </div>
  );
}
