import React from 'react';
import { View } from 'react-native';
import { useStore } from '../../context/AppStore';
import { Ic, T } from '../../components/mb/base';
import { Empty, Press } from '../../components/mb/kit';
import { product } from '../../lib/mb4';
import { D } from '../../theme';
import type { Product } from '../../types/mineralBridge';
import { ProductGrid } from './productCard';

/** Saved lots (`scr_wish`). The heart on each card removes that lot. The cart is a different list. */
export function WishScreen() {
  const store = useStore();
  const ids = store.state.wish;
  const products = ids.map(id => product(id)).filter((p): p is Product => !!p);
  const missing = ids.filter(id => !product(id));
  if (!ids.length) {
    return <Empty icon="heart" title="Your wishlist is empty" msg="Tap the heart on a lot to save it here." cta="Browse minerals" onCta={() => store.jump('cats')} />;
  }
  return (
    <View style={{ paddingTop: 8, paddingHorizontal: 16, paddingBottom: 26, gap: 12 }}>
      {products.length ? <ProductGrid store={store} products={products} /> : null}
      {missing.map(id => (
        <View key={id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: D.white, borderWidth: 1, borderColor: D.BOR, borderRadius: 18, padding: 12 }}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <T s={14} w={800}>{id}</T>
            <T s={12} w={600} c={D.MUT} style={{ marginTop: 2 }}>Saved on this device</T>
          </View>
          <Press label="Remove from wishlist" onPress={() => store.toggleWish(id)} style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: D.TINT }}>
            <Ic name="heart" s={16} c={D.DANGER} w={2.2} fill={D.DANGER} />
          </Press>
        </View>
      ))}
    </View>
  );
}
