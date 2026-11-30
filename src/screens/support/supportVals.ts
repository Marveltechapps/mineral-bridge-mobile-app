// Labels and tones shared by the support inbox and thread screens.
import { Linking } from 'react-native';
import { D } from '../../theme';

/** Official Mineral Bridge support details shown in the app. */
export const SUPPORT_EMAIL = 'support@mineralbridge.com';
export const SUPPORT_PHONE = '9444303498';
export const SUPPORT_WHATSAPP = '9444303498';

/** 10-digit Indian mobiles need a country code before tel: and WhatsApp will open the right contact. */
export function supportDial(raw: string): string {
  const d = String(raw || '').replace(/\D/g, '');
  if (d.length === 10) return '91' + d;
  return d;
}

export interface SupportChannel { label: string; value: string; url: string; icon: string }

/** Phone, SMS, email and WhatsApp, always with the official details (never reads a partial API payload). */
export const WHATSAPP_DISPLAY = '+91 ' + SUPPORT_WHATSAPP;

export function supportChannels(): SupportChannel[] {
  const dial = supportDial(SUPPORT_PHONE);
  return [
    { label: 'Phone', value: SUPPORT_PHONE, url: 'tel:+' + dial, icon: 'phone' },
    { label: 'SMS', value: SUPPORT_PHONE, url: 'sms:+' + dial, icon: 'msg' },
    { label: 'Email', value: SUPPORT_EMAIL, url: 'mailto:' + SUPPORT_EMAIL, icon: 'mail' },
    { label: 'WhatsApp', value: WHATSAPP_DISPLAY, url: 'whatsapp://send?phone=' + dial, icon: 'wa' },
  ];
}

/** Primary link, then a second scheme when the first app is not installed. */
export function channelUrls(ch: SupportChannel): string[] {
  const dial = supportDial(SUPPORT_PHONE);
  if (ch.label === 'WhatsApp') return [ch.url, 'https://wa.me/' + dial];
  if (ch.label === 'SMS') return [ch.url, 'smsto:+' + dial];
  return [ch.url];
}

/**
 * Open the email app, dialer, messages, or WhatsApp chat.
 * A missing app rejects the intent; that rejection is caught and the next link is tried.
 */
export async function openSupportChannel(ch: SupportChannel): Promise<boolean> {
  for (const url of channelUrls(ch)) {
    try {
      await Linking.openURL(url);
      return true;
    } catch {
      /* This device has no app for this scheme. Try the fallback. */
    }
  }
  return false;
}

export function faqPair(row: unknown): { q: string; a: string } | null {
  if (!row || typeof row !== 'object') return null;
  const f = row as { q?: unknown; a?: unknown; question?: unknown; answer?: unknown };
  const q = typeof f.q === 'string' ? f.q : typeof f.question === 'string' ? f.question : '';
  const a = typeof f.a === 'string' ? f.a : typeof f.answer === 'string' ? f.answer : '';
  if (!q && !a) return null;
  return { q, a };
}

export const TOPIC: Record<string, string> = { general: 'General question', other_payment_method: 'Other payment method', order: 'Order help', sell: 'Selling help' };
export const topicLabel = (t: string) => TOPIC[t] || t.replace(/_/g, ' ').replace(/^./, m => m.toUpperCase());

const STATUS: Record<string, [string, string, string]> = {
  open: ['Open', D.amberBg, D.AMBER],
  agent_replied: ['Replied', D.blueBg, D.blue],
  waiting_on_user: ['Waiting for you', D.amberBg, D.AMBER],
  resolved: ['Resolved', D.greenBg, D.green],
  closed: ['Closed', D.chip, D.ink2],
};
export const statusTone = (st: string): [string, string, string] => STATUS[st] || [st.replace(/_/g, ' ').replace(/^./, m => m.toUpperCase()), D.chip, D.ink2];
