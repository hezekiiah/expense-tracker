// State, saving, and cutoff (period) helpers. No dependencies.
const KEY = 'expense-tracker-v1';

export const COLOR_NAMES = ['blue', 'purple', 'teal', 'green', 'orange', 'pink', 'red', 'gold'];
export const uid = () => Math.random().toString(36).slice(2, 9);
export const num = (v) => parseFloat(String(v == null ? '' : v).replace(/,/g, '')) || 0;
export const peso = (n) => (n < 0 ? '−' : '') + '₱' + Math.abs(Math.round(n)).toLocaleString('en-US');

export function defaults() {
  return {
    v: 1, updatedAt: 0, dark: false,
    split: { needs: 50, wants: 20, savings: 20, tithe: 10 },
    lastSalary: { '15': 20000, '30': 20000 },
    salary: {}, // per cutoff key -> number
    cats: [
      { n: 'Groceries', b: 'n', limit: 2000 }, { n: 'Food', b: 'w', limit: 1000 }, { n: 'Transport', b: 'n', limit: 500 },
      { n: 'Load', b: 'n', limit: 300 }, { n: 'Subscriptions', b: 'w', limit: 180 }, { n: 'Shopping', b: 'w', limit: 800 }, { n: 'Bills', b: 'n', limit: 0 }
    ],
    pays: ['Mari Bank', 'Cash', 'GCash', 'Maya', 'Card'],
    // kind: t = tithes (% of salary), n = fixed need, s = savings / set aside; ask = amount typed each cutoff
    lines: [
      { id: 'sav15', n: 'Savings', cut: '15', kind: 's', amt: 0, ask: true },
      { id: 'tithe15', n: 'Tithes', cut: '15', kind: 't', amt: 0, ask: false },
      { id: 'baon15', n: 'Baon / Transpo / Laundry', cut: '15', kind: 'n', amt: 3000, ask: false },
      { id: 'tithe30', n: 'Tithes', cut: '30', kind: 't', amt: 0, ask: false },
      { id: 'sav30', n: 'Savings', cut: '30', kind: 's', amt: 0, ask: true },
      { id: 'baon30', n: 'Baon / Transpo / Laundry', cut: '30', kind: 'n', amt: 3000, ask: false },
      { id: 'rent', n: 'Rent', cut: '30', kind: 'n', amt: 8000, ask: false }
    ],
    // Sample cards. Replace them in the Debts tab with your own.
    debts: [
      { id: 'sa', n: 'Sample Card A', type: 'card', color: 'blue', cut: '15', bal: 10000, due: 18, min: 500, plan: 500 },
      { id: 'sb', n: 'Sample PayLater', type: 'paylater', color: 'purple', cut: '15', bal: 2000, due: 20, min: null, plan: 2000 },
      { id: 'sc', n: 'Sample Card B', type: 'card', color: 'teal', cut: '30', bal: 15000, due: 5, min: 800, plan: null }
    ],
    inst: [
      { id: 'i1', n: 'Sample installment', color: 'orange', cut: '30', due: 5, months: 6, paid: 2, monthly: 1500 }
    ],
    personal: [],
    paid: {},   // cutoff key -> { lineOrDebtId: amountAppliedToBalance (0 for plain lines) }
    ov: {},     // cutoff key -> { lineId: typed amount }
    exp: [],    // { id, pk, cat, note, amt, pay, date }
    debtHist: {} // 'YYYY-MM' -> total debt
  };
}

export let state = load();
const listeners = new Set();
export const onChange = (fn) => listeners.add(fn);
let pushHook = null;
export const setPushHook = (fn) => { pushHook = fn; };

// Fills in fields that older saved data does not have yet.
function normalize(s) {
  (s.debts || []).forEach((d, k) => { if (!d.type) d.type = 'card'; if (!d.color) d.color = COLOR_NAMES[k % COLOR_NAMES.length]; });
  (s.inst || []).forEach((i) => { if (!i.cut) i.cut = '30'; if (!i.due) i.due = 1; if (i.card == null) i.card = ''; if (!i.color) i.color = 'orange'; });
  return s;
}
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v) return normalize(Object.assign(defaults(), s)); } catch (e) { /* first run */ }
  return defaults();
}
export function replaceState(next, silent) {
  state = normalize(Object.assign(defaults(), next));
  localStorage.setItem(KEY, JSON.stringify(state));
  if (!silent) listeners.forEach((f) => f());
}
export function save() {
  state.updatedAt = Date.now();
  localStorage.setItem(KEY, JSON.stringify(state));
  if (pushHook) pushHook(state);
}

// ---------- dates and cutoffs ----------
const pad = (n) => String(n).padStart(2, '0');
const lastDay = (y, m) => new Date(y, m + 1, 0).getDate();
const startOf = (type, y, m) => new Date(y, m, type === '15' ? 15 : Math.min(30, lastDay(y, m)));
const DAY = 864e5;
export const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const fmtDay = (d) => MON[d.getMonth()] + ' ' + d.getDate();

export function today() {
  const q = new URLSearchParams(location.search).get('today');
  const d = q ? new Date(q + 'T12:00:00') : new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function makePeriod(type, y, m) {
  const d = new Date(y, m, 1); y = d.getFullYear(); m = d.getMonth();
  const start = startOf(type, y, m);
  const end = type === '15' ? startOf('30', y, m) : startOf('15', y, m + 1);
  return { key: y + '-' + pad(m + 1) + '-' + type, type, y, m, start, end, label: fmtDay(start) + ' to ' + fmtDay(new Date(end - DAY)) };
}
export function currentPeriod(t) {
  const y = t.getFullYear(), m = t.getMonth();
  if (t >= startOf('30', y, m)) return makePeriod('30', y, m);
  if (t >= startOf('15', y, m)) return makePeriod('15', y, m);
  return makePeriod('30', y, m - 1);
}
export function periodForType(type, t) {
  const cur = currentPeriod(t);
  if (cur.type === type) return cur;
  return type === '15' ? makePeriod('15', cur.y, cur.m + 1) : makePeriod('30', cur.y, cur.m);
}
export const prevPeriod = (p) => (p.type === '30' ? makePeriod('15', p.y, p.m) : makePeriod('30', p.y, p.m - 1));

// Which cutoff to open by default, by the day of the month:
// the 15th itself -> 15th; the 16th up to the 30th -> 30th; the 31st up to the 14th -> the next 15th.
export function defaultCut(t) {
  const d = t.getDate();
  return d >= 16 && d <= Math.min(30, lastDay(t.getFullYear(), t.getMonth())) ? '30' : '15';
}
export function dueDate(debt, p) {
  if (p.type === '15') return new Date(p.y, p.m, debt.due);
  const d = debt.due >= 15 ? new Date(p.y, p.m, Math.min(debt.due, lastDay(p.y, p.m))) : new Date(p.y, p.m + 1, debt.due);
  return d;
}
export const daysBetween = (a, b) => Math.round((a - b) / DAY);

// ---------- money for one cutoff ----------
export function salaryOf(p) {
  const v = state.salary[p.key];
  return v != null ? v : state.lastSalary[p.type];
}
export function lineAmt(l, p) {
  if (l.kind === 't') return salaryOf(p) * state.split.tithe / 100;
  if (l.ask) { const o = (state.ov[p.key] || {})[l.id]; return o != null ? o : l.amt; }
  return l.amt;
}
export const isPaid = (p, id) => !!(state.paid[p.key] && state.paid[p.key][id] !== undefined);

export function calc(p) {
  const salary = salaryOf(p);
  const lines = state.lines.filter((l) => l.cut === p.type || l.cut === 'both').map((l) => ({ id: l.id, n: l.n, a: lineAmt(l, p), k: l.kind, ask: l.ask }));
  const debts = state.debts.filter((d) => d.cut === p.type && d.plan != null && d.plan > 0)
    .map((d) => ({ id: d.id, n: d.n, a: d.plan, k: 'd', color: d.color, min: Math.min(d.plan, d.min || 0), due: dueDate(d, p) }));
  // an installment stays on the sheet for the cutoff where you ticked its last month
  const inst = state.inst.filter((i) => !linkOf(i) && i.cut === p.type && (i.paid < i.months || isPaid(p, i.id)))
    .map((i) => ({ id: i.id, n: i.n, a: i.monthly, k: 'i', color: i.color, due: dueDate(i, p) }));
  const all = lines.concat(debts, inst);
  const sum = (a, f) => a.reduce((t, x) => t + f(x), 0);
  const sk = (k) => sum(all.filter((x) => x.k === k), (x) => x.a);
  const bucket = (c) => (state.cats.find((x) => x.n === c) || {}).b || 'w';
  const ex = state.exp.filter((e) => e.pk === p.key && e.pay !== 'Card');
  const nE = sum(ex.filter((e) => bucket(e.cat) === 'n'), (e) => e.amt), wE = sum(ex.filter((e) => bucket(e.cat) !== 'n'), (e) => e.amt);
  const minPart = sum(debts, (x) => x.min), planSum = sk('d');
  const needs = sk('n') + minPart + sk('i') + nE, wants = wE, sd = planSum - minPart + sk('s'), tithe = sk('t');
  const total = sum(all, (x) => x.a);
  return { salary, lines, debts, inst, instSum: sk('i'), all, planSum, tithe, needs, wants, sd, total, ex, logged: nE + wE, avail: salary - total, rem: salary - total - nE - wE };
}

// An installment charged to a card is paid through that card. The month now on the card's balance is already in that balance.
export const linkOf = (i) => (i.card ? state.debts.find((d) => d.id === i.card) || null : null);
export const instLeft = () => state.inst.reduce((t, i) => t + Math.max(i.months - i.paid - (linkOf(i) ? 1 : 0), 0) * i.monthly, 0);
export const cardsLeft = (type) => state.debts.filter((d) => d.type === type).reduce((t, d) => t + d.bal, 0);
export function totalDebt() { return cardsLeft('card') + cardsLeft('paylater') + instLeft(); }
export function recordDebtHistory(t) {
  const k = t.getFullYear() + '-' + pad(t.getMonth() + 1);
  const v = Math.round(totalDebt());
  if (state.debtHist[k] !== v) { state.debtHist[k] = v; save(); }
}

// tick a debt paid / unpaid and move its balance (decision: a paid tick lowers the balance)
export function togglePaid(p, id) {
  const rec = state.paid[p.key] || (state.paid[p.key] = {});
  const debt = state.debts.find((d) => d.id === id), inst = state.inst.find((i) => i.id === id);
  if (rec[id] !== undefined) {
    if (debt) Object.keys(rec).filter((k) => k.indexOf('_l:' + id + ':') === 0).forEach((k) => { const li = state.inst.find((x) => x.id === k.split(':')[2]); if (li) li.paid = Math.max(li.paid - 1, 0); delete rec[k]; });
    if (debt) debt.bal += rec[id];
    if (inst) inst.paid = Math.max(inst.paid - 1, 0);
    delete rec[id];
  } else if (debt) {
    const applied = Math.min(debt.plan || 0, debt.bal);
    debt.bal -= applied; rec[id] = applied;
    state.inst.filter((i) => i.card === id && i.paid < i.months).forEach((i) => { i.paid++; rec['_l:' + id + ':' + i.id] = 1; });
  } else if (inst) {
    inst.paid = Math.min(inst.paid + 1, inst.months); rec[id] = 1;
  } else rec[id] = 0;
  save();
}
