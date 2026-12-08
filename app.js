import { act, active, expired, inParkingArea, noticeActive, read, reloadSamples, save, seed, visiblePins } from './parking.js';

const pages = {
  home: ['Parking made simple', 'See where a spot just opened before class.', 'Seif Samir · 19002410'],
  more: ['All features', 'Every parking tool in one place.', 'Seif Samir · 19002410'],
  map: ['Parking Map', 'Explore student-reported parking updates around GIU.', 'Mohamed Wael Eid Abozeid Hassan · 19004280'],
  pin: ['Pin My Spot', 'Tap a parking position to preview your pin.', 'Seif Samir · 19002410'],
  checkout: ['Free Up My Spot', 'Let other drivers know when you have left.', 'Abdallah Ayman · 19002764'],
  report: ['Report Spot Taken', 'Select a green opening that is already taken.', 'Seif Yasser · 19003116'],
  car: ['Find My Car', 'Your saved parking pin is highlighted.', 'Eyad Ahmed · 19002625'],
  leaving: ['Leaving Soon', 'Give other drivers a five-minute heads-up.', 'Mazen Mohsen · 19004097'],
  history: ['Past Parking Sessions', 'Your completed parking visits, newest first.', 'Amr Ahmed Farouk · 19002699']
};
const featurePages = ['map', 'pin', 'checkout', 'report', 'car', 'leaving', 'history'];
const nav = [['home', '⌂', 'Home'], ['map', '◇', 'Map'], ['pin', '⊕', 'Pin'], ['car', '⌖', 'Car'], ['more', '☷', 'More']];
const page = document.body.dataset.page;
const [title, description, owner] = pages[page];
const main = document.querySelector('main');
const link = (key, label = pages[key][0], style = '') => `<a class="button ${style}" href="${key === 'home' ? 'index' : key}.html">${label}</a>`;
const query = new URLSearchParams(location.search);
let selected = query.get('spot');
let past = query.get('session');
let openingsOnly = query.has('openings') || page === 'report';
let preview;
let pending;
let message = '';
let weather = 'Loading campus weather…';
let center = null;

document.title = `${title} | ParkOnGIU`;
document.querySelector('header').innerHTML = '<div class="header-inner"><a href="index.html"><img alt="ParkOnGIU home" src="Logo.png"></a><button class="profile-button" data-action="profile">Student profile</button></div>';
document.querySelector('nav').innerHTML = nav.map(([key, icon, label]) => {
  const current = key === page || (key === 'more' && !nav.some(([item]) => item === page));
  return `<a href="${key === 'home' ? 'index' : key}.html" ${current ? 'aria-current="page"' : ''}><span aria-hidden="true">${icon}</span>${label}</a>`;
}).join('');
document.querySelector('footer').textContent = `Team 39 · ${owner}`;

function escapeText(text) {
  const node = document.createElement('span');
  node.textContent = text;
  return node.innerHTML;
}
function button(action, label, style = '', value = '') {
  return `<button class="button ${style}" data-action="${action}" data-value="${value}">${label}</button>`;
}
function time(timestamp) {
  return new Intl.DateTimeFormat('en-EG', { timeStyle: 'short', timeZone: 'Africa/Cairo' }).format(timestamp);
}
function age(timestamp) {
  const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60_000));
  return minutes === 0 ? 'just now' : `${minutes} minute${minutes === 1 ? '' : 's'} ago`;
}
function marker(point, label, style, id) {
  if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) return '';
  const position = `left:${point.x * 100}%;top:${point.y * 100}%`;
  const markerLabel = `<span>${label}</span>`;
  return id
    ? `<button class="marker ${style}" style="${position}" data-action="select" data-value="${id}" title="${label}">${markerLabel}</button>`
    : `<div class="marker ${style}" style="${position}">${markerLabel}</div>`;
}
function map(state, special, specialLabel, specialStyle) {
  const pins = visiblePins(state, openingsOnly);
  const pinMarkers = pins.filter(pin => special?.id !== pin.id).map(pin => {
    const status = pin.status === 'open' ? 'Just freed' : noticeActive(pin) ? 'Occupied · Leaving soon' : 'Occupied';
    const style = pin.status === 'open' ? 'green' : 'red';
    return marker(pin, status, `${style} ${pin.id === selected ? 'selected' : ''}`, pin.id);
  }).join('');
  return `<div class="map-view" tabindex="0" aria-label="GIU parking map. Use arrow keys or scroll to pan.">
    <div class="map-image">
      <img src="parking-map.png" alt="Campus illustration showing GIU parking rows on both sides of the access road" draggable="false">
      ${page === 'pin' ? '<button class="map-target" data-action="choose" aria-label="Choose a parking location"></button>' : ''}
      ${pinMarkers}${marker(special, specialLabel, specialStyle)}
    </div>
  </div>`;
}
function card(heading, copy = '', actions = '') {
  return `<section class="card"><h2>${heading}</h2>${copy ? `<p>${copy}</p>` : ''}${actions ? `<div class="actions">${actions}</div>` : ''}</section>`;
}
function render() {
  const state = read();
  const current = active(state);
  const spot = state.pins.find(pin => pin.id === selected);
  const opening = spot?.status === 'open' && !expired(spot);
  const target = state.history.find(item => item.id === past && item.owner === state.profile);
  const hasLocation = Number.isFinite(target?.x) && Number.isFinite(target?.y);
  let body = '';
  if (page === 'home') {
    body = `<div class="home-grid"><section class="hero"><h2>Find a spot.<br>Get to class.</h2><p>Student-powered parking updates at GIU.</p>${link('map', 'Explore parking map', 'primary')}</section>
      <section class="quick"><h2>Quick actions</h2><div class="quick-grid">${link('pin')}${link('car')}${link('leaving')}${link('checkout')}${link('history', 'Past Sessions')}</div></section></div>
      <section class="card weather"><div><h2>Campus Weather</h2><p id="weather" role="status">${weather}</p></div><a href="https://open-meteo.com/">Open-Meteo</a></section>`;
  } else if (page === 'more') {
    body = `<div class="feature-grid">${featurePages.map(key => link(key)).join('')}</div>`;
  } else if (page === 'map' || page === 'report' || page === 'pin') {
    let tools = '';
    if (page === 'map') {
      tools += '<div class="legend"><span class="red">Occupied</span><span class="green">Just freed</span></div>';
      tools += `<div class="actions">${button('filter', openingsOnly ? 'Show all spots' : 'Show openings only', 'primary')}${link('pin', 'Pin my spot')}</div>`;
    }
    if (page === 'map' || page === 'pin') {
      tools += '<div class="actions">' + button('reload-samples', 'Reload sample spots') + '</div>';
    }
    if (openingsOnly && !visiblePins(state, true).length) tools += card('No recent openings reported');
    if (selected && expired(spot)) tools += card('This opening has expired', '', button('clear', 'Return to map'));
    if (opening && !pending) {
      const actions = page === 'report' ? button('begin-report', 'Report Spot Taken', 'primary')
        : button('begin-checkin', 'I parked here', 'primary') + `<a class="button" href="report.html?spot=${spot.id}">Report Spot Taken</a>`;
      tools += card(`Just freed · ${age(spot.freed)}`, 'Student check-out recently reported here.', actions);
    } else if (spot?.status === 'occupied' && !pending && page === 'map') {
      tools += card(noticeActive(spot) ? 'Occupied · Leaving soon' : 'Occupied');
    }
    if (pending?.kind === 'report') tools += card('Is this spot already taken?', 'Confirm to remove this opening from the map.', button('confirm-report', 'Confirm report', 'primary') + button('cancel', 'Cancel'));
    if (pending?.kind === 'checkin') tools += card('Confirm parking pin', 'This spot will be marked Occupied.', button('confirm-checkin', 'Confirm check-in', 'primary') + button('cancel', 'Cancel'));
    if (page === 'pin' && !pending && !opening) {
      tools += card(preview ? 'Preview pin' : 'Choose a parking location',
        preview ? 'Tap another parking row location to move your preview.' : 'Choose a parking row on either side of the access road.',
        button('save-pin', 'Confirm check-in', 'primary') + '<a class="button" href="map.html?openings=1">Use recent opening</a>');
    }
    body = `<div class="map-layout">${map(state, preview, 'Preview pin', 'blue')}<aside>${tools}</aside></div>`;
  } else if (page === 'checkout') {
    body = current ? `<div class="map-layout">${map(state, current, 'Your saved spot', 'red')}<aside>${card('Your saved spot', `Still occupied · Parked since ${time(current.started)}`, button('checkout', 'Confirm checkout', 'primary'))}</aside></div>`
      : card(message === 'Spot freed' ? 'Your spot is now Just freed' : 'You have no active parking session', '', link('map', 'Return to map'));
  } else if (page === 'car') {
    body = `<div class="map-layout">${map(state, current, 'Your car', 'red')}<aside>${current
      ? card('Your car', `Parked since ${time(current.started)} · GIU parking area.`, button('recenter', 'Back to my car', 'primary') + link('checkout', 'Free Up Spot'))
      : card('No active parking pin', '', link('pin'))}</aside></div>`;
  } else if (page === 'leaving') {
    const live = noticeActive(current);
    body = current ? `<div class="map-layout">${map(state, current, live ? 'Occupied · Leaving soon' : 'Occupied', 'red')}<aside>${card(live ? 'Leaving Soon Active' : 'Still occupied', 'Your pin stays red until you check out.', live
      ? button('cancel-notice', 'Cancel notice') : button('leaving', 'Leaving in 5 minutes', 'primary'))}</aside></div>`
      : card('Pin your spot first', '', link('pin', 'Pin My Spot', 'primary'));
  } else if (page === 'history') {
    if (past) {
      body = hasLocation
        ? `<div class="map-layout">${map(state, target, 'Past parking location', 'blue')}<aside>${card('Past parking location', 'Blue markers show where you parked on a previous visit.', link('history', 'Back to sessions'))}</aside></div>`
        : card('Parking location unavailable', '', link('history', 'Back to sessions'));
    } else {
      const sessions = state.history.filter(item => item.owner === state.profile).sort((a, b) => b.ended - a.ended);
      body = sessions.map(item => card(new Date(item.started).toLocaleDateString('en-EG', { dateStyle: 'long', timeZone: 'Africa/Cairo' }),
        `Check-in ${time(item.started)} · Checkout ${time(item.ended)}`,
        `<a class="button" href="history.html?session=${item.id}">View on map</a>`)).join('') || card('No past parking sessions yet', '', link('map', 'Explore parking map'));
    }
  }
  const oldMap = main.querySelector('.map-view');
  const scroll = oldMap && [oldMap.scrollLeft, oldMap.scrollTop];
  const focused = main.contains(document.activeElement) ? document.activeElement.dataset : null;
  main.innerHTML = `<div class="page-heading">${page !== 'home' ? '<a class="back" href="index.html">← Home</a>' : ''}<h1>${title}</h1><p>${description}</p></div>
    <div class="status" role="status" ${message ? '' : 'hidden'}>${escapeText(message)}</div>${body}`;
  const view = main.querySelector('.map-view');
  if (view) {
    if (center || !scroll) {
      const image = view.querySelector('.map-image');
      const point = center || { x: .5, y: .63 };
      view.scrollTo(image.offsetWidth * point.x - view.clientWidth / 2, image.offsetHeight * point.y - view.clientHeight / 2);
    } else view.scrollTo(...scroll);
  }
  center = null;
  if (focused?.action) {
    [...main.querySelectorAll('[data-action]')].find(item =>
      item.dataset.action === focused.action && item.dataset.value === focused.value)?.focus({ preventScroll: true });
  }
  const profile = state.profiles.find(item => item.id === state.profile);
  document.querySelector('.profile-button').textContent = profile?.name || 'Student profile';
}

const dialog = document.querySelector('dialog');
const profileCredit = document.createElement('p');
profileCredit.textContent = 'Feature owner · Yahya Bassem · 19005849';
dialog.querySelector('#profile-title').after(profileCredit);
function profiles() {
  const state = read();
  dialog.querySelector('select').replaceChildren(...state.profiles.map(profile => new Option(profile.name, profile.id, false, profile.id === state.profile)));
  dialog.querySelector('.existing').hidden = !state.profiles.length;
  dialog.querySelector('[data-action="close-profile"]').hidden = !state.profile;
  dialog.querySelector('input').value = '';
  if (!dialog.open) dialog.showModal();
}
function setProfile(state, id) {
  state.profile = id;
  sessionStorage.setItem('parkongiu-pd3', id);
  seed(state);
  save(state);
  if (dialog.open) dialog.close();
  preview = pending = null;
  selected = past = null;
  message = '';
  center = active(state) || null;
  render();
}
dialog.addEventListener('cancel', event => {
  if (!read().profile) event.preventDefault();
});
dialog.querySelector('form').addEventListener('submit', event => {
  event.preventDefault();
  const name = dialog.querySelector('input').value.trim();
  const state = read();
  const id = event.submitter?.value === 'switch' ? dialog.querySelector('select').value : crypto.randomUUID();
  if (event.submitter?.value !== 'switch') {
    if (!name) {
      dialog.querySelector('input').focus();
      return;
    }
    state.profiles.push({ id, name });
  }
  setProfile(state, id);
});

document.addEventListener('click', event => {
  const control = event.target.closest('[data-action]');
  if (!control) return;
  const { action, value } = control.dataset;
  const state = read();
  const current = active(state);
  const spot = state.pins.find(pin => pin.id === selected);
  if (action === 'profile') return profiles();
  if (action === 'close-profile') return dialog.close();
  if (!state.profile) return profiles();

  message = '';
  let result;
  switch (action) {
    case 'select':
      selected = value;
      pending = preview = null;
      break;
    case 'choose': {
      const bounds = control.getBoundingClientRect();
      const point = event.detail ? { x: (event.clientX - bounds.left) / bounds.width, y: (event.clientY - bounds.top) / bounds.height }
        : { x: .5, y: .62 };
      if (!inParkingArea(point.x, point.y)) {
        message = 'Choose a spot in a parking row';
        break;
      }
      preview = point;
      selected = pending = null;
      break;
    }
    case 'reload-samples':
      reloadSamples(state);
      save(state);
      selected = pending = null;
      center = { x: .5, y: .63 };
      message = 'Sample spots reloaded';
      break;
    case 'filter':
      openingsOnly = !openingsOnly;
      selected = pending = null;
      break;
    case 'clear':
      selected = pending = null;
      break;
    case 'begin-report':
    case 'begin-checkin':
      if (spot) pending = { id: spot.id, freed: spot.freed, kind: action.slice(6) };
      break;
    case 'cancel':
      pending = null;
      break;
    case 'confirm-report':
      result = act(state, 'report', pending);
      pending = selected = null;
      break;
    case 'confirm-checkin':
      result = act(state, 'checkin', pending);
      pending = null;
      if (result.ok) selected = null;
      break;
    case 'save-pin':
      result = act(state, 'checkin', preview);
      if (result.ok) preview = null;
      break;
    case 'checkout':
      result = act(state, 'checkout', current);
      break;
    case 'leaving':
    case 'cancel-notice':
      result = act(state, action);
      break;
    case 'recenter':
      if (current) center = current;
      else message = 'No active parking pin';
      break;
    default:
      return;
  }
  if (result) {
    message = result.message;
    if (result.ok) save(state);
  }
  render();
  lastSignature = signature(read());
});

function signature(state) {
  const now = Date.now();
  return JSON.stringify([
    visiblePins(state, false, now).map(pin => [pin.id, pin.status, noticeActive(pin, now)]),
    state.pins.find(pin => pin.id === selected)?.freed && age(state.pins.find(pin => pin.id === selected).freed)
  ]);
}
let lastSignature = signature(read());
setInterval(() => {
  const next = signature(read());
  if (next !== lastSignature) {
    lastSignature = next;
    render();
  }
}, 250);
addEventListener('storage', () => render());
const initial = read();
if (initial.profile) {
  sessionStorage.setItem('parkongiu-pd3', initial.profile);
  if (seed(initial)) save(initial);
}
if (page === 'car') center = active(initial);
if (page === 'history' && past) center = initial.history.find(item => item.id === past && item.owner === initial.profile);
render();
if (!initial.profile) profiles();

function weatherDescription(code) {
  if (code === 0) return 'Clear';
  if (code === 1 || code === 2) return 'Partly cloudy';
  if (code === 3) return 'Overcast';
  if (code < 50) return 'Fog';
  if (code < 60) return 'Drizzle';
  if (code < 70 || code === 80 || code === 81 || code === 82) return 'Rain';
  if (code < 90) return 'Snow';
  return 'Thunderstorms';
}
async function loadWeather() {
  try {
    const url = 'https://api.open-meteo.com/v1/forecast?latitude=30.00452&longitude=31.7007&current=temperature_2m,weather_code&timezone=Africa%2FCairo';
    const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error('Weather request failed');
    const { current } = await response.json();
    if (!Number.isFinite(current?.temperature_2m) || !Number.isFinite(current?.weather_code)) throw new Error('Weather data missing');
    weather = `${Math.round(current.temperature_2m)}°C · ${weatherDescription(current.weather_code)}`;
  } catch {
    weather = 'Weather unavailable';
  }
  const card = document.querySelector('#weather');
  if (card) card.textContent = weather;
}
if (page === 'home') loadWeather();
