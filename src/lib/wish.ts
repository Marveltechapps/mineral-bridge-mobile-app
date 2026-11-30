import AsyncStorage from '@react-native-async-storage/async-storage';

/** Local wishlist. Separate from the cart and not sent to the server. */
export const WISH_KEY = 'mb.wish.v1';

/** Drop blanks and duplicates, keeping the first occurrence of each lot id. */
export function wishIds(raw: unknown): string[] {
  const list = Array.isArray(raw) ? raw : [];
  const out: string[] = [];
  for (const id of list) {
    if (typeof id !== 'string') continue;
    const pid = id.trim();
    if (!pid || out.includes(pid)) continue;
    out.push(pid);
  }
  return out;
}

export async function readWish(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(WISH_KEY);
    if (!raw) return [];
    return wishIds(JSON.parse(raw) as unknown);
  } catch {
    return [];
  }
}

export async function writeWish(ids: string[]): Promise<void> {
  try {
    await AsyncStorage.setItem(WISH_KEY, JSON.stringify(wishIds(ids)));
  } catch {
    /* The list on screen is already updated. The next toggle tries again. */
  }
}
