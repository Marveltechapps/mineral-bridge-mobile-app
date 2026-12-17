import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Image, Pressable, StyleSheet, View } from 'react-native';
import type { ImageSourcePropType } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../../context/AppStore';
import { FadeIn, Grad, Rise, T } from '../../components/mb/base';
import { IMG } from '../../components/mb/art';
import { Btn, Press } from '../../components/mb/kit';
import { onboardTiles, type OnboardTile } from '../../lib/onboardImages';
import { PRODUCTS } from '../../lib/mb4';
import { CAT_TINT, D } from '../../theme';
import type { ScreenProps } from '../types';

const LANDING_PAGE = require('../../../assets/images/landing-page.webp') as ImageSourcePropType;

const ONBOARD = [
  { t1: 'Buy and sell minerals,', t2: 'verified at every step.', sub: 'Inspected lots, agreed quotations, e-contracts and tracked delivery for buyers and sellers worldwide.', type: 'img', img: 'grains', tag: 'VERIFIED MINERAL TRADING' },
  { t1: 'Verified minerals,', t2: 'from mine to delivery.', sub: 'Every buyer and seller is verified before trading. Inspected · certified · tracked.', type: 'grid' },
  { t1: 'Buy, sell or both', t2: 'from one account.', sub: 'Choose Both to buy and sell from one account. Pick one buyer type and one seller type.', type: 'img', img: 'bars', tag: 'INSPECTED · CERTIFIED · TRACKED' },
] as const;

function Dot({ on, onPress, i }: { on: boolean; onPress: () => void; i: number }) {
  const v = useRef(new Animated.Value(on ? 1 : 0)).current;
  useEffect(() => { Animated.timing(v, { toValue: on ? 1 : 0, duration: 250, easing: Easing.out(Easing.ease), useNativeDriver: false }).start(); }, [v, on]);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={'Slide ' + (i + 1)} hitSlop={8} onPress={onPress}>
      <Animated.View style={{ height: 8, borderRadius: 4, width: v.interpolate({ inputRange: [0, 1], outputRange: [8, 24] }), backgroundColor: v.interpolate({ inputRange: [0, 1], outputRange: [D.dash, D.G] }) }} />
    </Pressable>
  );
}

function SheetPhoto({ uri }: { uri: string }) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => { setFailed(false); setLoaded(false); }, [uri]);
  if (!uri || failed) return null;
  return (
    <View style={st.photo}>
      {loaded ? null : <ActivityIndicator color={D.MUT} />}
      <Image source={{ uri }} resizeMode="cover" onLoad={() => setLoaded(true)} onError={() => setFailed(true)} style={st.photoImg} />
    </View>
  );
}

function Tile({ tile, i }: { tile: OnboardTile; i: number }) {
  return (
    <Rise dur={500} delay={i * 60} style={{ width: 116, height: 116, borderRadius: 22, backgroundColor: tile.light ? D.white : CAT_TINT[tile.tint], alignItems: 'center', justifyContent: 'center', overflow: 'hidden', boxShadow: '0 10px 20px -16px rgba(14,26,51,.5)' }}>
      <SheetPhoto uri={tile.url} />
    </Rise>
  );
}

/** Onboarding carousel (`scr_onboarding`): three slides, Skip, dots, Next / Get Started. */
export function WelcomeScreen({ onOpenStarter }: ScreenProps) {
  const store = useStore();
  const insets = useSafeAreaInsets();
  const [i, setI] = useState(0);
  useEffect(() => { void store.task(store.remote.loadCatalogue()); }, [store]);
  const tiles = useMemo(() => onboardTiles(PRODUCTS), [store.state.catVersion]);
  const d = ONBOARD[i], last = i === ONBOARD.length - 1;
  const toAuth = () => { store.setState(x => ({ auth: { ...x.auth, mode: 'signup' }, authErr: '', returnTo: '' })); store.jump('auth'); };
  const next = () => (last ? toAuth() : setI(i + 1));
  return (
    <View style={{ flexGrow: 1, backgroundColor: D.white, overflow: 'hidden' }}>
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', paddingTop: 10, paddingHorizontal: 20 }}>
        <Press onPress={toAuth}><T s={13.5} w={800} c={D.MUT}>Skip</T></Press>
      </View>
      <Rise key={'tx' + i} dur={400} style={{ paddingTop: 6, paddingHorizontal: 26 }}>
        <T s={29} w={800} c={D.black} ls={-0.03} lh={1.1}>{d.t1 + '\n' + d.t2}</T>
        <T s={13} w={600} c={D.MUT} lh={1.55} style={{ marginTop: 10, maxWidth: 310 }}>{d.sub}</T>
      </Rise>
      <View style={{ flexDirection: 'row', gap: 7, marginTop: 16, marginHorizontal: 26 }}>
        {ONBOARD.map((_, k) => <Dot key={k} i={k} on={k === i} onPress={() => setI(k)} />)}
      </View>
      <View style={{ flex: 1, minHeight: 360, marginTop: 18, marginHorizontal: 20 }}>
        <FadeIn key={'im' + i} dur={450} style={[st.media, { bottom: 96 + insets.bottom }]}>
          <Pressable style={{ flex: 1 }} onLongPress={onOpenStarter} delayLongPress={900} accessibilityLabel="Mineral Bridge">
            {d.type === 'grid' ? (
              <View style={{ flex: 1, backgroundColor: D.chip, padding: 18, justifyContent: 'center' }}>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 12 }}>
                  {tiles.map((tile, k) => <View key={tile.label} style={{ width: '50%', alignItems: 'center' }} accessibilityLabel={tile.label}><Tile tile={tile} i={k} /></View>)}
                </View>
              </View>
            ) : (
              <View style={{ flex: 1, backgroundColor: d.img === 'bars' ? D.white : D.photoDark }}>
                <Image source={d.img === 'grains' ? LANDING_PAGE : IMG[d.img]} resizeMode={d.img === 'bars' ? 'contain' : 'cover'} style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]} />
                <Grad stops={[[0.55, 'rgba(14,26,51,0)'], [1, 'rgba(14,26,51,.55)']]} />
                <View style={st.tag}><T s={10.5} w={800} c={D.white} ls={0.08}>{d.tag}</T></View>
              </View>
            )}
          </Pressable>
        </FadeIn>
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 26 + insets.bottom }}>
          <Btn label={last ? 'Get Started' : 'Next'} kind="dark" onPress={next} />
        </View>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  media: { position: 'absolute', top: 0, left: 0, right: 0, borderTopLeftRadius: 28, borderTopRightRadius: 28, overflow: 'hidden' },
  tag: { position: 'absolute', left: 16, bottom: 16, backgroundColor: 'rgba(255,255,255,.18)', borderWidth: 1, borderColor: 'rgba(255,255,255,.35)', paddingVertical: 6, paddingHorizontal: 11, borderRadius: 999 },
  photo: { width: '92%', height: '92%', alignItems: 'center', justifyContent: 'center' },
  photoImg: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
});
