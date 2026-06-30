import { Fragment, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { tokens } from '../theme';
import { useConfig } from '../config';
import { store } from '../store';
import LiveDot from '../components/LiveDot';

const CANDIDATE_DEFAULT =
  'Senior Business Analyst with Microsoft Dynamics, ERP transformation, retail background, based in Boston. Available now.';

function formatSize(bytes) {
  if (bytes == null) return '';
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return Math.round(bytes / 1024) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

const cellLabel = {
  fontFamily: tokens.mono,
  fontSize: 11.5,
  letterSpacing: '0.22em',
  color: tokens.ink,
  textTransform: 'uppercase'
};
const barInput = {
  display: 'block',
  width: '100%',
  border: 'none',
  background: 'transparent',
  outline: 'none',
  fontSize: 20,
  fontWeight: 400,
  letterSpacing: '-0.01em',
  color: tokens.ink,
  marginTop: 16,
  padding: 0
};

export default function Landing() {
  const { firmName, operator } = useConfig();
  const navigate = useNavigate();
  const fileRef = useRef(null);

  const [resume, setResume] = useState('');
  const [brief, setBrief] = useState('');
  const [file, setFile] = useState(null);
  const [dragging, setDragging] = useState(false);

  const acceptFile = (f) => {
    if (!f) return;
    setFile({ name: f.name, size: f.size });
  };
  const clearFile = () => {
    setFile(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  const buildCandidate = () => {
    const parts = [];
    if (file) parts.push('Resume file: ' + file.name);
    if (resume.trim()) parts.push(resume.trim());
    if (brief.trim()) parts.push(brief.trim());
    return parts.join('. ');
  };
  const submit = () => {
    const text = buildCandidate();
    store.setCandidateInput(text || CANDIDATE_DEFAULT);
    navigate('/match');
  };
  const onKey = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      submit();
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: tokens.paper,
        color: tokens.ink,
        fontFamily: tokens.ui,
        display: 'flex',
        flexDirection: 'column'
      }}
    >
      {/* top hairline frame */}
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '26px 40px',
          borderBottom: `1px solid ${tokens.hairline}`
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

      {/* centered hero */}
      <main
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          padding: '72px 40px'
        }}
      >
        <div style={{ animation: 'etamrise .7s cubic-bezier(0.16,1,0.3,1) both' }}>
          <h1 style={{ fontSize: 248, lineHeight: 0.84, letterSpacing: '-0.075em', fontWeight: 600, margin: 0, color: tokens.ink }}>
            ETAM
          </h1>
          <div style={{ display: 'inline-flex', alignItems: 'baseline', gap: 10, marginTop: 24, flexWrap: 'nowrap' }}>
            <span style={{ fontFamily: tokens.mono, fontSize: 13, letterSpacing: '0.04em', color: tokens.steel }}>/ˈētam/</span>
            <span style={{ color: tokens.steel }}>—</span>
            <span style={{ fontFamily: tokens.ui, fontStyle: 'italic', fontSize: 16, letterSpacing: '-0.005em', color: tokens.steel }}>
              to align movement with purpose
            </span>
          </div>
          <p style={{ fontSize: 30, lineHeight: 1.3, letterSpacing: '-0.02em', fontWeight: 400, color: tokens.steel, margin: '34px 0 38px' }}>
            Upload talent. Surface demand. Move first.
          </p>
        </div>

        {/* split input bar */}
        <div style={{ animation: 'etamrise .7s cubic-bezier(0.16,1,0.3,1) 0.12s both', width: '80%', maxWidth: 1480 }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1px 1fr',
              alignItems: 'stretch',
              borderTop: `1px solid ${tokens.ink}`,
              borderBottom: `1px solid ${tokens.ink}`,
              background: tokens.paper
            }}
          >
            {/* left: resume (drop / browse / paste) */}
            <div
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                const f = e.dataTransfer?.files?.[0];
                acceptFile(f);
              }}
              onDragOver={(e) => {
                e.preventDefault();
                if (!dragging) setDragging(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                setDragging(false);
              }}
              style={{
                textAlign: 'left',
                padding: '30px 36px',
                display: 'block',
                background: dragging ? tokens.dropActive : 'transparent',
                transition: 'background .15s',
                position: 'relative'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
                <span style={cellLabel}>Upload talent</span>
                <span
                  className="etam-link bordered"
                  onClick={() => fileRef.current?.click()}
                  style={{ fontFamily: tokens.mono, fontSize: 11.5, letterSpacing: '0.16em', color: tokens.ink, textTransform: 'uppercase', borderBottom: `1px solid ${tokens.ink}` }}
                >
                  ↑ Browse
                </span>
              </div>
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.doc,.docx,.txt,.rtf"
                onChange={(e) => acceptFile(e.target.files?.[0])}
                style={{ display: 'none' }}
              />
              {file ? (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 16 }}>
                    <span style={{ fontSize: 25, fontWeight: 500, letterSpacing: '-0.015em', color: tokens.ink, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {file.name}
                    </span>
                    <span
                      className="etam-link"
                      onClick={clearFile}
                      style={{ fontFamily: tokens.mono, fontSize: 11, letterSpacing: '0.08em', color: tokens.steel, flexShrink: 0 }}
                    >
                      ✕
                    </span>
                  </div>
                  <div style={{ fontFamily: tokens.mono, fontSize: 11.5, letterSpacing: '0.12em', color: tokens.steel, textTransform: 'uppercase', marginTop: 7 }}>
                    {'Attached · ' + formatSize(file.size)}
                  </div>
                </>
              ) : (
                <input
                  className="etam-input"
                  value={resume}
                  onChange={(e) => setResume(e.target.value)}
                  onKeyDown={onKey}
                  placeholder="Paste talent here, or drop a file..."
                  style={barInput}
                />
              )}
            </div>
            {/* divider */}
            <div style={{ background: tokens.ink, width: 1 }} />
            {/* right: brief */}
            <label style={{ textAlign: 'left', padding: '30px 36px', cursor: 'text', display: 'block' }}>
              <span style={cellLabel}>Define demand</span>
              <input
                className="etam-input"
                value={brief}
                onChange={(e) => setBrief(e.target.value)}
                onKeyDown={onKey}
                placeholder="BA with Dynamics in Chicago..."
                style={barInput}
              />
            </label>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', marginTop: 18, padding: '0 4px' }}>
            <span
              className="etam-link"
              onClick={submit}
              style={{ fontFamily: tokens.mono, fontSize: 11.5, letterSpacing: '0.18em', color: tokens.ink, textTransform: 'uppercase' }}
            >
              Press ↵ to run
              <span style={{ display: 'inline-block', width: 7 }} />
              <span style={{ borderBottom: `1px solid ${tokens.oxide}`, display: 'inline-block', width: 18, verticalAlign: 'middle' }} />
            </span>
          </div>
        </div>
      </main>

      {/* bottom hairline frame */}
      <footer
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 40,
          padding: '24px 40px',
          borderTop: `1px solid ${tokens.hairline}`
        }}
      >
        {['Live demand', 'Hiring velocity', 'Company movement'].map((label, i) => (
          <Fragment key={label}>
            {i > 0 && <span style={{ width: 4, height: 4, borderRadius: '50%', background: tokens.hairline }} />}
            <span style={{ fontFamily: tokens.mono, fontSize: 11.5, letterSpacing: '0.2em', color: tokens.steel, textTransform: 'uppercase' }}>
              {label}
            </span>
          </Fragment>
        ))}
      </footer>
    </div>
  );
}
