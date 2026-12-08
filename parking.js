// Shared parking state for all seven features.
export const FIVE_MINUTES = 5 * 60 * 1000;
const storageKey = 'parkongiu-pd3';
export function read() {
  const state = JSON.parse(localStorage.getItem(storageKey) || 'null') || {
    profile: '', profiles: [], pins: [], history: [], seeded: false
  };
  state.profile = sessionStorage.getItem(storageKey) || state.profile;
  return state;
}
export function save(state) {
  const defaultProfile = JSON.parse(localStorage.getItem(storageKey) || 'null')?.profile;
  localStorage.setItem(storageKey, JSON.stringify({ ...state, profile: defaultProfile || state.profile }));
}
const sampleLayoutVersion = 3;
const sampleSpots = [
  { x: .19, y: .467, status: 'occupied' },
  { x: .34, y: .488, status: 'occupied' },
  { x: .49, y: .493, status: 'open' },
  { x: .65, y: .486, status: 'occupied' },
  { x: .80, y: .466, status: 'occupied' },
  { x: .13, y: .573, status: 'occupied' },
  { x: .34, y: .595, status: 'occupied' },
  { x: .52, y: .616, status: 'occupied' },
  { x: .87, y: .575, status: 'occupied' },
  { x: .24, y: .661, status: 'open' },
  { x: .39, y: .704, status: 'occupied' },
  { x: .61, y: .708, status: 'occupied' },
  { x: .76, y: .689, status: 'open' },
  { x: .47, y: .772, status: 'occupied' },
  { x: .69, y: .787, status: 'occupied' }
];

export function seed(state) {
  if (state.seeded === sampleLayoutVersion) return false;
  reloadSamples(state);
  return true;
}

export function reloadSamples(state, now = Date.now()) {
  // A claimed sample becomes a regular parking pin and keeps its session.
  state.pins = state.pins.filter(pin => !pin.id.startsWith('sample-') || pin.started != null);
  for (const spot of sampleSpots) {
    if (state.pins.some(pin => pin.x === spot.x && pin.y === spot.y)) continue;
    state.pins.push({
      ...spot, id: `sample-${crypto.randomUUID()}`,
      ...(spot.status === 'open' ? { freed: now } : { owner: 'sample' })
    });
  }
  state.seeded = sampleLayoutVersion;
}

export function active(state) {
  return state.profile && state.pins.find(pin => pin.owner === state.profile && pin.status === 'occupied');
}
export function expired(pin, now = Date.now()) {
  return pin?.status === 'open' && now - pin.freed >= FIVE_MINUTES;
}
export function noticeActive(pin, now = Date.now()) {
  return Boolean(pin?.notice && now - pin.notice < FIVE_MINUTES);
}
export function visiblePins(state, openingsOnly, now = Date.now()) {
  return state.pins.filter(pin => pin.status === 'occupied' ? !openingsOnly : pin.status === 'open' && !expired(pin, now));
}
export function inParkingArea(x, y) {
  // Boundaries follow the two curved parking strips on the supplied illustration.
  if (x < .005 || x > .995) return false;
  const edge = Math.abs(x - .5) * 2;
  const curve = edge * edge;
  const upperStart = .474 - .085 * curve;
  const upperEnd = .541 - .076 * curve;
  const lowerStart = .596 - .072 * curve;
  const lowerEnd = .936 - .245 * curve;
  return (y >= upperStart && y <= upperEnd) || (y >= lowerStart && y <= lowerEnd);
}
export function act(state, action, target, now = Date.now()) {
  const current = active(state);
  const pin = state.pins.find(item => item.id === target?.id);
  if (action === 'checkin') {
    if (current) return { message: 'End your current session first' };
    if (target?.id && (!pin || pin.status !== 'open' || expired(pin, now) || pin.freed !== target.freed)) {
      return { message: 'This opening is no longer available' };
    }
    if (!target) return { message: 'Choose where you parked' };
    if (!pin && !inParkingArea(target.x, target.y)) return { message: 'Choose a spot in a parking row' };
    const destination = pin || { id: crypto.randomUUID(), x: target.x, y: target.y };
    Object.assign(destination, { status: 'occupied', owner: state.profile, started: now, notice: null });
    if (!pin) state.pins.push(destination);
    return { ok: true, message: 'Spot pinned' };
  }
  if (action === 'checkout') {
    if (!current || current.id !== target?.id || current.started !== target?.started) {
      return { message: 'You have no active parking session' };
    }
    state.history.unshift({
      id: crypto.randomUUID(), owner: state.profile, started: current.started, ended: now,
      x: current.x, y: current.y
    });
    Object.assign(current, { status: 'open', freed: now, owner: null, notice: null });
    return { ok: true, message: 'Spot freed' };
  }
  if (action === 'report') {
    if (pin?.freed === target?.freed && expired(pin, now)) return { message: 'This opening has expired' };
    if (!pin || pin.status !== 'open' || pin.freed !== target?.freed) {
      return { message: 'This opening has already been updated' };
    }
    pin.status = 'reported';
    return { ok: true, message: 'Report submitted' };
  }
  if (action === 'leaving') {
    if (!current) return { message: 'Pin your spot first' };
    if (!noticeActive(current, now)) current.notice = now;
    return { ok: true, message: 'Leaving soon notice posted' };
  }
  if (action === 'cancel-notice') {
    if (!current || !noticeActive(current, now)) return { message: 'This notice has already expired' };
    current.notice = null;
    return { ok: true, message: 'Notice canceled' };
  }
  throw new Error('Unknown parking action');
}
