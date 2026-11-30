import React from 'react';
import { Linking } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, create } from 'react-test-renderer';
import { AppStoreProvider, useStore } from '../src/context/AppStore';
import { MBStore } from '../src/context/store';
import { Ic } from '../src/components/mb/base';
import * as MB from '../src/lib/mb4';
import { WISH_KEY, wishIds } from '../src/lib/wish';
import { HelpScreen } from '../src/screens/account/HelpScreen';
import { ProfileScreen } from '../src/screens/account/ProfileScreen';
import { ProductCard, ProductGrid } from '../src/screens/buy/productCard';
import { ProductDetailScreen } from '../src/screens/buy/ProductDetailScreen';
import { WishScreen } from '../src/screens/buy/WishScreen';
import { DashboardScreen } from '../src/screens/dashboard/DashboardScreen';
import { channelUrls, faqPair, openSupportChannel, SUPPORT_EMAIL, SUPPORT_PHONE, supportChannels, WHATSAPP_DISPLAY } from '../src/screens/support/supportVals';
import { D } from '../src/theme';
import type { Product } from '../src/types/mineralBridge';

const GOLD: Product = { id: 'G-1041', mineral: 'gold', name: 'Gold doré bar', form: 'Bar', avail: 50, unit: 'kg', min: 1, grade: '99.5%', lab: 'SGS', cert: 'SGS-1', origin: 'Ghana', img: '', ref: 0 };

const raf = globalThis.requestAnimationFrame;
beforeEach(async () => {
  globalThis.requestAnimationFrame = (() => 0) as typeof requestAnimationFrame;
  await AsyncStorage.clear();
});
afterEach(() => { globalThis.requestAnimationFrame = raf; });

function CardProbe({ store, p }: { store: MBStore; p: Product }) {
  const live = useStore();
  return <ProductCard store={store} p={p} wished={live.state.wish.includes(p.id)} />;
}

function pressLabel(root: ReturnType<typeof create>['root'], label: string) {
  const hits = root.findAllByProps({ accessibilityLabel: label }).filter(n => typeof n.props.onPress === 'function');
  if (!hits.length) throw new Error('No press for ' + label);
  hits[0].props.onPress();
}

function heartIcon(root: ReturnType<typeof create>['root']) {
  const icons = root.findAllByType(Ic).filter(n => n.props.name === 'heart');
  if (!icons.length) throw new Error('No heart icon');
  return icons[0];
}

function textOf(node: React.ReactElement) {
  let tree: ReturnType<typeof create>;
  act(() => { tree = create(node); });
  const text = JSON.stringify(tree!.toJSON());
  act(() => { tree!.unmount(); });
  return text;
}

describe('footer navigation', () => {
  it('switches footer tabs in one update', () => {
    const s = new MBStore();
    s.setState({ screen: 'home', stack: ['welcome'] });
    const started = Date.now();
    s.jump('cats');
    s.jump('sellCats');
    s.jump('orders');
    s.jump('profile');
    expect(s.state.screen).toBe('profile');
    expect(s.state.stack).toEqual([]);
    expect(Date.now() - started).toBeLessThan(50);
  });
});

describe('wishlist', () => {
  it('turns the heart red, keeps the cart empty, and removes the lot on a second tap', async () => {
    MB.upsertProducts([GOLD]);
    const store = new MBStore();
    store.setState({ cart: [{ pid: 'OTHER', qty: 2, qIn: 2, uIn: 'kg' }] });
    let card: ReturnType<typeof create>;
    act(() => { card = create(<AppStoreProvider store={store}><CardProbe store={store} p={GOLD} /></AppStoreProvider>); });
    expect(heartIcon(card!.root).props.fill).toBe('none');
    expect(heartIcon(card!.root).props.c).toBe(D.heart);
    await act(async () => { pressLabel(card!.root, 'Add to wishlist'); await store.idle(); });
    expect(store.state.wish).toEqual(['G-1041']);
    expect(store.state.cart).toEqual([{ pid: 'OTHER', qty: 2, qIn: 2, uIn: 'kg' }]);
    expect(heartIcon(card!.root).props.fill).toBe(D.DANGER);
    expect(heartIcon(card!.root).props.c).toBe(D.DANGER);
    await act(async () => { pressLabel(card!.root, 'Remove from wishlist'); await store.idle(); });
    expect(store.state.wish).toEqual([]);
    expect(store.state.cart).toEqual([{ pid: 'OTHER', qty: 2, qIn: 2, uIn: 'kg' }]);
    expect(heartIcon(card!.root).props.fill).toBe('none');
    const listed = textOf(<AppStoreProvider store={store}><WishScreen /></AppStoreProvider>);
    expect(listed).toContain('Your wishlist is empty');
    expect(listed).not.toContain('Gold doré bar');
    act(() => { card!.unmount(); });
  });

  it('shows the same saved lot on the product page and the wishlist, without a duplicate', async () => {
    MB.upsertProducts([GOLD]);
    expect(wishIds(['G-1041', 'G-1041', '  ', 4])).toEqual(['G-1041']);
    const store = new MBStore();
    store.setState({ screen: 'detail', pid: GOLD.id, qty: '1' });
    let page: ReturnType<typeof create>;
    act(() => { page = create(<AppStoreProvider store={store}><ProductDetailScreen /></AppStoreProvider>); });
    await act(async () => { pressLabel(page!.root, 'Add to wishlist'); await store.idle(); });
    await act(async () => { pressLabel(page!.root, 'Remove from wishlist'); await store.idle(); });
    expect(store.state.wish).toEqual([]);
    await act(async () => { pressLabel(page!.root, 'Add to wishlist'); await store.idle(); });
    act(() => { store.toggleWish(GOLD.id); store.toggleWish(GOLD.id); });
    await act(async () => { await store.idle(); });
    expect(store.state.wish).toEqual(['G-1041']);
    expect(store.state.cart).toEqual([]);
    act(() => { page!.unmount(); });
    const wish = textOf(<AppStoreProvider store={store}><WishScreen /></AppStoreProvider>);
    expect(wish).toContain('Gold doré bar');
    const saved = await AsyncStorage.getItem(WISH_KEY);
    expect(JSON.parse(saved || '[]')).toEqual(['G-1041']);
  });

  it('restores the wishlist after a restart', async () => {
    await AsyncStorage.setItem(WISH_KEY, JSON.stringify(['G-1041', 'G-1041']));
    const restarted = new MBStore();
    await restarted.hydrateWish();
    expect(restarted.state.wish).toEqual(['G-1041']);
    expect(restarted.state.cart).toEqual([]);
  });
});

describe('buy card', () => {

  it('paints the first lot rows without waiting for the whole catalogue', () => {
    const store = new MBStore();
    const products = Array.from({ length: 20 }, (_, i) => ({ ...GOLD, id: 'p' + i, name: 'Lot ' + i }));
    const grid = textOf(<ProductGrid store={store} products={products} />);
    expect(grid).toContain('Lot 0');
    expect(grid).toContain('Lot 7');
    expect(grid).not.toContain('Lot 8');
  });
});

describe('help and support', () => {
  it('opens from Profile and shows the official email, phone, SMS and WhatsApp number', () => {
    expect(supportChannels().map(c => c.value)).toEqual([SUPPORT_PHONE, SUPPORT_PHONE, SUPPORT_EMAIL, WHATSAPP_DISPLAY]);
    expect(supportChannels().find(c => c.label === 'WhatsApp')!.url).toBe('whatsapp://send?phone=919444303498');
    expect(faqPair(null)).toBeNull();
    expect(faqPair({ question: 'How do I pay?', answer: 'After the contract.' })).toEqual({ q: 'How do I pay?', a: 'After the contract.' });
    const store = new MBStore();
    store.setState({ screen: 'profile' });
    let profile: ReturnType<typeof create>;
    act(() => { profile = create(<AppStoreProvider store={store}><ProfileScreen /></AppStoreProvider>); });
    act(() => { pressLabel(profile!.root, 'Help & support'); });
    expect(store.state.screen).toBe('help');
    expect(store.state.stack).toEqual(['profile']);
    act(() => { profile!.unmount(); });
    store.setState({
      contacts: { phone: undefined, email: undefined, whatsapp: undefined } as never,
      faqs: [null, { question: 'How do I pay?', answer: 'After the contract.' }, { q: 1, a: { no: true } }] as never,
    });
    const help = textOf(<AppStoreProvider store={store}><HelpScreen /></AppStoreProvider>);
    expect(help).toContain(SUPPORT_EMAIL);
    expect(help).toContain(SUPPORT_PHONE);
    expect(help).toContain(WHATSAPP_DISPLAY);
    expect(help).toContain('How do I pay?');
  });

  it('opens email, the dialer, messages, and WhatsApp, and reports a missing app', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined as never);
    const phone = supportChannels().find(c => c.label === 'Phone')!;
    const sms = supportChannels().find(c => c.label === 'SMS')!;
    const email = supportChannels().find(c => c.label === 'Email')!;
    const wa = supportChannels().find(c => c.label === 'WhatsApp')!;
    await expect(openSupportChannel(phone)).resolves.toBe(true);
    await expect(openSupportChannel(sms)).resolves.toBe(true);
    await expect(openSupportChannel(email)).resolves.toBe(true);
    await expect(openSupportChannel(wa)).resolves.toBe(true);
    expect(open.mock.calls.map(c => c[0])).toEqual([
      'tel:+919444303498', 'sms:+919444303498', 'mailto:support@mineralbridge.com', 'whatsapp://send?phone=919444303498',
    ]);
    open.mockReset();
    open.mockRejectedValueOnce(new Error('no whatsapp')).mockResolvedValueOnce(undefined as never);
    await expect(openSupportChannel(wa)).resolves.toBe(true);
    expect(open.mock.calls.map(c => c[0])).toEqual(channelUrls(wa));
    open.mockReset();
    open.mockRejectedValue(new Error('no handler'));
    await expect(openSupportChannel(email)).resolves.toBe(false);
    open.mockRestore();
  });
});

describe('home auctions', () => {
  it('offers Auctions beside Buy minerals and Sell minerals', () => {
    const store = new MBStore();
    store.setState({ screen: 'home', catalogueLoaded: true });
    (store.remote as unknown as { catalogueAt: number }).catalogueAt = Date.now();
    const home = textOf(<AppStoreProvider store={store}><DashboardScreen /></AppStoreProvider>);
    expect(home).toContain('Buy minerals');
    expect(home).toContain('Sell minerals');
    expect(home).toContain('Auctions');
  });
});
