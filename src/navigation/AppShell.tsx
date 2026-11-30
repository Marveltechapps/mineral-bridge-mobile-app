import React, { useEffect, useRef, useState } from 'react';
import { BackHandler, Keyboard, KeyboardAvoidingView, ScrollView, StatusBar, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../context/AppStore';
import { CtaArea, Header, Loader, Sheet, TabBar, Toast } from '../components/AppChrome';
import { SCREEN_BG, SCREENS, TOPS } from '../screens';
import { D } from '../theme';
import type { AppScreen } from './types';

/** Footer destinations. These stay mounted so a tap does not rebuild the previous page. */
const FOOTER_TABS: AppScreen[] = ['home', 'cats', 'sellCats', 'orders', 'profile'];
/** Status-bar colour per screen (the prototype's `statusBg`). */
const statusBg = (sc: AppScreen) => (sc === 'welcome' || sc === 'otp' ? D.white : ['home', 'auth', 'kycDone', 'placed', 'sellDone'].includes(sc) ? D.cream : D.BG);

/** The Mineral Bridge customer app (phone UI of "Mineral Bridge Mobile Final"). */
export function AppShell({ onOpenStarter }: { onOpenStarter?: () => void }) {
  const store = useStore(), s = store.state, m = store.meta();
  const insets = useSafeAreaInsets();
  const scroll = useRef<ScrollView>(null);
  const footerScrolls = useRef<Partial<Record<AppScreen, ScrollView | null>>>({});
  const footerVisited = useRef<AppScreen[]>([]);
  const [splash, setSplash] = useState(true);
  const [kb, setKb] = useState(false);

  useEffect(() => { const t = setTimeout(() => setSplash(false), 1600); return () => clearTimeout(t); }, []);
  useEffect(() => {
    const node = FOOTER_TABS.includes(s.screen) ? footerScrolls.current[s.screen] : scroll.current;
    node?.scrollTo({ y: 0, animated: false });
  }, [s.scrollSeq, s.screen]);
  // Avoid the keyboard only while it is open: on Android 15+ edge-to-edge the hide event can leave the
  // KeyboardAvoidingView padded, which would push the bottom CTA / tab bar up after the keyboard closes.
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setKb(true)), hide = Keyboard.addListener('keyboardDidHide', () => setKb(false));
    return () => { show.remove(); hide.remove(); };
  }, []);
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      const st = store.state;
      if (st.sheet) { store.setState({ sheet: '' }); return true; }
      if (st.sortOpen) { store.setState({ sortOpen: false }); return true; }
      if (st.stack.length || !['home', 'welcome'].includes(st.screen)) { store.back(); return true; }
      return false;
    });
    return () => sub.remove();
  }, [store]);

  const onFooter = FOOTER_TABS.includes(s.screen);
  if (onFooter && !footerVisited.current.includes(s.screen)) footerVisited.current = [...footerVisited.current, s.screen];
  const Screen = SCREENS[s.screen], Top = TOPS[s.screen];
  const top = statusBg(s.screen);
  if (s.booting || splash) {
    return (
      <View style={{ flex: 1, backgroundColor: '#070F22' }}>
        <StatusBar barStyle="light-content" backgroundColor="#070F22" />
        <Loader />
      </View>
    );
  }
  const ownInput = s.screen === 'chat' || s.screen === 'supportThread';
  const showCta = !!m.cta && !m.ownCta;
  const scrollBody = {
    contentContainerStyle: { flexGrow: 1 as const, paddingBottom: showCta || m.tabs || m.ownCta ? 0 : insets.bottom },
    keyboardShouldPersistTaps: 'handled' as const, keyboardDismissMode: 'on-drag' as const, showsVerticalScrollIndicator: false,
  };
  return (
    <View style={{ flex: 1, backgroundColor: SCREEN_BG[s.screen] || D.BG }}>
      <View style={{ height: insets.top, backgroundColor: top }} />
      <StatusBar barStyle="dark-content" backgroundColor={top} />
      {/* 'padding' on both platforms: it only pads by the real keyboard overlap, so it also works on
          Android 15+ where edge-to-edge enforcement stops adjustResize from resizing the window. */}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding" enabled={kb}>
        {s.syncing ? <View pointerEvents="none" accessibilityLabel="Syncing" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, backgroundColor: D.GOLD, opacity: 0.7, zIndex: 30 }} /> : null}
        {m.header ? <Header store={store} m={m} /> : null}
        {Top ? <Top /> : null}
        {FOOTER_TABS.filter(sc => footerVisited.current.includes(sc)).map(sc => {
          const Body = SCREENS[sc];
          const active = onFooter && s.screen === sc;
          return (
            <ScrollView key={sc} ref={node => { footerScrolls.current[sc] = node; }}
              style={active ? { flex: 1 } : { display: 'none' }} pointerEvents={active ? 'auto' : 'none'}
              accessibilityElementsHidden={!active} importantForAccessibility={active ? 'auto' : 'no-hide-descendants'} {...scrollBody}>
              <Body onOpenStarter={onOpenStarter} />
            </ScrollView>
          );
        })}
        {onFooter || ownInput ? null : (
          <ScrollView ref={scroll} style={{ flex: 1 }} {...scrollBody}>
            <Screen onOpenStarter={onOpenStarter} />
            {showCta ? <CtaArea store={store} m={m} /> : null}
          </ScrollView>
        )}
        {ownInput ? <Screen key={s.screen} /> : null}
        {m.tabs ? <TabBar store={store} m={m} /> : null}
      </KeyboardAvoidingView>
      {s.toast ? <Toast text={s.toast} tabs={!!m.tabs} /> : null}
      <Sheet store={store} />
    </View>
  );
}
