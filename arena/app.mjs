import { storageLock } from './storage-lock.mjs?v=arena-14-r2';
import { renderPortfolioLab } from './portfolio-lab.mjs?v=arena-14-r2';
import { savePortfolioWeek } from './portfolio.mjs?v=arena-14-r2';
import { academyDirectory, ambientReflection, renderStudySection, STUDY_SECTIONS } from './academy-library.mjs?v=academy-14-r6';
import { recordActivity } from './activity.mjs?v=arena-14-r2';
import { GUIDE_NAME, academyDay, academyGrowth, marketObservation, recordPaperDecision, reinforcementDrills } from './learning.mjs?v=academy-14-r3';
import { setupNavigation } from './navigation.mjs?v=arena-14-r2';
import { marketBrief, watchlist } from './market-watch.mjs?v=arena-14-r2';
import { clearStudio, renderStudio } from './studio.mjs?v=arena-14-r2';
import { DRILLS, exportBook, importBook, newProfile, openStore, PALETTES } from './store.mjs?v=academy-14-r3';
import { lessonTitles as lessons, lessonChapter, lessonRoute, practiceMarket, recommendationReason } from './practice-learning.mjs?v=academy-14-r3';
import { LocalIdentity } from './identity.mjs?v=arena-14-r2';

import { journal } from './journal.mjs?v=academy-14-r4';
import {search,pulse} from './founder.mjs?v=academy-14-r3'
search(()=>['gold','bitcoin','stocks'].flatMap(m=>lessons.map((l,i)=>[marketNames[m]+' · '+l, '#'+lessonRoute(m,i),'academy lessons'])))
const workspace = document.querySelector('#workspace');
function mountJournal(mode, parent) {
  if (guest && mode !== 'journal') return;
  const root = node('div');
  parent.append(root);
  const tracks = (mode === 'academy' ? ['gold', 'bitcoin', 'stocks'] : ['gold', 'bitcoin']).map(m => [m, progressFor(activeProfile().state, m).count]);
  journal(root, guest ? null : store.book.active, tracks, mode, activeProfile().name, activeProfile().portfolio);
}
const navigation = document.querySelector('#navigation');
const storageStatus = document.querySelector('#storage');
const routes = new Set(['entrance', 'home', 'academy', 'practice', 'studio', 'portfolio', 'performance', 'settings']);

routes.add('journal');
let guest = false;
let guestBook;
let choice;
let experience = 'beginner';
let creating = false;
let message = '';

function status(problem = store.problem) {
  storageStatus.classList.toggle('error', Boolean(problem));
  storageStatus.textContent = problem || (guest ? 'Guest session · Progress is held in memory while this Arena tab stays open.' :
    'Local storage ready · Profiles and training are saved in this browser.');
  if (!guest && store.book.active) storageStatus.append(' ', link('Back up progress', '#settings', 'storage-backup'));
}

const store = await openStore({
  storage: { getItem: key => localStorage.getItem(key), setItem: (key, value) => localStorage.setItem(key, value) },
  locks: storageLock(),
  notify: problem => {
    storageStatus.classList.add('error');
    storageStatus.textContent = problem;
  }
});
const identity = new LocalIdentity(store);
choice = store.book.active;
experience = store.book.profiles[choice]?.experience ?? experience;

function node(tag, content, className) {
  const element = document.createElement(tag);
  if (content !== undefined) element.textContent = content;
  if (className) element.className = className;
  return element;
}

function action(label, callback, className) {
  const button = node('button', label, className);
  button.type = 'button';
  button.addEventListener('click', callback);
  return button;
}

function link(label, destination, className = 'button') {
  const anchor = node('a', label, className);
  anchor.href = destination;
  return anchor;
}

function select(label, options, value) {
  const field = node('label', label, 'field');
  const input = node('select');
  for (const [id, text] of options) {
    const option = node('option', text);
    option.value = id;
    input.append(option);
  }
  input.value = value;
  field.append(input);
  return [field, input];
}

function route() {
  const requested = location.hash.slice(1).split('/')[0];
  if (!requested) return store.book.profiles[store.book.active]?.onboarded ? 'home' : 'entrance';
  if (!routes.has(requested) || (!guest && !store.book.active && requested !== 'settings')) return 'entrance';
  return requested;
}

function go(page) {
  if (location.hash === '#' + page) render(true);
  else location.hash = page;
}

function experiencePicker() {
  const group = node('fieldset', undefined, 'paths');
  group.append(node('legend', 'Training path'));
  for (const [id, title, detail] of [
    ['beginner', 'Beginner · Guided Learning', 'Structured lessons and chart walkthroughs.'],
    ['experienced', 'Experienced · Independent Practice', 'Direct access to drills and review.']
  ]) {
    const card = node('label', undefined, 'path');
    const radio = node('input');
    radio.type = 'radio';
    radio.name = 'experience';
    radio.value = id;
    radio.checked = experience === id;
    radio.onchange = () => { experience = id; };
    card.append(radio, node('strong', title), node('small', detail));
    group.append(card);
  }
  return group;
}

function renderEntrance() {
  const panel = node('section', undefined, 'entrance panel');
  panel.append(node('h1', 'Enter the Arena'), node('p', 'Your personal trading workstation.'));
  const form = node('form', undefined, 'stack');
  const profiles = identity.list();
  let input;
  if (!creating && profiles.length) {
    const [field, picker] = select('Existing local trader profile',
      profiles.map(profile => [profile.id, profile.icon + ' ' + profile.name]), choice);
    if (!picker.value) picker.value = profiles[0].id;
    choice = picker.value;
    picker.onchange = () => {
      choice = picker.value;
      experience = profiles.find(profile => profile.id === choice).experience;
      for (const radio of form.elements.experience) radio.checked = radio.value === experience;
    };
    form.append(field);
    if (profiles.find(profile => profile.id === choice)?.origin === 'legacy-device') {
      form.append(node('small', 'Imported device history. Its original owner was not recorded.'));
    }
  } else {
    creating = true;
    const field = node('label', 'Local profile name', 'field');
    input = node('input');
    input.name = 'nickname';
    input.autocomplete = 'nickname';
    input.maxLength = 24;
    input.required = true;
    input.placeholder = 'Your trader name';
    field.append(input);
    form.append(field);
  }
  form.append(experiencePicker());
  const submit = node('button', creating ? 'Create profile and enter' : 'Continue to Command Center', 'primary');
  submit.type = 'submit';
  submit.disabled = Boolean(store.problem);
  const saveStatus = node('p', store.problem, 'error');
  saveStatus.setAttribute('role', 'status');
  form.append(submit, saveStatus);
  if (creating && guest) panel.append(node('p', 'Creating a profile keeps your current guest work in this browser.'));
  form.onsubmit = async event => {
    event.preventDefault();
    submit.disabled = true;
    try {
      const previousOwner = store.book.active;
      const saved = creating ? await identity.create(input.value, experience, guest ? guestBook.profiles.guest : undefined)
        : await identity.select(choice, experience);
      if (!saved) saveStatus.textContent = store.problem || 'The profile could not be saved. Try again before closing this tab.';
      if (saved) {
        if (guest || previousOwner !== store.book.active) clearStudio();
        guest = false;
        choice = store.book.active;
        creating = false;
        go('home');
      }
    } catch (error) {
      saveStatus.textContent = error.message;
    } finally {
      submit.disabled = Boolean(store.problem);
    }
  };
  const options = node('div', undefined, 'actions');
  if (profiles.length) options.append(action(creating ? 'Use an existing profile' : 'Create local profile', () => {
    creating = !creating;
    render();
    workspace.querySelector('input[name="nickname"], select')?.focus();
  }, 'quiet'));
  options.append(action('Guest practice', () => {
    if (guest && guestBook) { go('practice'); return; }
    clearStudio();
    guest = true;
    guestBook = { active: 'guest', profiles: { guest: newProfile('Guest', experience) } };
    go('practice');
  }, 'quiet'), action('Walkthrough', () => {
    const guide = panel.querySelector('details');
    guide.open = !guide.open;
    if (guide.open) guide.querySelector('summary').focus();
  }, 'quiet'));
  const guide = node('details');
  guide.append(node('summary', 'How local access works'),
    node('p', 'Choose a profile to keep progress in this browser. The Academy and Free Practice are open on both paths. Export a backup from Settings to move or restore your data.'));
  options.append(link('Restore a backup', '#settings', 'button quiet'));
  panel.append(form, options, guide);
  workspace.append(panel);
}

function download(filename = 'gxb-arena-backup.json') {
  const url = URL.createObjectURL(new Blob([exportBook(store.book)], { type: 'application/json' }));
  const anchor = link('Download backup', url);
  anchor.download = filename;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function renderSettings() {
  const id = store.book.active;
  const profile = store.book.profiles[id];
  if (!guest && profile) {
    const prefs = node('form', undefined, 'panel stack');
    prefs.append(node('h2', 'Training preferences'));
    experience = profile.experience;
    const [modeLabel, mode] = select('Drill mode', [['guided', 'Guided'], ['pro', 'Pro']], profile.state.mode);
    const [themeLabel, theme] = select('Candle palette', PALETTES.map(name => [name, name]), profile.state.candleTheme);
    const assistLabel = node('label', ' Show chart assists in Pro');
    const assist = node('input');
    assist.type = 'checkbox';
    assist.checked = profile.state.assist;
    assistLabel.prepend(assist);
    const picker = experiencePicker();
    picker.onchange = event => { mode.value = event.target.value === 'experienced' ? 'pro' : 'guided'; };
    prefs.append(picker, modeLabel, themeLabel, assistLabel);
    prefs.append(action('Save preferences', async event => {
      event.currentTarget.disabled = true;
      const book = store.book;
      const selected = book.profiles[id];
      Object.assign(selected, { experience });
      Object.assign(selected.state, { mode: mode.value, candleTheme: theme.value, assist: assist.checked });
      if (await store.save(book)) {
        message = 'Preferences saved.';
        render(true);
      }
    }, 'primary'));
    prefs.onsubmit = event => event.preventDefault();
    workspace.append(prefs);
  }
  const backup = node('section', undefined, 'panel stack');
  backup.append(node('h2', 'Backup and restore'),link('Encrypted Journal backups', '#journal/backups'), node('p', 'Export profiles, course progress and paper accounts separately. This file is unencrypted. Market notes and review intervals stay on this device.'));
  if (!guest) backup.append(action('Export backup', () => download()));
  const form = node('form', undefined, 'stack');
  const field = node('label', 'Arena JSON backup', 'field');
  const file = node('input');
  file.type = 'file';
  file.accept = '.json,application/json';
  file.required = true;
  field.append(file);
  const replace = node('input');
  replace.type = 'checkbox';
  const confirmation = node('label', ' Restore matching profiles. A copy of current data downloads first.');
  confirmation.prepend(replace);
  const submit = node('button', 'Import backup');
  submit.disabled = Boolean(store.problem);
  form.append(field, confirmation, submit);
  form.onsubmit = async event => {
    event.preventDefault();
    submit.disabled = true;
    try {
      const selected = file.files[0];
      if (selected.size > 20 * 1024 * 1024) throw new Error('Choose a backup smaller than 20 MB.');
      const serialized = await selected.text();
      const prior = store.book;
      const next = importBook(prior, serialized, replace.checked);
      const unchanged = JSON.stringify(prior) === JSON.stringify(next);
      if (replace.checked && !unchanged) download('gxb-arena-before-restore.json');
      if (await store.save(next)) {
        choice = store.book.active;
        message = unchanged ? 'This backup is already present. No duplicate records were added.' : 'Backup imported.';
        render(true);
      }
    } catch (error) {
      message = error.message;
      render(true);
    } finally {
      submit.disabled = Boolean(store.problem);
    }
  };
  backup.append(form);
  workspace.append(backup);
}

let frame;
window.gxbTraining = {
  connect(element, view) {
    if (element !== frame || !frame.isConnected || frame.dataset.view !== view) return null;
    const guestAtConnect = guest;
    const snapshot = guestAtConnect ? structuredClone(guestBook) : store.book;
    const id = snapshot.active;
    return {
      view,
      guest: guestAtConnect,
      market: element.dataset.market,
      lesson: element.dataset.lesson,
      focus: element.dataset.focus,
      reinforce: element.dataset.reinforce === 'true',
      retry: element.retrySetup,
      book: { ...snapshot, profiles: { [id]: snapshot.profiles[id] } },
      save(updated) {
        if (guestAtConnect) {
          guestBook.profiles[id] = structuredClone(updated.profiles[id]);
          return Promise.resolve(true);
        }
        const next = store.book;
        next.profiles[id] = updated.profiles[id];
        return store.save(next);
      },
      exit: page => go(page),
      resize(height) {
        if (frame === element && Number.isFinite(height)) element.style.height = Math.ceil(height) + 'px';
      },
      get problem() { return guestAtConnect ? '' : store.problem; }
    };
  }
};

function renderTraining(view, market, lesson, focus, { reinforce = false, retry } = {}) {
  frame = node('iframe', undefined, 'training');
  frame.dataset.view = view;
  if (market) frame.dataset.market = market;
  if (/^[0-6]$/.test(lesson ?? "")) frame.dataset.lesson = lesson;
  if (focus) frame.dataset.focus = focus;
  if (reinforce) frame.dataset.reinforce = 'true';
  frame.retrySetup = retry;
  frame.title = view === 'academy' ? 'Academy lesson workspace' : 'Free Practice training';
  frame.src = './practice.html?v=academy-14-r3&view=' + view;
  workspace.append(frame);
}

const marketNames = { gold: 'Gold', bitcoin: 'Bitcoin', stocks: 'Stocks and ETFs' };

function activeProfile() {
  const book = guest ? guestBook : store.book;
  return book.profiles[book.active];
}

function workspaceGuide(text, destination, label) {
  const panel = node('section', undefined, 'panel workspace-guide');
  panel.setAttribute('aria-label', GUIDE_NAME);
  const message = node('p', text);
  message.setAttribute('role', 'status');
  const identity = node('div', undefined, 'workspace-guide-identity');
  const avatar = node('span', undefined, 'gxb-guide-avatar');
  avatar.setAttribute('aria-hidden', 'true');
  identity.append(avatar, node('strong', GUIDE_NAME));
  panel.append(identity, message);
  if (destination) panel.append(link(label, destination, 'guide-link'));
  return { panel, message };
}

async function updateProfile(update) {
  const isGuest = guest;
  const active = isGuest ? guestBook.active : store.book.active;
  if (!isGuest) await store.flush();
  const book = isGuest ? guestBook : store.book;
  if (guest !== isGuest || book.active !== active || !book.profiles[active]) return false;
  update(book.profiles[active]);
  return isGuest || await store.save(book);
}

const syncNavigation = setupNavigation(navigation, () => activeProfile()?.navOrder, async order => {
  if (!await updateProfile(profile => { profile.navOrder = order; })) syncNavigation();
});

function progressFor(state, market) {
  const done = state.journey.skills[market] ?? [];
  const first = Boolean(state.journey.completed[market]);
  return { count: done.length + Number(first), next: !first ? 0 : lessons.findIndex((_, index) => index > 0 && !done.includes(index)) };
}

function chartAccuracy(state) {
  return state.rounds ? Math.round(100 * state.correct / state.rounds) + '%' : '—';
}

function metric(label, value, detail) {
  const card = node('article', undefined, 'metric panel');
  card.append(node('span', label), node('strong', value), node('small', detail));
  return card;
}

function marketButton(title, description, current, callback) {
  const button = action('', callback, 'market');
  button.setAttribute('aria-pressed', String(current));
  button.append(node('strong', title), node('small', description));
  return button;
}

function reviewChart(chart, levels) {
  const figure = node('figure', undefined, 'review-chart');
  const canvas = node('canvas');
  canvas.width = 840;
  canvas.height = 290;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Original synthetic setup and revealed outcome. The shaded region follows the decision candle.');
  const context = canvas.getContext('2d');
  const { candles, decision } = chart;
  const high = Math.max(...candles.map(bar => bar[1]), ...levels.map(([, price]) => price));
  const low = Math.min(...candles.map(bar => bar[2]), ...levels.map(([, price]) => price));
  const step = 800 / candles.length;
  const y = price => 18 + (high - price) / (high - low || 1) * 254;
  context.fillStyle = '#101a2a';
  context.fillRect(0, 0, 840, 290);
  context.fillStyle = '#24344a';
  context.fillRect(20 + decision * step, 0, (candles.length - decision) * step, 290);
  for (const [index, [open, high, low, close]] of candles.entries()) {
    const x = 20 + (index + .5) * step;
    context.fillStyle = close >= open ? '#44dfb0' : '#ff789a';
    context.fillRect(x - 1, y(high), 2, Math.max(1, y(low) - y(high)));
    context.fillRect(x - step * .3, Math.min(y(open), y(close)), step * .6, Math.max(2, Math.abs(y(close) - y(open))));
    if (index === chart.entryIndex) {
      context.strokeStyle = '#e8cb80';
      context.strokeRect(x - step * .43, y(high) - 3, step * .86, y(low) - y(high) + 6);
    }
  }
  context.setLineDash([6, 4]);
  context.font = '15px system-ui';
  for (const [label, price, color] of levels) {
    context.strokeStyle = context.fillStyle = color;
    context.beginPath();
    context.moveTo(20, y(price));
    context.lineTo(820, y(price));
    context.stroke();
    context.fillText(label, 25, y(price) - 3);
  }
  figure.append(canvas, node('figcaption', 'Original 5-minute candles · Shaded area shows the candles revealed after your decision.'));
  return figure;
}

function sessionReview(event, state) {
  const review = node('div', undefined, 'session-review');
  const { review: rounds, rounds: total, recommendation, id, title } = event;
  const market = recommendation?.market ?? practiceMarket(state);
  if (recommendation) review.append(node('p', 'GXB AI · ' + recommendationReason(recommendation)),
    link('Recommended lesson · ' + lessons[recommendation.chapter],
      '#' + lessonRoute(market, recommendation.chapter, recommendation.drill), 'review-link'));
  if (!rounds?.length) {
    review.append(node('p', 'This session has a score summary. Individual answers were not saved.'));
    return review;
  }
  if (rounds.length < total) review.append(node('p', rounds.length + ' of ' + total + ' rounds have saved answer details.'));
  const filters = new Map([
    ['All setups', () => true],
    ['Incorrect setups', round => !round.correct],
    ['Correct setups', round => round.correct]
  ]);
  if (rounds.some(round => typeof round.r === 'number')) filters.set('Negative R outcomes', round => round.r < 0);
  const [field, filter] = select('Filter setups', [...filters.keys()].map(label => [label, label]), 'All setups');
  const list = node('div');
  review.append(field, list);
  function paint() {
    const matching = rounds.filter(filters.get(filter.value));
    list.replaceChildren();
    if (!matching.length) list.append(node('p', 'No saved setups match this filter.'));
    for (const round of matching) {
      const question = node('details', undefined, 'review-question');
      const reason = node('div', undefined, 'review-reason');
      const outcome = round.r === undefined ? 'R outcome unavailable' :
        round.r === null ? 'No scored R outcome' : (round.r > 0 ? '+' : '') + round.r + 'R';
      reason.append(node('p', round.question),
        node('p', 'Your decision · ' + round.answer),
        node('p', 'Expected decision · ' + round.expected),
        node('p', 'Outcome · ' + (round.correct ? 'Correct' : 'Incorrect') + ' · ' + outcome),
        node('p', round.explanation));
      if (round.chart) {
        const levels = [
          ['Entry', round.chart.entry, '#e8cb80'], ['Stop', round.chart.stop, '#ff789a'],
          ['Target', round.chart.target, '#44dfb0'], ['Hold threshold', round.chart.holdThreshold, '#44dfb0'],
          ['Exit threshold', round.chart.exitThreshold, '#ff789a']
        ].filter(([, price]) => price !== undefined);
        const showChart = () => {
          if (!question.open) return;
          reason.prepend(reviewChart(round.chart, levels));
          question.removeEventListener('toggle', showChart);
        };
        question.addEventListener('toggle', showChart);
        if (levels.length) reason.append(node('p', levels.map(([label, price]) => label + ' ' + price.toFixed(2)).join(' · ')));
        if (round.chart.stop !== undefined) reason.append(node('small',
          'Simulated plan · 1R risk and 2R target. If both levels are touched in one candle, the stop takes precedence.'));
        if (round.chart.holdThreshold !== undefined) reason.append(node('small',
          'Exits are scored from the decision candle. Banking is 0R from that point. Holding is scored at +1R or −1R.'));
      } else {
        reason.append(node('small', 'The original chart is unavailable for this saved setup.'));
      }
      const chapter = lessonChapter(round.drill);
      const actions = node('div', undefined, 'review-actions');
      if (chapter !== undefined) actions.append(link(lessons[chapter],
        '#' + lessonRoute(market, chapter, round.drill), 'review-link'));
      if (canRetry(round, title)) actions.append(link('Retry Setup',
        '#practice/retry/' + encodeURIComponent(id) + '/' + round.round, 'review-link'));
      reason.append(actions);
      question.append(node('summary', 'Setup ' + round.round + ' · ' + round.drill + ' · ' + (round.correct ? 'Correct' : 'Incorrect')), reason);
      list.append(question);
    }
  }
  filter.addEventListener('change', paint);
  paint();
  return review;
}

function canRetry(round, focus) {
  return round?.generator === 1 && (focus === 'All Drills' || DRILLS.includes(focus));
}

function recent(state, full = false) {
  const panel = node('section', undefined, 'panel activity');
  panel.append(node('h2', full ? 'Completed session history' : 'Recent training activity'));
  const events = state.history.map(record => ({
    id: record.id,
    date: record.date,
    title: record.focus,
    review: record.review,
    recommendation: record.recommendation,
    rounds: record.rounds,
    detail: [record.grade ? 'Grade ' + record.grade : '', record.correct + '/' + record.rounds + ' correct',
      record.r === undefined ? '' : (record.r > 0 ? '+' : '') + record.r.toFixed(1) + 'R']
      .filter(Boolean).join(' · ')
  }));
  if (!full) {
    for (const [key, completion] of Object.entries(state.journey.completed)) {
      if (completion.date) events.push({ date: completion.date, title: marketNames[key] + ' · Meet the market', detail: 'Academy lesson completed' });
    }
  }
  if (!full) {
    for (const [key, dates] of Object.entries(state.journey.skillDates)) {
      for (const [lesson, date] of Object.entries(dates)) {
        events.push({ date, title: marketNames[key] + ' · ' + lessons[lesson], detail: 'Academy lesson completed' });
      }
    }
  }
  events.sort((a, b) => b.date.localeCompare(a.date));
  if (!events.length) panel.append(node('p', full ? 'No individual session records are available. Recorded totals are shown separately.' : 'Completed sessions and dated lessons will appear here.'));
  const visible = full ? events : events.slice(0, 5);
  const older = full && visible.length > 8 ? node('details', undefined, 'older-sessions') : null;
  if (older) older.append(node('summary', 'Older sessions (' + (visible.length-8) + ')'));
  for (const [index, event] of visible.entries()) {
    const row = node(full ? 'summary' : 'article', undefined, 'record');
    const date = node('time', new Date(event.date).toLocaleDateString());
    date.dateTime = event.date;
    row.append(node('strong', event.title), date, node('small', event.detail));
    if (!full) { panel.append(row); continue; }
    const session = node('details', undefined, 'session-record');
    if (event.id && location.hash === '#performance/' + encodeURIComponent(event.id)) {
      row.classList.add('record-selected');
      session.open = true;
      if (older && index>=8) older.open = true;
    }
    session.append(row);
    const showReview = () => {
      if (session.open && session.children.length === 1) session.append(sessionReview(event, state));
    };
    session.addEventListener('toggle', showReview);
    showReview();
    (older && index>=8 ? older : panel).append(session);
  }
  if (older) panel.append(older);
  return panel;
}

function tickerPreview(symbols) {
  return symbols.slice(0, 4).map(symbol => symbol.split(':')[1]).join('  ·  ') || 'Add watchlist symbols';
}

const phoneLayout = matchMedia('(max-width: 600px)');

function mobileDisclosure(title, content, className) {
  const disclosure = node('details', undefined, 'dashboard-disclosure ' + className);
  disclosure.open = !phoneLayout.matches;
  disclosure.append(node('summary', title), content);
  return disclosure;
}

phoneLayout.addEventListener('change', event => {
  for (const disclosure of document.querySelectorAll('.dashboard-disclosure')) disclosure.open = !event.matches;
});

function renderHome() {
  const profile = activeProfile();
  const state = profile.state;
  const track = state.journey.market ?? 'gold';
  const progress = progressFor(state, track);
  const heading = node('section', undefined, 'welcome');
  heading.append(node('h2', 'Welcome' + (guest ? ', Guest.' : ' back, ' + profile.name + '.')),
    node('p', (profile.experience === 'experienced' ? 'Independent Practice' : 'Guided Learning') +
      ' · Focus: ' + (state.draft ? state.draft.focus : marketNames[profile.market])));
  if (profile.origin === 'legacy-device') heading.append(node('small', 'Imported device history · Original trader was not recorded.'));
  const metrics = node('section', undefined, 'metrics');
  metrics.setAttribute('aria-label', 'Training metrics');
  metrics.append(metric('Academy progress', progress.count + ' / 7', marketNames[track] + ' track'),
    metric('Recorded sessions', String(state.sessions), state.history.length + ' with saved details'),
    metric('Lifetime drill accuracy', chartAccuracy(state), state.rounds + ' recorded decisions'));
  const markets = node('section', undefined, 'panel');
  const marketGrid = node('div', undefined, 'two');
  markets.append(node('h2', 'Select your market'), marketGrid);
  for (const [id, detail] of [['gold', 'XAU/USD · Gold Academy available'], ['stocks', 'Equities & ETFs · Local replay in Market Studio']]) {
    const market = marketButton(marketNames[id], detail, profile.market === id, async () => {
      if (await updateProfile(selected => { selected.market = id; })) {
        render();
        workspace.querySelector('.market[aria-pressed="true"]')?.focus();
      }
    });
    const arrow = node('span', '↗', 'market-arrow');
    arrow.setAttribute('aria-hidden', 'true');
    const art = node('span', undefined, 'market-art market-art-' + id);
    art.setAttribute('aria-hidden', 'true');
    market.prepend(art, arrow);
    const tickers = node('span', tickerPreview(profile.watch[id]), 'market-tickers');
    tickers.dataset.market = id;
    market.append(tickers);
    marketGrid.append(market);
  }
  const actions = node('section', undefined, 'panel stack next-exercises');
  const academyLink = link(progress.next < 0 ? 'Review the ' + marketNames[track] + ' Academy' :
    'Academy · ' + lessons[progress.next], '#academy/' + track);
  const practiceLink = link(state.draft ? 'Resume practice draft' : 'Open Free Practice', '#practice');
  const nextTitle = node('h2', undefined, 'icon-heading');
  const nextIcon = node('span', undefined, 'arena-icon icon-next');
  nextIcon.setAttribute('aria-hidden', 'true');
  nextTitle.append(nextIcon, 'Next exercises');
  actions.append(nextTitle);
  const daily = state.learning.daily.find(report => report.day === academyDay());
  if (daily) actions.append(workspaceGuide(
    'You finished ' + lessons[daily.chapter] + ' today. Let’s put that into practice with ' + reinforcementDrills[daily.chapter] + '.',
    '#practice/daily', 'Practice today’s skill').panel);
  const next = profile.experience === 'experienced' || state.draft ? [practiceLink, academyLink] : [academyLink, practiceLink];
  next[0].classList.add('primary');
  actions.append(...next);
  if (state.draft) actions.append(node('small', state.draft.session.results.length + ' of 10 decisions saved · ' + state.draft.focus));
  for (const [label, href] of [['Open Market Studio', '#studio'], ['Review recorded performance', '#performance'], ['Open Portfolio Lab', '#portfolio']]) {
    actions.append(link(label, href, 'button mobile-extra'));
  }
  const columns = node('div', undefined, 'two workspace-columns');
  columns.append(actions, recent(state));
  const training = node('div', undefined, 'dashboard-main');
  markets.classList.add('dashboard-markets');
  heading.append(node('strong',[
    'I give a good decision the time it needs.',
    'I protect my capital by respecting my limits.',
    'I check my numbers before I commit.',
    'I can let an opportunity pass in peace.',
    'I choose my risk before I enter.',
    'My attention is capital. I spend it with intention.',
    'I learn from each result without chasing the next.'
  ][new Date().getDay()], 'intention'))
  training.append(heading);
  mountJournal('home', training);
  training.append(mobileDisclosure('Training metrics', metrics, 'dashboard-metrics'), markets, columns);
  const rail = node('aside', undefined, 'dashboard-rail');
  const title = marketNames[profile.market];
  const watch = watchlist(profile, title, async (market, symbols) => {
    if (!await updateProfile(selected => { selected.watch[market] = symbols; })) return false;
    const tickers = marketGrid.querySelector('[data-market="' + market + '"]');
    tickers.textContent = tickerPreview(symbols);
    return true;
  });
  rail.append(pulse(guest?null:store.book.active,Object.values(profile.watch).flat()),mobileDisclosure('Market Watchlist', watch, 'dashboard-watch'),
    mobileDisclosure('Market Assistant', marketBrief(profile, title, () => activeProfile().watch[profile.market]), 'dashboard-assistant'));
  const dashboard = node('div', undefined, 'dashboard');
  dashboard.append(training, rail);
  workspace.append(dashboard);
}

function renderLearningActivity() {
  const panel = node('section', undefined, 'panel stack');
  const history = node('details');
  const records = node('div', undefined, 'activity');
  history.append(node('summary', 'Learning activity'), records);
  const sources = node('details');
  sources.append(node('summary', 'Save market research'));
  const feedback = node('p');
  feedback.setAttribute('role', 'status');
  const research = node('form', undefined, 'stack');
  research.append(node('small', 'Save a public source you reviewed. Arena records when you saved it.'));
  const [marketLabel, market] = select('Research market', [['stocks', 'Stocks and ETFs'], ['gold', 'Gold'], ['bitcoin', 'Bitcoin']],
    activeProfile().market);
  market.setAttribute('aria-label', 'Research market');
  const title = node('input');
  title.required = true;
  title.maxLength = 100;
  const titleLabel = node('label', 'Source title', 'field');
  titleLabel.append(title);
  const url = node('input');
  url.type = 'url';
  url.maxLength = 1000;
  url.required = true;
  const urlLabel = node('label', 'Public HTTPS link', 'field');
  urlLabel.append(url);
  const saveSource = node('button', 'Save research source');
  saveSource.type = 'submit';
  research.append(marketLabel, titleLabel, urlLabel, saveSource);
  sources.append(research, feedback);
  panel.append(history, sources);

  function paint() {
    const activity = activeProfile().state.learning.activity;
    records.replaceChildren(node('h3', 'Recent profile activity'));
    if (!activity.length) records.append(node('p', 'Your first saved learning decision or research source will appear here.'));
    for (const item of activity.slice(-8).reverse()) {
      const row = node('article', undefined, 'record');
      const time = node('time', new Date(item.at).toLocaleString());
      time.dateTime = item.at;
      let summary;
      if (item.type === 'research') {
        summary = link(item.title, item.url, 'research-link');
        summary.target = '_blank';
        summary.rel = 'noopener noreferrer';
        row.append(summary, time, node('small', marketNames[item.market] + ' research'));
      } else {
        const label = item.type === 'academy' ? marketNames[item.market] + ' · ' + lessons[item.chapter] + ' · ' + (item.correct ? 'Correct answer' : 'Retry needed') :
          item.type === 'practice' ? item.drill + ' · ' + (item.correct ? 'Correct practice decision' : 'Missed practice decision') :
          item.type === 'studio' ? marketNames[item.market] + ' · Paper ' + item.action :
          item.type === 'pressure' ? 'Decision reflection · ' + item.feeling : 'Check-in · ' + item.feeling;
        row.append(node('strong', label), time);
      }
      records.append(row);
    }
  }

  async function save(event, control, status) {
    control.disabled = true;
    let recorded = false;
    try {
      const ok = await updateProfile(profile => { recorded = recordActivity(profile.state.learning, event); });
      if (!ok) return;
      feedback.textContent = recorded ? status : 'Enter a title and a public HTTPS link.';
      if (recorded) paint();
    } finally {
      control.disabled = false;
    }
  }

  research.onsubmit = async event => {
    event.preventDefault();
    await save({ type: 'research', market: market.value, title: title.value, url: url.value }, saveSource, 'Research source saved.');
  };
  workspace.append(panel);
  paint();
}

function renderAcademy() {
  const state = activeProfile().state;
  const [, page, target, mode, skill] = location.hash.split('/');

  if (!page) {
    const title = workspace.querySelector('h1');
    const row = node('div', undefined, 'academy-heading');
    title.replaceWith(row);
    row.append(node('span','Academy'), link('Learn About ASUE', 'https://asue.whoiskingdarius.com/asue/#learn'));
  }
  if (Object.hasOwn(STUDY_SECTIONS, page)) {
    if (guest) workspace.append(node('p', 'Guest study stays in this tab. Create a local profile before closing it to keep your library.', 'notice'),
      link('Create or switch profile', '#entrance'));
    workspace.append(renderStudySection(page, target, () => activeProfile().study,
      update => updateProfile(profile => update(profile.study))));
    return;
  }
  const tracks = [
    ['gold', 'Gold', 'XAU/USD · Precious Metals'],
    ['bitcoin', 'Cryptocurrency', 'Bitcoin · Digital Assets'],
    ['stocks', 'Stocks & ETFs', 'Equities and exchange-traded funds']
  ];
  if (tracks.some(([id])=>id===page)) {
    const nav = node('div', undefined, 'actions academy-track-nav');
    nav.append(link('← Academy', '#academy'));
    for (const [id, title] of tracks) {
      const tab = link(title, '#academy/' + id);
      if (id === page) tab.setAttribute('aria-current', 'page');
      nav.append(tab);
    }
    workspace.append(nav);
    const reinforce = mode === 'reinforce' && /^[0-6]$/.test(target ?? '');
    const focus = reinforce ? DRILLS.find(drill => encodeURIComponent(drill) === skill && lessonChapter(drill) === Number(target)) : undefined;
    renderTraining('academy', page, target, focus, { reinforce });
    return;
  }

  const intro = node('section', undefined, 'academy-welcome');
  intro.append(node('h1', 'Knowledge before capital.'),
    ambientReflection(activeProfile().study.customReflections),
    node('p', 'Explore the markets. Develop your understanding. Move with intention.'));
  const growth = academyGrowth(state.learning);
  intro.append(node('small', growth.level + ' · ' + growth.days + ' Academy days logged'));
  const journeys = node('section', undefined, 'academy-journeys');
  journeys.append(node('h2', 'Market Journeys'));
  const grid = node('div', undefined, 'academy-track-grid');
  for (const [id, title, detail] of tracks) {
    const card = link('', '#academy/' + id, 'panel academy-track-card');
    const photo = node('span', undefined, 'academy-track-art market-art-' + id);
    photo.setAttribute('aria-hidden', 'true');
    card.append(photo, node('h3', title), node('p', detail));
    {
      const progress = progressFor(state, id);
      const started = progress.count > 0 || Object.keys(state.learning?.evidence[id] ?? {}).length > 0;
      card.append(node('small', progress.count + ' of 7 lessons complete'),
        node('span', progress.count === 7 ? 'Review Journey' : started ? 'Continue Journey' : 'Begin Journey', 'academy-track-action'));
    }
    grid.append(card);
  }
  journeys.append(grid);
  const directory = academyDirectory();
  workspace.append(intro, journeys, directory);
  directory.append(graduateWidget(state, tracks));
}

function graduateWidget(state, tracks) {
  const widget = node('section', undefined, 'panel graduate-widget');
  const header = node('div', undefined, 'graduate-header');
  header.append(node('small', 'Progress report'), node('h2', 'Graduate Development'));
  const markets = node('div', undefined, 'graduate-markets');
  for (const [id, title] of tracks) {
    const { count } = progressFor(state, id);
    const entry = link('', '#academy/' + id, 'graduate-market');
    const bar = node('span', undefined, 'graduate-bar');
    bar.setAttribute('aria-hidden', 'true');
    const fill = node('span');
    fill.style.width = (count / 7 * 100) + '%';
    bar.append(fill);
    entry.append(node('strong', title), node('small', count + '/7'), bar);
    entry.setAttribute('aria-label', 'Explore ' + title + ' journey, ' + count + ' of 7 lessons complete');
    entry.append(node('span','→','graduate-arrow'));
    markets.append(entry);
  }
  widget.append(header, markets);
  const reports = [...state.learning.daily].reverse();
  if (!reports.length) {
    widget.append(node('small', 'No Academy reports yet.'));
    return widget;
  }
  const picker = node('select');
  picker.setAttribute('aria-label', 'Academy reports');
  for (const report of reports) {
    const date = new Date(report.day + 'T12:00:00').toLocaleDateString('en-US',
      { month: 'short', day: 'numeric', year: 'numeric' });
    picker.add(new Option((report === reports[0] ? 'Latest · ' : '') + date, report.day));
  }
  const summary = node('div', undefined, 'graduate-summary');
  summary.setAttribute('aria-live','polite');
  function showReport() {
    const report = reports[picker.selectedIndex];
    summary.replaceChildren(
      node('strong', marketNames[report.market] + ' · ' + lessons[report.chapter]),
      node('small', report.independent + ' of ' + (report.total ?? 3) + ' correct on the first try without hints'),
      link('Review lesson →', '#' + lessonRoute(report.market, report.chapter), 'button graduate-lesson'));
  }
  widget.append(picker, summary);
  picker.onchange = showReport;
  showReport();
  return widget;
}

function renderPractice() {
  const state = activeProfile().state;
  const [, mode, target, setup] = location.hash.split('/');
  if (mode === 'retry') {
    const session = state.history.find(record => encodeURIComponent(record.id) === target);
    const round = session?.review?.find(entry => String(entry.round) === setup);
    if (canRetry(round, session?.focus)) {
      workspace.append(node('p', 'Replay the original setup. This retry is unscored.'));
      renderTraining('practice', undefined, undefined, undefined, {
        retry: { focus: session.focus, seed: round.seed, round: round.round, sessionId: session.id }
      });
    } else {
      workspace.append(node('p', 'This setup is unavailable for retry.'), link('Back to Performance', '#performance'));
    }
    return;
  }
  const report = location.hash === '#practice/daily' && state.learning.daily.find(item => item.day === academyDay());
  const focus = report ? reinforcementDrills[report.chapter] :
    mode === 'focus' ? DRILLS.find(drill => encodeURIComponent(drill) === target) : undefined;
  const panel = node('section', undefined, 'panel practice-note');
  panel.append(node('p', 'Read 10 simulated charts. Your results go to Performance when you finish.'));
  if (state.draft?.session.results.length) panel.append(node('small',
    'Continuing your session · ' + state.draft.session.results.length + ' of 10 answered.'));
  if (focus && !report) panel.append(node('p', 'Academy reinforcement · ' + focus +
    (state.draft?.session.results.length && state.draft.focus !== focus ? ' · Finish your saved session to start this drill.' : '')));
  if (report) {
    panel.append(node('p', 'Today’s reinforcement · ' + focus + (state.draft?.session.results.length && state.draft.focus !== focus ? ' · Finish your saved draft or select this drill when ready.' : '')));
    const symbol = report.market === 'bitcoin' ? 'COINBASE:BTCUSD' : report.market==='stocks'?'AMEX:SPY':'OANDA:XAUUSD';
    const marketChart = link('Open ' + marketNames[report.market] + ' market chart on TradingView', 'https://www.tradingview.com/chart/?symbol=' + encodeURIComponent(symbol));
    marketChart.target = '_blank';
    marketChart.rel = 'noopener noreferrer';
    panel.append(marketChart, node('p', marketObservation[report.chapter]),
      node('small', 'Quote timing depends on the feed. Scored drills use synthetic data.'));
  }
  workspace.append(panel);
  renderTraining('practice', undefined, undefined, focus);
}

function renderPerformance() {
  const state = activeProfile().state;
  const metrics = node('section', undefined, 'metrics');
  metrics.append(metric('Recorded sessions', String(state.sessions), state.history.length + ' with saved details'),
    metric('Lifetime drill accuracy', chartAccuracy(state), state.correct + ' / ' + state.rounds + ' recorded decisions, including saved draft answers'),
    metric('Experience', state.xp + ' XP', state.dayStreak + '-day streak · Best combo ×' + state.bestCombo));
  const skills = node('section', undefined, 'panel activity');
  skills.append(node('h2', 'Accuracy by drill'));
  for (const [name, score] of Object.entries(state.skills)) {
    if (!score.rounds) continue;
    const row = node('article', undefined, 'record');
    row.append(node('strong', name), node('span', Math.round(100 * score.correct / score.rounds) + '%'),
      node('small', score.correct + ' / ' + score.rounds + ' correct · ' + score.rCount + ' scored trade decisions'));
    skills.append(row);
  }
  if (skills.children.length === 1) skills.append(node('p', 'No scored drills recorded yet.'));
  const recentSession = state.history.at(-1);
  if (recentSession) workspace.append(workspaceGuide(
    'Your most recent ' + recentSession.focus + ' session was ' + recentSession.correct + ' of ' + recentSession.rounds +
    ' correct. Review the evidence behind one of those decisions before your next session.', '#practice', 'Open Free Practice').panel);
  workspace.append(node('p', 'Results from simulated Free Practice sessions.'), metrics, recent(state, true), skills);
}

function render(focus = false) {
  const page = route();
  const profile = activeProfile();
  const release = document.querySelector('.release');
  release.textContent = page !== 'entrance' && profile ? academyGrowth(profile.state.learning).level : 'V2 · Release 2';
  navigation.hidden = page === 'entrance' || (!guest && !store.book.active);
  syncNavigation();
  for (const anchor of navigation.querySelectorAll('a')) {
    if (anchor.hash === '#' + page) anchor.setAttribute('aria-current', 'page');
    else anchor.removeAttribute('aria-current');
  }
  workspace.replaceChildren();
  if (page !== 'entrance') workspace.append(node('h1', navigation.querySelector('[href="#' + page + '"]').textContent));
  if (message) {
    const notice = node('p', message, 'notice');
    notice.setAttribute('role', 'status');
    workspace.append(notice);
    message = '';
  }
  if (page === 'entrance') renderEntrance();
  if (page === 'settings') {
    if (navigation.hidden) workspace.append(link('Back to entrance', '#entrance'));
    renderSettings();
    if (guest || store.book.active) renderLearningActivity();
  }
  if (page === 'home') renderHome();
  if (page === 'journal') mountJournal('journal', workspace);
  if (page === 'academy') renderAcademy();
  if (page === 'practice') renderPractice();
  if (page === 'studio') {
    const selected = location.hash.split('/')[1];
    const market = ['gold', 'stocks'].includes(selected) ? selected : activeProfile().market;
    const report = profile.state.learning.daily.find(item => item.day === academyDay());
    const guide = workspaceGuide(report ? marketObservation[report.chapter] :
      'Use revealed candles to identify a setup. Define what would invalidate it before placing a paper order.',
      '#practice', 'Practice a chart decision');
    const recordDecision = (profile, command, market) => {
      recordPaperDecision(profile.state, command);
      recordActivity(profile.state.learning, { type: 'studio', market, action: command.type === 'entry' ? command.side : command.type });
    };
    const announce = command => {
      const replies = {
        entry: 'Your paper entry is queued. Advance the replay to see whether it fills.',
        exit: 'Your paper exit is queued. Advance the replay to review the result.',
        cancel: 'You canceled the pending paper order. Check whether your original setup still holds.'
      };
      if (replies[command?.type]) guide.message.textContent = replies[command.type];
    };
    renderStudio(workspace, market, guest ? 'guest' : store.book.active,
      async (command, market) => { if (await updateProfile(profile => recordDecision(profile, command, market))) announce(command); },
      {
        get: market => activeProfile().portfolio[market],
        save: async (market, run, checkpoint, paper, command) => {
          const saved = await updateProfile(profile => {
            savePortfolioWeek(profile.portfolio[market], run, checkpoint, paper);
            if (command) recordDecision(profile, command, market);
          });
          if (saved) announce(command);
          return saved;
        }
      });
  }
  if (page === 'portfolio') renderPortfolioLab(workspace, () => activeProfile().portfolio,
    update => updateProfile(profile => update(profile.portfolio)));
  if (page === 'performance') renderPerformance();
  status();
  if (focus) (workspace.querySelector('.record-selected') ?? workspace).focus();
  if (phoneLayout.matches && !navigation.hidden) {
    const strip = navigation.querySelector('.nav-items');
    const currentTab = strip.querySelector('[aria-current="page"]');
    if (currentTab && currentTab.offsetLeft + currentTab.offsetWidth > strip.offsetLeft + strip.scrollLeft + strip.clientWidth) {
      strip.scrollLeft = currentTab.offsetLeft - strip.offsetLeft;
    } else if (currentTab && currentTab.offsetLeft < strip.offsetLeft + strip.scrollLeft) {
      strip.scrollLeft = currentTab.offsetLeft - strip.offsetLeft;
    }
  }
}

document.querySelector('.skip').addEventListener('click', event => {
  event.preventDefault();
  workspace.focus();
});
window.addEventListener('hashchange', async () => { await store.flush(); render(true); });
render();
