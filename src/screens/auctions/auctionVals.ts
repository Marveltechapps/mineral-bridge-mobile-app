import type { MBStore } from '../../context/store';
import { prodIm } from '../../components/mb/art';
import * as MB from '../../lib/mb4';
import type { Auction, Product } from '../../types/mineralBridge';

/** Catalogue product when the auction links to one, otherwise a view built from the auction's own API fields. */
export const prodOf = (a: Auction): Product => MB.product(a.pid) || ({ id: a.id, mineral: '', name: a.name || 'Auction lot', form: '', avail: 0, unit: a.unit || 'kg', min: 0, grade: a.grade || '', lab: '', cert: '', origin: '', img: a.imageUrl || '', ref: 0 } as Product);
export const mineOf = (a: Auction) => !!a.mine || a.bids.some(b => b.who === 'You');
export const leadOf = (a: Auction) => (a.bids.length ? a.bids[a.bids.length - 1].who === 'You' : !!a.leading);

/** Auction card values (list rows and the detail hero). */
export function aucCard(store: MBStore, a: Auction) {
  const s = store.state, p = prodOf(a), now = Date.now(), live = a.status === 'live', up = a.status === 'upcoming', mine = mineOf(a), lead = leadOf(a);
  return {
    id: a.id, name: p.name, qty: a.qty + ' ' + p.unit, im: prodIm(p), live, up, urgent: live && a.endsAt - now < 36e5,
    pill: live ? 'LIVE' : up ? 'UPCOMING' : 'ENDED', pillBg: live ? '#C2412D' : up ? '#D9B456' : '#14284B', pillFg: up ? '#14284B' : '#fff',
    priceLabel: live ? 'Current bid' : up ? 'Starting bid' : a.closeReason === 'reserve_not_met' ? 'Highest bid' : a.closeReason === 'no_bids' ? 'Starting bid' : 'Sold for', price: MB.money(up || a.closeReason === 'no_bids' ? a.start : store.aucCur(a)),
    timeLabel: live ? 'Ends in' : up ? 'Opens in' : 'Ended', time: live ? store.left(a.endsAt - now) : up ? store.left((a.startsAt || 0) - now) : MB.fmt(a.endsAt), timeFg: live && a.endsAt - now < 36e5 ? '#C2412D' : '#0E1A33',
    myTag: a.result === 'won' ? 'You won' : a.result === 'lost' ? 'Outbid · ended' : a.closeReason === 'reserve_not_met' ? 'Reserve not met' : a.closeReason === 'no_bids' ? 'No bids' : live && mine ? (lead ? 'You are leading' : 'You are outbid') : up && s.reminders[a.id] ? 'Reminder on' : '',
    myBg: a.result === 'won' || (live && lead) ? '#E2F2E9' : (live && mine) || a.result === 'lost' ? '#FDECEA' : '#F1EFE9',
    myFg: a.result === 'won' || (live && lead) ? '#17704C' : (live && mine) || a.result === 'lost' ? '#B42318' : '#3A3940',
    tap: () => store.openAuction(a.id),
  };
}
