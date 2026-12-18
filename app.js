import * as S from './store.js';
import * as Cloud from './sync.js';

const { num, peso: F, uid, calc, today, currentPeriod, periodForType, prevPeriod, dueDate, daysBetween, isPaid, salaryOf, lineAmt, fmtDay, MON } = S;
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sum = (a, f) => a.reduce((t, x) => t + f(x), 0);
const COLORS = { blue: '#5B6CF0', purple: '#A97BEA', teal: '#2FA8A0', green: '#3DA35D', orange: '#E58A4E', pink: '#E0629A', red: '#D2503F', gold: '#D9A21B' };
const hex = (name) => COLORS[name] || COLORS.blue;
const dotOf = (name) => `<i class="dot" style="background:${hex(name)}"></i>`;
// the cutoff you have already finished (not the one you are working on) counts as done
const doneCut = () => { const t = today(), cur = currentPeriod(t).type; return S.defaultCut(t) !== cur ? cur : null; };
const money = (n) => (n ? Math.round(n).toLocaleString('en-US') : '');

const ui = { tab: 'home', view: null, cut: S.defaultCut(today()), dtab: '15', dsec: 'cards', cat: 'Food', pay: 'Mari Bank', amt: '', note: '', mode: localStorage.getItem('et-mode') || '' };
const P = () => periodForType(ui.cut, today());

const IC = {
  home: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  sheet: '<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h9"/>',
  debts: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
  budget: '<path d="M21 12A9 9 0 1 1 12 3v9z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  moon: '<path d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'
};
const svg = (n, s = 24, w = 2) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]}</svg>`;
const CHECK = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg>';

function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2400); }
const bucketOf = (cat) => (S.state.cats.find((c) => c.n === cat) || {}).b || 'w';

// ---------- status of one debt in its cutoff ----------
function debtStatus(d, p) {
  if (isPaid(p, d.id)) return ['Paid', 'p-ok', 99];
  const x = daysBetween(dueDate(d, p), today());
  if (x < 0) return ['Overdue ' + -x + 'd', 'p-bad', x];
  if (x === 0) return ['Due today', 'p-warn', 0];
  if (x <= 3) return ['Due in ' + x + 'd', 'p-warn', x];
  return ['Due in ' + x + 'd', 'p-mu', x];
}

// ---------- screens ----------
function cutBar(p) {
  const t = today(), cur = currentPeriod(t);
  const note = cur.key === p.key ? Math.max(daysBetween(p.end, t), 1) + ' days left' : 'starts in ' + Math.max(daysBetween(p.start, t), 0) + ' days';
  return `<div class="cutw"><div class="seg"><button data-a="cut" data-v="15" class="${ui.cut === '15' ? 'on' : ''}">15th cutoff</button><button data-a="cut" data-v="30" class="${ui.cut === '30' ? 'on' : ''}">30th cutoff</button></div><div class="mu sm cr">${p.label} · ${note}</div></div>`;
}

function salaryInput(id, cls) {
  return `<span>₱</span><input id="${id}" class="${cls || ''}" inputmode="decimal" value="${money(salaryOf(P()))}" data-c="sal" aria-label="Salary for this cutoff">`;
}

function home(p, c) {
  const t = today(), cur = currentPeriod(t).key === p.key;
  const days = cur ? Math.max(daysBetween(p.end, t), 1) : Math.max(daysBetween(p.end, p.start), 1);
  const used = c.salary > 0 ? Math.round((c.salary - Math.max(c.rem, 0)) / c.salary * 100) : 0;
  const sp = S.state.split, tg = (pct) => c.salary * pct / 100;
  const tiles = [['Needs', 'cn', c.needs, tg(sp.needs)], ['Wants', 'cw', c.wants, tg(sp.wants)], ['Tithes', 'ct', c.tithe, tg(sp.tithe)], ['Savings and debt', 'cs', c.sd, tg(sp.savings)]].map((x) => {
    const r = x[3] > 0 ? Math.round(x[2] / x[3] * 100) : 0;
    return `<div class="e ${x[1]}"><div class="f" style="height:${Math.min(r, 100)}%"></div><div class="c"><h3>${x[0]}</h3><div class="nn"><b>${F(x[2])}</b><span>of ${F(x[3])} · ${x[1] === 'ct' ? 'set aside' : r + '%'}</span></div></div></div>`;
  }).join('');
  const done = doneCut();
  const dueItems = S.state.debts.filter((d) => d.cut !== done).map((d) => ({ d, amt: d.plan == null ? d.bal : d.plan, per: periodForType(d.cut, t) }))
    .concat(S.state.inst.filter((d) => !S.linkOf(d) && d.cut !== done).map((d) => ({ d, amt: d.monthly, per: periodForType(d.cut, t) })).filter((x) => x.d.paid < x.d.months || isPaid(x.per, x.d.id)));
  const soon = dueItems.map((x) => Object.assign(x, { st: debtStatus(x.d, x.per), dt: dueDate(x.d, x.per) }))
    .filter((x) => x.st[2] !== 99).sort((a, b) => a.dt - b.dt).slice(0, 6).map((x) => {
      const n = x.st[2], tone = n < 0 ? 'bad' : n === 0 ? 'warn' : '';
      return `<div class="soon ${tone}"><b>${dotOf(x.d.color)} ${esc(x.d.n)}</b><span>${n < 0 ? 'Overdue ' + -n + 'd' : n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : fmtDay(x.dt)} · ${F(x.amt)}</span></div>`;
    }).join('') || '<div class="mu sm">Nothing due. Nice.</div>';
  // left at end of each of the last cutoffs
  const per = []; let q = currentPeriod(t);
  for (let i = 0; i < 5; i++) { per.unshift(q); q = prevPeriod(q); }
  const items = per.filter((x, i) => i === per.length - 1 || S.state.salary[x.key] != null || S.state.exp.some((e) => e.pk === x.key)).map((x) => ({ x, left: Math.max(calc(x).rem, 0) }));
  const mx = Math.max.apply(null, items.map((i) => i.left).concat([1]));
  const bars = items.map((i, n) => `<div class="col"><div class="tr"><div class="bf ${n === items.length - 1 ? 'cur' : ''}" style="height:${Math.max(i.left / mx * 100, 6)}%"></div></div><b>${F(i.left)}</b>${fmtDay(i.x.start)}</div>`).join('');
  const recent = c.ex.slice(0, 4).map((e) => `<div class="rw"><div><div class="b">${esc(e.note)}</div><div class="mu sm">${esc(e.cat)} · ${esc(e.date)} · ${esc(e.pay)}</div></div><div class="b num">${F(e.amt)}</div></div>`).join('') || '<div class="rw"><div><div class="b">Nothing logged yet</div><div class="mu sm">Tap + to add one</div></div></div>';
  return `
  <div class="hero g5">
    <div class="row" style="align-items:flex-end"><div><div class="hm">Left to spend</div><div class="hbig ${c.rem < 0 ? 'neg' : ''}">${F(c.rem)}</div></div><div class="hr">of ${F(c.salary)}<b>${F(Math.max(c.rem, 0) / days)} a day, ${days} days</b></div></div>
    <div class="ht"><div class="hf" style="width:${Math.min(used, 100)}%"></div></div>
    <div class="hm sm mt">${used}% of this salary is spent or already planned</div>
    <div class="row mt" style="border-top:1px solid var(--htrack);padding-top:12px"><label class="hm" for="sal1">Salary for this cutoff<br>(tap the amount to edit)</label><div class="sal2" style="font-size:24px">${salaryInput('sal1', 'hin" style="font-size:24px;width:128px;text-align:right')}</div></div>
  </div>
  <div class="tiles g7">${tiles}</div>
  <div class="sec"><div class="h2">Due soon</div><div class="strip">${soon}</div></div>
  <div class="card g6"><div class="row"><div class="h2">Left at the end of each cutoff</div></div><div class="cols">${bars}</div></div>
  ${debtTrend()}
  <div class="sec"><div class="h2">Recent expenses</div><div class="card" style="padding-top:4px;padding-bottom:4px">${recent}</div></div>`;
}

function debtTrend() {
  const h = S.state.debtHist, keys = Object.keys(h).sort().slice(-6);
  const now = S.totalDebt();
  if (keys.length < 2) return `<div class="card g6"><div class="row"><div class="h2">Total debt</div></div><div class="big">${F(now)}</div><div class="mu sm">The trend line appears after your second month of use. Mark cards paid and this number goes down.</div></div>`;
  const v = keys.map((k) => h[k]), mn = Math.min.apply(null, v), mxv = Math.max.apply(null, v), rng = Math.max(mxv - mn, 1);
  const pts = v.map((x, i) => [16 + i * (270 / (v.length - 1)), 14 + (mxv - x) / rng * 66]);
  const line = pts.map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
  const area = 'M' + pts.map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' L') + ' L286,96 L16,96 Z';
  const lab = keys.map((k, i) => `<text x="${pts[i][0].toFixed(1)}" y="112" text-anchor="middle" class="axt">${MON[parseInt(k.slice(5), 10) - 1]}</text>`).join('');
  const d = v[0] - v[v.length - 1];
  return `<div class="card g6"><div class="row"><div class="h2">Total debt</div></div><div class="big">${F(now)}</div><div class="sm b" style="color:var(--${d >= 0 ? 'ok' : 'rd'})">${d >= 0 ? 'Down ' : 'Up '}${F(Math.abs(d))} since ${MON[parseInt(keys[0].slice(5), 10) - 1]}</div>
  <svg viewBox="0 0 300 116" width="100%" role="img" aria-label="Total debt over the last months, now ${F(now)}"><line x1="16" y1="14" x2="286" y2="14" class="gd"/><line x1="16" y1="47" x2="286" y2="47" class="gd"/><line x1="16" y1="80" x2="286" y2="80" class="gd"/><path d="${area}" class="ta"/><polyline points="${line}" class="tl"/><circle cx="286" cy="${pts[pts.length - 1][1].toFixed(1)}" r="4.5" class="dot2"/>${lab}</svg></div>`;
}

function sheet(p, c) {
  const inc = (id) => { const l = S.state.inst.filter((i) => i.card === id); return l.length ? ' · includes ' + l.map((i) => i.n).join(', ') : ''; };
  const rows = (items, ask) => items.map((x) => {
    const paid = isPaid(p, x.id), debt = S.state.debts.find((d) => d.id === x.id), ins = S.state.inst.find((d) => d.id === x.id); let sub = '', cls = '';
    if (x.k === 'd' || x.k === 'i') {
      const dx = daysBetween(x.due, today()), extra = x.k === 'i' ? ' · month ' + (paid ? ins.paid : ins.paid + 1) + ' of ' + ins.months : (debt.bal > x.a ? ' · partial of ' + F(debt.bal) : '') + inc(x.id);
      sub = paid ? 'Due ' + fmtDay(x.due) + ' · paid' + (x.k === 'i' ? extra : '') : (dx < 0 ? 'Overdue ' + -dx + ' days' : dx === 0 ? 'Due today' : dx === 1 ? 'Due tomorrow' : 'Due ' + fmtDay(x.due)) + extra;
      if (!paid && dx < 0) cls = 'd'; else if (!paid && dx === 0) cls = 'w';
    } else if (x.k === 't') sub = S.state.split.tithe + '% of salary' + (paid ? ' · paid' : '');
    else if (x.ask) sub = x.a > 0 ? (paid ? 'Set aside · paid' : 'Amount you set aside') : 'Type an amount';
    else sub = 'Every cutoff' + (paid ? ' · paid' : '');
    if (paid) cls = 'p';
    const amt = x.ask ? `<input inputmode="decimal" placeholder="0" aria-label="${esc(x.n)} amount" value="${money(x.a)}" data-c="ov" data-id="${x.id}">` : `<div class="a">${F(x.a)}</div>`;
    return `<div class="l ${cls}"><button class="k" data-a="tick" data-id="${x.id}" aria-label="${paid ? esc(x.n) + ' is paid, tap to undo' : 'Mark ' + esc(x.n) + ' as paid'}">${CHECK}</button><div class="m"><b>${x.color ? dotOf(x.color) + ' ' : ''}${esc(x.n)}</b><span>${sub}</span></div>${amt}</div>`;
  }).join('');
  const head = (n, dot, items, extra) => items.length ? `<div class="gh"><b><i class="dot ${dot}"></i>${n}</b><span>${F(sum(items, (x) => x.a))}${extra || ''}</span></div>` + rows(items) : '';
  const cards = c.debts.slice().sort((a, b) => a.due - b.due), insts = c.inst.slice().sort((a, b) => a.due - b.due);
  const cnt = c.all.filter((x) => x.a > 0), paidItems = cnt.filter((x) => isPaid(p, x.id)), paidSum = sum(paidItems, (x) => x.a);
  const noPlan = S.state.debts.filter((d) => d.cut === p.type && !(d.plan > 0)).length;
  return `
  <div class="hero">
    <div class="row" style="align-items:flex-end"><div><label class="hm" for="sal2">Actual salary</label><div class="sal2">${salaryInput('sal2', 'hin')}</div></div><div class="hr">Paid so far<b class="gr">${F(paidSum)}</b></div></div>
    <div class="ht"><div class="hf g" style="width:${c.total > 0 ? paidSum / c.total * 100 : 0}%"></div></div>
    <div class="row hm sm mt"><span>${paidItems.length} of ${cnt.length} lines paid</span><span>${F(sum(cnt, (x) => x.a) - paidSum)} still to pay</span></div>
  </div>
  <div class="rows">${head('Set aside', 'dp', c.lines.filter((x) => x.k === 't' || x.k === 's'))}${head('Living', 'dl', c.lines.filter((x) => x.k === 'n'))}${head('Cards and PayLater', 'dc', cards, ' · ' + cards.filter((x) => isPaid(p, x.id)).length + ' of ' + cards.length + ' paid')}${head('Installments', 'di', insts, ' · ' + insts.filter((x) => isPaid(p, x.id)).length + ' of ' + insts.length + ' paid')}</div>
  ${noPlan ? `<div class="card tint mu sm">${noPlan} card${noPlan > 1 ? 's' : ''} due this cutoff ${noPlan > 1 ? 'have' : 'has'} no amount set yet. Set it in Debts and it appears here.</div>` : ''}
  <div class="card"><div class="row"><span>Total planned</span><b class="num">${F(c.total)}</b></div><div class="rembox ${c.avail < 0 ? 'bad' : ''}"><span class="b">Remaining balance</span><span class="v">${F(c.avail)}</span></div></div>`;
}

function debts() {
  const t = today(), sec = ui.dsec, st = S.state, pers = sum(st.personal, (x) => x.amt);
  const top = `<div class="seg"><button data-a="dsec" data-v="cards" class="${sec === 'cards' ? 'on' : ''}">Cards and PayLater</button><button data-a="dsec" data-v="inst" class="${sec === 'inst' ? 'on' : ''}">Installments</button></div>`;
  const head = `<div class="card"><div class="h2">Total debt</div><div class="big">${F(S.totalDebt())}</div>
    <div class="lines" style="margin-top:8px"><div class="row"><span>Credit cards</span><span class="num">${F(S.cardsLeft('card'))}</span></div><div class="row"><span>PayLater</span><span class="num">${F(S.cardsLeft('paylater'))}</span></div><div class="row"><span>Installments</span><span class="num">${F(S.instLeft())}</span></div></div>${pers ? `<div class="mu sm mt">You also owe ${F(pers)} to people (listed at the bottom).</div>` : ''}</div>`;
  const persCard = `<div class="card"><div class="h2">Personal</div>${st.personal.map((x) => `<button class="item" data-a="editPers" data-id="${x.id}"><span><b>${esc(x.n)}</b><br><span class="mu sm">${esc(x.note || '')}</span></span><b class="num">${F(x.amt)}</b></button>`).join('')}<div class="mt"><button class="mini" data-a="addPers">+ Add</button></div></div>`;
  let body = '';
  if (sec === 'cards') {
    const tab = ui.dtab, p = periodForType(tab, t), list = st.debts.filter((d) => d.cut === tab).sort((a, b) => dueDate(a, p) - dueDate(b, p));
    const cutSeg = `<div class="seg"><button data-a="dtab" data-v="15" class="${tab === '15' ? 'on' : ''}">Paid on the 15th</button><button data-a="dtab" data-v="30" class="${tab === '30' ? 'on' : ''}">Paid on the 30th</button></div>`;
    const sumBox = `<div class="card"><div class="h2">${tab}th cutoff: cards and PayLater</div><div class="lines"><div class="row"><span>Balances</span><span class="num">${F(sum(list, (d) => d.bal))}</span></div><div class="row"><span>Minimums</span><span class="num">${F(sum(list, (d) => d.min || 0))}</span></div><div class="row tot"><span>You plan to pay</span><span class="num">${F(sum(list, (d) => d.plan || 0))}</span></div></div></div>`;
    body = cutSeg + sumBox + (list.map((d) => {
      const s2 = debtStatus(d, p), paid = isPaid(p, d.id);
      return `<div class="card g6 cc" style="--cc:${hex(d.color)}"><div class="row"><div><div class="b">${dotOf(d.color)} ${esc(d.n)}</div><div class="mu sm">${d.type === 'paylater' ? 'PayLater' : 'Credit card'} · Due ${fmtDay(dueDate(d, p))}${d.min ? ' · Min ' + F(d.min) : ''}</div>${st.inst.filter((i) => i.card === d.id).map((i) => `<div class="mu sm">Includes ${esc(i.n)}: ${F(i.monthly)} a month</div>`).join('')}</div><div class="ra"><div class="num b">${F(d.bal)}</div><span class="pill ${s2[1]}">${s2[0]}</span></div></div>
      <div class="row ft"><span class="${d.plan == null ? 'mu' : 'b'}">${d.plan == null ? 'Amount to pay: not set' : 'You pay ' + F(d.plan)}</span><span style="display:flex;gap:8px"><button class="mini" data-a="editDebt" data-id="${d.id}">Edit</button><button class="mini ${paid ? 'done' : ''}" data-a="tick" data-id="${d.id}" ${d.plan > 0 || paid ? '' : 'disabled title="Set an amount first"'}>${paid ? 'Paid ✓' : 'Mark paid'}</button></span></div></div>`;
    }).join('') || '<div class="card tint mu">Nothing here yet.</div>') + `<button class="mini" data-a="addDebt">+ Add a card or PayLater</button>`;
  } else {
    const live = st.inst.filter((i) => i.paid < i.months && !S.linkOf(i)), viaCard = sum(st.inst.filter((i) => i.paid < i.months && S.linkOf(i)), (i) => i.monthly), by = (c) => sum(live.filter((i) => i.cut === c), (i) => i.monthly);
    const sumBox = `<div class="card"><div class="h2">Installments</div><div class="lines"><div class="row"><span>Paid on the 15th</span><span class="num">${F(by('15'))} a month</span></div><div class="row"><span>Paid on the 30th</span><span class="num">${F(by('30'))} a month</span></div>${viaCard ? `<div class="row"><span>Billed through your cards</span><span class="num">${F(viaCard)} a month</span></div>` : ''}<div class="row tot"><span>Still to pay in total</span><span class="num">${F(S.instLeft())}</span></div></div></div>`;
    body = sumBox + (st.inst.slice().sort((a, b) => (a.cut + String(a.due).padStart(2, '0')).localeCompare(b.cut + String(b.due).padStart(2, '0'))).map((i) => {
      const lk = S.linkOf(i), p = periodForType(lk ? lk.cut : i.cut, t), paid = lk ? isPaid(p, lk.id) : isPaid(p, i.id), done = i.paid >= i.months && !paid, s2 = debtStatus(lk || i, p);
      return `<div class="card g6 cc" style="--cc:${hex(lk ? lk.color : i.color)}"><div class="row"><div><div class="b">${dotOf(lk ? lk.color : i.color)} ${esc(i.n)}</div><div class="mu sm">${lk ? 'Charged to ' + esc(lk.n) + ' · Due ' + fmtDay(dueDate(lk, p)) : 'Paid on the ' + i.cut + 'th · Due ' + fmtDay(dueDate(i, p))} · ${F(i.monthly)} a month</div></div><div class="ra"><div class="num b">${F(Math.max(i.months - i.paid, 0) * i.monthly)} left</div>${done ? '<span class="pill p-ok">Fully paid</span>' : `<span class="pill ${s2[1]}">${s2[0]}</span>`}</div></div>
      <div class="bar mt"><div class="fill" style="width:${i.months ? Math.min(i.paid / i.months, 1) * 100 : 0}%"></div></div><div class="mu sm mt">${i.paid} of ${i.months} months paid</div>
      <div class="row ft"><button class="mini" data-a="editInst" data-id="${i.id}">Edit</button>${done ? '' : lk ? `<span class="mu sm">Paid when you tick ${esc(lk.n)}</span>` : `<button class="mini ${paid ? 'done' : ''}" data-a="tick" data-id="${i.id}">${paid ? 'Paid this month ✓' : 'Mark this month paid'}</button>`}</div></div>`;
    }).join('') || '<div class="card tint mu">No installments yet.</div>') + `<button class="mini" data-a="addInst">+ Add an installment</button>`;
  }
  return top + head + body + persCard;
}

function add(p, c) {
  const cats = S.state.cats.map((x) => `<button class="chip ${ui.cat === x.n ? 'on' : ''}" data-a="cat" data-v="${esc(x.n)}">${esc(x.n)}</button>`).join('');
  const pays = S.state.pays.map((x) => `<button class="chip ${ui.pay === x ? 'on' : ''}" data-a="pay" data-v="${esc(x)}">${x === 'Card' ? 'Credit card' : esc(x)}</button>`).join('');
  const list = S.state.exp.filter((e) => e.pk === p.key).map((e) => `<div class="rw"><div><div class="b">${esc(e.note)}</div><div class="mu sm">${esc(e.cat)} · ${esc(e.date)} · ${esc(e.pay)}</div></div><div style="display:flex;align-items:center;gap:8px"><b class="num">${F(e.amt)}</b><button class="mini dng" data-a="delExp" data-id="${e.id}" aria-label="Delete ${esc(e.note)}">Delete</button></div></div>`).join('');
  return `<div class="card g8"><label class="h2" for="amt">Amount</label><div class="sal"><span class="cur">₱</span><input id="amt" inputmode="decimal" placeholder="0" value="${esc(ui.amt)}" data-c="amt"></div>
  <div class="h2 mt">Category</div><div class="wrap">${cats}</div><div class="mu sm mt">Counts as ${bucketOf(ui.cat) === 'n' ? 'a Need' : 'a Want'} in your budget.</div>
  <div class="h2 mt">Paid with</div><div class="wrap">${pays}</div><div class="mu sm mt">${ui.pay === 'Card' ? 'Charged to a card: your cash stays the same.' : 'Comes out of this cutoff’s money.'}</div>
  <label class="h2 mt" for="note" style="display:block">Note</label><div style="margin-top:8px"><input id="note" placeholder="What was it for?" value="${esc(ui.note)}" data-c="note"></div></div>
  <button class="btn g4" style="align-self:start" data-a="saveExp">Save expense</button>
  ${list ? `<div class="sec"><div class="h2">This cutoff</div><div class="card" style="padding-top:4px;padding-bottom:4px">${list}</div></div>` : ''}`;
}

function budget(p, c) {
  const sp = S.state.split, tg = (pct) => c.salary * pct / 100;
  const sv = [['Needs', c.needs, '#5B6CF0', sp.needs], ['Wants', c.wants, '#E58A4E', sp.wants], ['Tithes', c.tithe, '#A97BEA', sp.tithe], ['Savings and debt', c.sd, '#43B5DC', sp.savings]];
  const bk = [sv[2], sv[0], sv[1], sv[3]].map((k) => {
    const a = k[1], t = tg(k[3]); let tone = '', pc = 'p-ok', pt = 'On target';
    if (k[0] === 'Tithes') pt = 'On target';
    else if (k[0] === 'Savings and debt') { if (a >= t) pt = F(a - t) + ' above target'; else { pc = 'p-warn'; pt = 'Short by ' + F(t - a); } }
    else if (a > t) { tone = 'bad'; pc = 'p-bad'; pt = 'Over by ' + F(a - t); } else if (a >= 0.8 * t) { tone = 'warn'; pc = 'p-warn'; pt = 'Near limit'; } else pt = 'Under target';
    return `<div class="bk"><div class="row"><span class="b">${k[0]} <span class="mu">${k[3]}%</span></span><span class="pill ${pc}">${pt}</span></div><div class="bar mt"><div class="fill ${tone}" style="width:${t > 0 ? Math.min(a / t, 1) * 100 : 0}%"></div></div><div class="row mu sm mt"><span>${F(a)} of ${F(t)} target</span><span>${c.salary > 0 ? Math.round(a / c.salary * 100) : 0}% of salary</span></div></div>`;
  }).join('');
  const insight = c.planSum === 0 ? 'No card payments are planned for this cutoff yet. Set amounts in the Debts tab and this fills in.' : `Card and PayLater payments take ${Math.round(c.planSum / Math.max(c.salary, 1) * 100)}% of this salary. Your target for savings and debt is ${sp.savings}%, so the plan shows the gap instead of hiding it.`;
  const lims = S.state.cats.filter((l) => l.limit > 0).map((l) => {
    const spd = sum(c.ex.filter((e) => e.cat === l.n), (e) => e.amt), r = spd / l.limit;
    const tone = r >= 1 ? 'bad' : r >= 0.8 ? 'warn' : '', pc = r >= 1 ? 'p-bad' : r >= 0.8 ? 'p-warn' : 'p-ok', pt = r >= 1 ? 'Over limit' : r >= 0.8 ? 'Near limit' : 'OK';
    return `<div style="padding:6px 0"><div class="row"><span class="b">${esc(l.n)}</span><span class="pill ${pc}">${pt}</span></div><div class="bar mt"><div class="fill ${tone}" style="width:${Math.min(r, 1) * 100}%"></div></div><div class="mu sm mt">${F(spd)} of ${F(l.limit)} this cutoff</div></div>`;
  }).join('');
  const dBase = Math.max(c.salary, sum(sv, (x) => x[1]), 1); let acc = 0;
  const stops = sv.map((x) => { const a0 = acc; acc += x[1] / dBase * 100; return x[2] + ' ' + a0.toFixed(2) + '% ' + acc.toFixed(2) + '%'; }); stops.push('var(--chip) ' + acc.toFixed(2) + '% 100%');
  const pc2 = (v) => (c.salary > 0 ? Math.round(v / c.salary * 100) : 0) + '%', usedPct = pc2(sum(sv, (x) => x[1]));
  const leg = sv.map((x) => [x[0], x[2], x[1]]).concat([['Left', 'var(--chip)', c.rem]]).map((l) => `<div class="row"><span><i class="dot" style="background:${l[1]}"></i>${l[0]}</span><span class="num b">${F(l[2])} <span class="mu">${pc2(l[2])}</span></span></div>`).join('');
  const pm = Math.max.apply(null, sv.map((x) => x[1]).concat(sv.map((x) => tg(x[3]))).concat([1]));
  const cols = sv.map((x) => { const over = (x[0] === 'Needs' || x[0] === 'Wants') && x[1] > tg(x[3]); return `<div class="pcc"><div class="pc"><div class="pt" style="height:${tg(x[3]) / pm * 100}%"></div><div class="pa" style="height:${Math.max(x[1] / pm * 100, 1)}%;background:${over ? 'var(--rdf)' : x[2]}"></div></div><b>${F(x[1])}</b><span>${x[0] === 'Savings and debt' ? 'Sav. and debt' : x[0]}</span><span>target ${F(tg(x[3]))}</span></div>`; }).join('');
  return `
  <div class="card g12"><div class="row"><div><label class="h2" for="sal3">Salary for this cutoff</label><div class="mu sm mt">Type what you actually received. Every chart below updates.</div></div><div class="sal" style="margin-top:0;width:200px"><span class="cur">₱</span><input id="sal3" inputmode="decimal" value="${money(c.salary)}" data-c="sal"></div></div></div>
  <div class="card g7"><div class="h2">${sp.needs} / ${sp.wants} / ${sp.savings} / ${sp.tithe} on ${F(c.salary)}</div>${bk}</div>
  <div class="card tint g5"><div class="b">What this shows</div><div class="mt">${insight}</div></div>
  <div class="card g6"><div class="h2">Where this salary goes</div><div class="dn" role="img" aria-label="Donut chart: ${usedPct} of this salary is spent or planned" style="background:conic-gradient(${stops.join(',')})"><div class="dh"><b>${usedPct}</b><span>used</span></div></div><div class="lg">${leg}</div></div>
  <div class="card g6"><div class="h2">Actual vs target</div><div class="pcs">${cols}</div><div class="mu sm mt">Dashed bar is the target, solid bar is what you have so far. Solid turns red when a need or want goes over.</div></div>
  <div class="h2">Category limits</div><div class="card">${lims || '<div class="mu">No limits set. Add them in Settings.</div>'}</div>
  <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="mini" data-a="hist">History and reports</button><button class="mini" data-a="settings">Edit categories and limits</button></div>`;
}

function hist(p, c) {
  const t = today(); const per = []; let q = currentPeriod(t);
  for (let i = 0; i < 8; i++) { per.push(q); q = prevPeriod(q); }
  const rows = per.filter((x, i) => i === 0 || S.state.salary[x.key] != null || S.state.exp.some((e) => e.pk === x.key)).map((x) => { const k = calc(x); return `<div style="padding:6px 0"><div class="row"><span class="b">${fmtDay(x.start)}${x === per[0] ? ' (now)' : ''}</span><span class="mu sm">Salary ${F(k.salary)} · left ${F(k.rem)}</span></div><div class="bar mt"><div class="fill" style="width:${k.salary > 0 ? Math.max(0, Math.min((k.salary - k.rem) / k.salary, 1)) * 100 : 0}%"></div></div></div>`; }).join('');
  const byCat = []; S.state.cats.forEach((cat) => byCat.push([cat.n, sum(c.ex.filter((e) => e.cat === cat.n), (e) => e.amt)]));
  byCat.unshift(['Installments', c.instSum]); byCat.unshift(['Cards and PayLater', c.planSum]); sum(c.lines.filter((x) => x.k === 'n'), (x) => x.a) && byCat.splice(2, 0, ['Fixed needs (baon, rent)', sum(c.lines.filter((x) => x.k === 'n'), (x) => x.a)]);
  byCat.push(['Tithes', c.tithe]); const mx = Math.max.apply(null, byCat.map((r) => r[1]).concat([1]));
  const cat = byCat.filter((r) => r[1] > 0).map((r) => `<div style="padding:6px 0"><div class="row"><span>${esc(r[0])}</span><span class="num">${F(r[1])}</span></div><div class="bar mt"><div class="fill" style="width:${r[1] / mx * 100}%"></div></div></div>`).join('');
  return `<button class="mini" data-a="back" style="align-self:flex-start">Back</button>
  <div class="h2">Salary history</div><div class="card g6">${rows}<div class="mu sm mt">Bars show the share of salary spent or planned.</div></div>
  <div class="h2">${p.type}th cutoff by category</div><div class="card g6">${cat || '<div class="mu">Nothing yet.</div>'}</div>`;
}

function settings() {
  const sp = S.state.split, u = Cloud.getUser(), st = Cloud.getStatus();
  const acct = Cloud.cloudEnabled
    ? (u ? `<div class="row"><div><div class="b">${esc(u.displayName || 'Signed in')}</div><div class="mu sm">${esc(u.email || '')} · ${st === 'synced' ? 'synced' : st === 'syncing' ? 'syncing…' : st === 'error' ? 'sync problem, will retry' : ''}</div></div><button class="mini" data-a="signout">Sign out</button></div>`
      : `<div class="row"><div class="mu">Saved on this device only.</div><button class="mini" data-a="signin">Sign in to sync</button></div>`)
    : `<div class="mu">Cloud sync is not set up yet, so data is saved on this device only. See the README to turn it on.</div>`;
  const noti = 'Notification' in window ? `<button class="mini" data-a="notify">${Notification.permission === 'granted' ? 'Reminders are on' : 'Turn on due-date reminders'}</button>` : '';
  return `<button class="mini" data-a="back" style="align-self:flex-start">Back</button>
  <div class="card g6"><div class="h2">Account and sync</div><div class="mt">${acct}</div></div>
  <div class="card g6"><div class="h2">Budget split</div><button class="item" data-a="editSplit"><span class="b">${sp.needs} needs / ${sp.wants} wants / ${sp.savings} savings and debt / ${sp.tithe} tithes</span><span class="mu">Edit</span></button></div>
  <div class="card g6"><div class="h2">Categories and limits</div>${S.state.cats.map((c, i) => `<button class="item" data-a="editCat" data-id="${i}"><span><b>${esc(c.n)}</b> <span class="mu sm">${c.b === 'n' ? 'Need' : 'Want'}</span></span><span class="num">${c.limit ? F(c.limit) : 'no limit'}</span></button>`).join('')}<div class="mt"><button class="mini" data-a="addCat">+ Add category</button></div></div>
  <div class="card g6"><div class="h2">Fixed lines on the Sheet</div>${S.state.lines.map((l) => `<button class="item" data-a="editLine" data-id="${l.id}"><span><b>${esc(l.n)}</b> <span class="mu sm">${l.cut === 'both' ? 'Both cutoffs' : l.cut + 'th'} · ${l.kind === 't' ? 'tithes' : l.kind === 's' ? 'savings' : 'need'}</span></span><span class="num">${l.kind === 't' ? sp.tithe + '%' : l.ask ? 'typed each time' : F(l.amt)}</span></button>`).join('')}<div class="mt"><button class="mini" data-a="addLine">+ Add line</button></div></div>
  <div class="card g6"><div class="h2">Reminders and data</div><div class="wrap">${noti}<button class="mini" data-a="export">Download backup</button><button class="mini" data-a="import">Restore backup</button><button class="mini dng" data-a="reset">Erase everything</button></div><input type="file" id="file" accept="application/json" hidden></div>`;
}

// ---------- shell ----------
function gate() {
  return `<div class="gate"><h1>Budget Expense Tracker</h1><div class="mu">Sign in once and your data follows you to your phone, iPad and laptop.</div><button class="btn" data-a="signin">Sign in with Google</button><button class="btn sec2" data-a="local">Use on this device only</button><div class="mu sm">You can sign in later from Settings.</div></div>`;
}

function render() {
  const app = $('#app'), keep = app.querySelector('.scr'), top = keep ? keep.scrollTop : 0;
  app.dataset.theme = document.body.dataset.theme = S.state.dark ? 'dark' : 'light';
  document.querySelector('meta[name=theme-color]').content = S.state.dark ? '#0F1120' : '#151833';
  if (Cloud.cloudEnabled && !Cloud.getUser() && ui.mode !== 'local') { if (Cloud.getStatus() === 'local') return; app.innerHTML = gate(); return; }
  S.recordDebtHistory(today());
  const p = P(), c = calc(p), t = today();
  const names = { home: ['Hi, ' + fmtDay(t), t.toLocaleDateString('en-US', { weekday: 'long' })], sheet: ['Cutoff sheet', 'Tick each line as you pay it'], debts: ['Debts and credit', 'Due dates and payments'], add: ['Add expense', 'Saves to the ' + ui.cut + 'th cutoff'], budget: ['Budget', S.state.split.needs + ' / ' + S.state.split.wants + ' / ' + S.state.split.savings + ' / ' + S.state.split.tithe + ' rule'] };
  let [title, sub] = names[ui.tab];
  if (ui.view === 'hist') [title, sub] = ['History', 'Salary and spending over time'];
  if (ui.view === 'settings') [title, sub] = ['Settings', 'Budget, categories and sync'];
  const showCut = !ui.view && ui.tab !== 'debts';
  let body = '';
  if (ui.view === 'hist') body = hist(p, c); else if (ui.view === 'settings') body = settings();
  else body = { home, sheet, debts, add, budget }[ui.tab](p, c);
  const tb = (id, label) => `<button class="${ui.tab === id && !ui.view ? 'on' : ''}" data-a="tab" data-v="${id}">${svg(id)}${label}</button>`;
  app.innerHTML = `<div class="main"><div class="hd"><div><h1>${title}</h1><div class="mu sm">${sub}</div></div><div style="display:flex;gap:8px"><button class="ic" data-a="settings" aria-label="Settings">${svg('gear', 22)}</button><button class="ic" data-a="dark" aria-label="Switch between light and dark mode">${svg(S.state.dark ? 'sun' : 'moon', 22)}</button></div></div>${showCut ? cutBar(p) : ''}<div class="scr">${body}</div></div>
  <div class="tabs">${tb('home', 'Home')}${tb('sheet', 'Sheet')}<button class="addb" data-a="tab" data-v="add" aria-label="Add expense">${svg('plus', 26, 2.4)}</button>${tb('debts', 'Debts')}${tb('budget', 'Budget')}</div>`;
  const sc = app.querySelector('.scr'); if (sc) sc.scrollTop = top;
}

// ---------- forms ----------
function openForm(o) {
  const d = $('#dlg');
  const f = o.fields.map((x) => {
    let v = o.values[x.k] == null ? '' : o.values[x.k];
    if (x.t === 'number' && v !== '' && !isNaN(Number(v))) v = Number(v).toLocaleString('en-US', { maximumFractionDigits: 2 });
    if (x.t === 'color') return `<label>${x.l}</label><div class="sw">${S.COLOR_NAMES.map((n) => `<label><input type="radio" name="${x.k}" value="${n}" ${n === v ? 'checked' : ''} aria-label="${n}"><span style="background:${hex(n)}"></span></label>`).join('')}</div>`;
    if (x.t === 'select') return `<label for="f_${x.k}">${x.l}</label><select id="f_${x.k}" name="${x.k}">${x.o.map((y) => `<option value="${esc(y[0])}" ${String(y[0]) === String(v) ? 'selected' : ''}>${esc(y[1])}</option>`).join('')}</select>`;
    return `<label for="f_${x.k}">${x.l}</label><input id="f_${x.k}" name="${x.k}" ${x.t === 'number' ? 'inputmode="decimal"' : ''} value="${esc(v)}" placeholder="${esc(x.ph || '')}" autocomplete="off">`;
  }).join('');
  d.innerHTML = `<form><h1 style="font-size:22px">${o.title}</h1>${o.hint ? `<div class="mu sm mt">${o.hint}</div>` : ''}${f}<div class="dact"><button type="button" class="mini" data-x="cancel">Cancel</button>${o.onDelete ? '<button type="button" class="mini dng" data-x="del">Delete</button>' : ''}<button type="submit" class="mini done">Save</button></div></form>`;
  const form = d.querySelector('form');
  form.onsubmit = (e) => { e.preventDefault(); const v = Object.fromEntries(new FormData(form)); const err = o.onSave(v); if (err) { toast(err); return; } d.close(); S.save(); render(); };
  d.querySelector('[data-x=cancel]').onclick = () => d.close();
  const del = d.querySelector('[data-x=del]'); if (del) del.onclick = () => { if (confirm('Delete this?')) { o.onDelete(); d.close(); S.save(); render(); } };
  d.showModal();
}
const optCut = [['15', '15th'], ['30', '30th']];

function editDebt(id) {
  const d = id ? S.state.debts.find((x) => x.id === id) : { n: '', type: 'card', color: S.COLOR_NAMES[S.state.debts.length % S.COLOR_NAMES.length], cut: ui.dtab === '30' ? '30' : '15', bal: '', due: '', min: '', plan: '' };
  openForm({
    title: id ? 'Edit ' + esc(d.n) : 'Add a card', values: { n: d.n, type: d.type || 'card', color: d.color, cut: d.cut, bal: d.bal, due: d.due, min: d.min == null ? '' : d.min, plan: d.plan == null ? '' : d.plan },
    hint: 'Leave "plan to pay" empty if you have not decided yet.',
    fields: [{ k: 'n', l: 'Name' }, { k: 'type', l: 'Type', t: 'select', o: [['card', 'Credit card'], ['paylater', 'PayLater']] }, { k: 'color', l: 'Color', t: 'color' }, { k: 'cut', l: 'Paid on which cutoff', t: 'select', o: optCut }, { k: 'bal', l: 'Balance now', t: 'number' }, { k: 'due', l: 'Due day of the month (1 to 31)', t: 'number' }, { k: 'min', l: 'Minimum payment (optional)', t: 'number' }, { k: 'plan', l: 'You plan to pay this cutoff', t: 'number' }],
    onSave: (v) => {
      if (!v.n.trim()) return 'Give it a name.'; const due = Math.round(num(v.due)); if (due < 1 || due > 31) return 'Due day must be 1 to 31.';
      const o = { n: v.n.trim(), type: v.type, color: v.color || d.color, cut: v.cut, bal: num(v.bal), due, min: String(v.min).trim() ? num(v.min) : null, plan: String(v.plan).trim() ? num(v.plan) : null };
      if (id) Object.assign(d, o); else S.state.debts.push(Object.assign({ id: uid() }, o));
    },
    onDelete: id ? () => { S.state.debts = S.state.debts.filter((x) => x.id !== id); S.state.inst.forEach((i) => { if (i.card === id) i.card = ''; }); } : null
  });
}
function editInst(id) {
  const i = id ? S.state.inst.find((x) => x.id === id) : { n: '', card: '', color: 'orange', cut: ui.dtab === '15' ? '15' : '30', due: '', months: '', paid: 0, monthly: '' };
  openForm({
    title: id ? 'Edit ' + esc(i.n) : 'Add an installment', values: i,
    hint: 'If it is billed on a card, choose the card. It is then paid when you tick that card, and gets no line of its own on the Sheet.',
    fields: [{ k: 'n', l: 'Name' }, { k: 'card', l: 'Charged to card', t: 'select', o: [['', 'None, I pay it directly']].concat(S.state.debts.map((d) => [d.id, d.n])) }, { k: 'color', l: 'Color (if paid directly)', t: 'color' }, { k: 'cut', l: 'If paid directly: which cutoff', t: 'select', o: optCut }, { k: 'due', l: 'If paid directly: due day (1 to 31)', t: 'number' }, { k: 'monthly', l: 'Amount per month', t: 'number' }, { k: 'months', l: 'Total months', t: 'number' }, { k: 'paid', l: 'Months already paid', t: 'number' }],
    onSave: (v) => { if (!v.n.trim()) return 'Give it a name.'; const due = Math.round(num(v.due)) || 1; if (due < 1 || due > 31) return 'Due day must be 1 to 31.'; const o = { n: v.n.trim(), card: v.card, color: v.color || i.color, cut: v.cut, due, monthly: num(v.monthly), months: Math.round(num(v.months)), paid: Math.min(Math.round(num(v.paid)), Math.round(num(v.months))) }; if (o.months < 1) return 'Total months must be at least 1.'; if (id) Object.assign(i, o); else S.state.inst.push(Object.assign({ id: uid() }, o)); },
    onDelete: id ? () => { S.state.inst = S.state.inst.filter((x) => x.id !== id); } : null
  });
}
function editPers(id) {
  const x = id ? S.state.personal.find((y) => y.id === id) : { n: '', amt: '', note: '' };
  openForm({
    title: id ? 'Edit ' + esc(x.n) : 'Add a personal debt', values: x, fields: [{ k: 'n', l: 'Who or what' }, { k: 'amt', l: 'Amount you owe', t: 'number' }, { k: 'note', l: 'Note (optional)' }],
    onSave: (v) => { if (!v.n.trim()) return 'Give it a name.'; const o = { n: v.n.trim(), amt: num(v.amt), note: v.note }; if (id) Object.assign(x, o); else S.state.personal.push(Object.assign({ id: uid() }, o)); },
    onDelete: id ? () => { S.state.personal = S.state.personal.filter((y) => y.id !== id); } : null
  });
}
function editCat(i) {
  const isNew = i == null, c = isNew ? { n: '', b: 'w', limit: '' } : S.state.cats[i];
  openForm({
    title: isNew ? 'Add a category' : 'Edit ' + esc(c.n), values: { n: c.n, b: c.b, limit: c.limit || '' },
    fields: [{ k: 'n', l: 'Name' }, { k: 'b', l: 'Counts as', t: 'select', o: [['n', 'Need'], ['w', 'Want']] }, { k: 'limit', l: 'Limit per cutoff (empty for none)', t: 'number' }],
    onSave: (v) => { const n = v.n.trim(); if (!n) return 'Give it a name.'; if (S.state.cats.some((x, k) => x.n.toLowerCase() === n.toLowerCase() && k !== i)) return 'That category already exists.'; const o = { n, b: v.b, limit: num(v.limit) }; if (isNew) S.state.cats.push(o); else { const old = c.n; Object.assign(c, o); S.state.exp.forEach((e) => { if (e.cat === old) e.cat = n; }); if (ui.cat === old) ui.cat = n; } },
    onDelete: isNew || S.state.cats.length < 2 ? null : () => { S.state.cats.splice(i, 1); if (!S.state.cats.some((x) => x.n === ui.cat)) ui.cat = S.state.cats[0].n; }
  });
}
function editLine(id) {
  const l = id ? S.state.lines.find((x) => x.id === id) : { n: '', cut: '15', kind: 'n', amt: '', ask: false };
  openForm({
    title: id ? 'Edit ' + esc(l.n) : 'Add a line', values: { n: l.n, cut: l.cut, kind: l.kind, amt: l.amt || '', ask: l.ask ? '1' : '0' },
    hint: 'Tithes use the tithes percent from Budget split.',
    fields: [{ k: 'n', l: 'Name' }, { k: 'cut', l: 'Appears on', t: 'select', o: [['15', '15th cutoff'], ['30', '30th cutoff'], ['both', 'Both cutoffs']] }, { k: 'kind', l: 'Type', t: 'select', o: [['n', 'Need (rent, baon, family)'], ['s', 'Savings or set aside'], ['t', 'Tithes']] }, { k: 'amt', l: 'Amount each cutoff', t: 'number' }, { k: 'ask', l: 'Type the amount every cutoff?', t: 'select', o: [['0', 'No, same amount'], ['1', 'Yes, ask me each time']] }],
    onSave: (v) => { if (!v.n.trim()) return 'Give it a name.'; const o = { n: v.n.trim(), cut: v.cut, kind: v.kind, amt: num(v.amt), ask: v.ask === '1' && v.kind !== 't' }; if (id) Object.assign(l, o); else S.state.lines.push(Object.assign({ id: uid() }, o)); },
    onDelete: id ? () => { S.state.lines = S.state.lines.filter((x) => x.id !== id); } : null
  });
}
function editSplit() {
  const s = S.state.split;
  openForm({
    title: 'Budget split', values: s, hint: 'The four numbers should add up to 100.',
    fields: [{ k: 'needs', l: 'Needs %', t: 'number' }, { k: 'wants', l: 'Wants %', t: 'number' }, { k: 'savings', l: 'Savings and debt %', t: 'number' }, { k: 'tithe', l: 'Tithes %', t: 'number' }],
    onSave: (v) => { const o = { needs: num(v.needs), wants: num(v.wants), savings: num(v.savings), tithe: num(v.tithe) }; if (Math.round(o.needs + o.wants + o.savings + o.tithe) !== 100) return 'These add up to ' + (o.needs + o.wants + o.savings + o.tithe) + ', not 100.'; Object.assign(s, o); }
  });
}

// ---------- events ----------
const actions = {
  tab: (e) => { ui.tab = e.v; ui.view = null; if (e.v === 'add') ui.msg = ''; },
  cut: (e) => { ui.cut = e.v; }, dtab: (e) => { ui.dtab = e.v; }, dsec: (e) => { ui.dsec = e.v; },
  dark: () => { S.state.dark = !S.state.dark; S.save(); },
  settings: () => { ui.view = 'settings'; }, hist: () => { ui.view = 'hist'; }, back: () => { ui.view = null; },
  cat: (e) => { ui.cat = e.v; }, pay: (e) => { ui.pay = e.v; },
  tick: (e) => { const d = S.state.debts.find((x) => x.id === e.id) || S.state.inst.find((x) => x.id === e.id); S.togglePaid(d ? periodForType(d.cut, today()) : P(), e.id); },
  saveExp: () => {
    const a = num(ui.amt); if (!(a > 0)) { toast('Enter an amount first.'); return false; }
    const t = today(); S.state.exp.unshift({ id: uid(), pk: P().key, cat: ui.cat, note: ui.note.trim() || ui.cat, amt: a, pay: ui.pay, date: fmtDay(t) });
    ui.amt = ''; ui.note = ''; S.save(); toast('Saved ' + F(a) + ' for ' + ui.cat + '.');
  },
  delExp: (e) => { if (confirm('Delete this expense?')) { S.state.exp = S.state.exp.filter((x) => x.id !== e.id); S.save(); } },
  addDebt: () => { editDebt(); return false; }, editDebt: (e) => { editDebt(e.id); return false; },
  addInst: () => { editInst(); return false; }, editInst: (e) => { editInst(e.id); return false; },
  addPers: () => { editPers(); return false; }, editPers: (e) => { editPers(e.id); return false; },
  addCat: () => { editCat(); return false; }, editCat: (e) => { editCat(Number(e.id)); return false; },
  addLine: () => { editLine(); return false; }, editLine: (e) => { editLine(e.id); return false; }, editSplit: () => { editSplit(); return false; },
  signin: async () => { try { await Cloud.signIn(); } catch (err) { toast('Sign-in did not work. Try again.'); console.error(err); } return false; },
  signout: async () => { await Cloud.signOut(); ui.mode = ''; localStorage.removeItem('et-mode'); },
  local: () => { ui.mode = 'local'; localStorage.setItem('et-mode', 'local'); },
  notify: async () => { if (Notification.permission !== 'granted') await Notification.requestPermission(); remind(true); },
  export: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(S.state, null, 1)], { type: 'application/json' })); a.download = 'cutoff-tracker-backup-' + new Date().toISOString().slice(0, 10) + '.json'; a.click(); return false; },
  import: () => { $('#file').click(); return false; },
  reset: () => { if (confirm('Erase all data on this device' + (Cloud.getUser() ? ' and in your account' : '') + '? This cannot be undone.')) { S.replaceState({}, true); S.save(); } }
};
document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-a]'); if (!el || el.disabled) return;
  const fn = actions[el.dataset.a]; if (!fn) return;
  if (fn({ v: el.dataset.v, id: el.dataset.id }) !== false) render();
});
// Puts commas in money fields while you type (55842 -> 55,842) and keeps the cursor where it was.
document.addEventListener('input', (ev) => {
  const el = ev.target; if (!el.matches || !el.matches('input[inputmode=decimal]')) return;
  const raw = el.value, pos = el.selectionStart == null ? raw.length : el.selectionStart;
  const before = raw.slice(0, pos).replace(/[^\d.]/g, '').length;
  const parts = raw.replace(/[^\d.]/g, '').split('.');
  const out = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (parts.length > 1 ? '.' + parts.slice(1).join('').slice(0, 2) : '');
  if (out === raw) return;
  el.value = out;
  let c = 0, i = 0; for (; i < out.length && c < before; i++) if (/[\d.]/.test(out[i])) c++;
  try { el.setSelectionRange(i, i); } catch (e) { /* not supported */ }
});
document.addEventListener('change', (ev) => {
  const el = ev.target; if (el.id === 'file') {
    const f = el.files[0]; if (!f) return; f.text().then((tx) => { try { const j = JSON.parse(tx); if (!j.v) throw 0; S.replaceState(j, true); S.save(); render(); toast('Backup restored.'); } catch (e) { toast('That file is not a valid backup.'); } }); return;
  }
  const k = el.dataset && el.dataset.c; if (!k) return;
  const p = P();
  if (k === 'sal') { const v = num(el.value); S.state.salary[p.key] = v; S.state.lastSalary[p.type] = v; S.save(); }
  else if (k === 'ov') { (S.state.ov[p.key] = S.state.ov[p.key] || {})[el.dataset.id] = num(el.value); S.save(); }
  else if (k === 'amt') { ui.amt = el.value; return; } else if (k === 'note') { ui.note = el.value; return; }
  render();
});

function remind(force) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const day = new Date().toISOString().slice(0, 10); if (!force && localStorage.getItem('et-notif') === day) return;
  const t = today(), due = S.state.debts.concat(S.state.inst.filter((i) => i.paid < i.months && !S.linkOf(i))).filter((d) => d.cut !== doneCut()).map((d) => ({ d, p: periodForType(d.cut, t) })).filter((x) => !isPaid(x.p, x.d.id)).map((x) => ({ n: x.d.n, x: daysBetween(dueDate(x.d, x.p), t) })).filter((x) => x.x <= 2).sort((a, b) => a.x - b.x);
  if (!due.length) return; localStorage.setItem('et-notif', day);
  const body = due.slice(0, 4).map((x) => x.n + (x.x < 0 ? ' overdue' : x.x === 0 ? ' today' : ' in ' + x.x + 'd')).join(', ');
  navigator.serviceWorker.ready.then((r) => r.showNotification('Payments due soon', { body, icon: 'icons/icon-192.png' }));
}

S.onChange(render);
Cloud.onStatus(() => render());
render();
Cloud.init(render).then(() => { render(); remind(false); });
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => { });
