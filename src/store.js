/* Cross-page handoff. In the prototype these were raw localStorage reads/writes;
   the keys are preserved so behavior matches the spec exactly. */
const KEYS = {
  candidateInput: 'etam_candidate_input',
  selected: 'etam_selected',
  signals: 'etam_signals',
  user: 'etam_user'
};

function read(key, fallback = null) {
  try {
    const raw = localStorage.getItem(key);
    return raw == null ? fallback : raw;
  } catch (e) {
    return fallback;
  }
}
function readJSON(key, fallback = null) {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback;
  } catch (e) {
    return fallback;
  }
}
function write(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch (e) {
    /* storage unavailable — non-fatal */
  }
}
function writeJSON(key, value) {
  write(key, JSON.stringify(value));
}

export const store = {
  // Candidate text (written by Landing).
  getCandidateInput: (fallback) => read(KEYS.candidateInput, fallback),
  setCandidateInput: (text) => write(KEYS.candidateInput, text),

  // The chosen result + extracted signals + user (written by Match on select).
  getSelected: () => readJSON(KEYS.selected),
  getSignals: () => readJSON(KEYS.signals),
  getUser: () => readJSON(KEYS.user),
  persistSelection: (selected, signals, user) => {
    writeJSON(KEYS.selected, selected);
    writeJSON(KEYS.signals, signals);
    writeJSON(KEYS.user, user);
  }
};
