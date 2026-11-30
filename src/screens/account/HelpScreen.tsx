import React from 'react';
import { View } from 'react-native';
import { useStore } from '../../context/AppStore';
import { Rise, T } from '../../components/mb/base';
import { Btn, Card, IconTile, Press, Row, Section } from '../../components/mb/kit';
import { D } from '../../theme';
import { faqPair, openSupportChannel, supportChannels } from '../support/supportVals';

function openChannel(label: string, flash: (t: string) => void) {
  const ch = supportChannels().find(c => c.label === label);
  if (!ch) return flash('That contact is unavailable right now.');
  void openSupportChannel(ch).then(ok => { if (!ok) flash('Could not open ' + label.toLowerCase() + ' on this device'); });
}

/** Official phone, SMS, email and WhatsApp. Rendered on its own so a FAQ problem cannot take the contacts down. */
function HelpContacts() {
  const store = useStore();
  const channels = supportChannels();
  const rows = [channels.slice(0, 2), channels.slice(2, 4)];
  return (
    <View style={{ gap: 8 }}>
      {rows.map((r, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 8 }}>
          {r.map(ch => (
            <Press key={ch.label} label={ch.label} onPress={() => openChannel(ch.label, t => store.flash(t))} style={{ flex: 1, backgroundColor: D.white, borderWidth: 1, borderColor: D.BOR, borderRadius: 18, padding: 14 }}>
              <IconTile icon={ch.icon} bg={D.G} c={D.GOLD} s={17} />
              <T s={14} w={800} style={{ marginTop: 10 }}>{ch.label}</T>
              <T s={11.5} w={600} c={D.MUT} style={{ marginTop: 1 }}>{ch.value}</T>
            </Press>
          ))}
        </View>
      ))}
    </View>
  );
}

function HelpFaqs() {
  const store = useStore(), s = store.state;
  const faqs = (Array.isArray(s.faqs) ? s.faqs : []).map(faqPair).filter((f): f is { q: string; a: string } => !!f);
  return (
    <>
      <Section t="Frequent questions" />
      <Card>
        {s.faqs === null ? (
          <Row last pv={13}><T s={13} w={600} c={D.MUT}>Loading questions…</T></Row>
        ) : faqs.length ? faqs.map(({ q, a }, i) => (
          <Row key={q + i} last={i === faqs.length - 1} pv={13} style={{ flexDirection: 'column', alignItems: 'stretch', gap: 0 }} onPress={() => store.setState({ faq: s.faq === i ? -1 : i })}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }} accessibilityState={{ expanded: s.faq === i }}>
              <T s={13.5} w={800} style={{ flex: 1 }}>{q}</T>
              <T s={18} w={800} c={D.GD} lh={1}>{s.faq === i ? '−' : '+'}</T>
            </View>
            {s.faq === i ? <Rise dur={200}><T s={12.5} w={600} c={D.MUT} lh={1.5} style={{ marginTop: 6 }}>{a}</T></Rise> : null}
          </Row>
        )) : (
          <Row last pv={13}>
            <T s={13} w={600} c={D.MUT} style={{ flex: 1 }}>Questions are unavailable right now.</T>
            <Press onPress={() => void store.task(store.remote.loadFaqs(true))}><T s={13} w={800} c={D.GD}>Retry</T></Press>
          </Row>
        )}
      </Card>
    </>
  );
}

/** Catches a render error on this screen so Help cannot close the app. Contacts stay available. */
class HelpBoundary extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (this.state.failed) return <HelpContacts />;
    return this.props.children;
  }
}

/** Help & support (`scr_help`). Contacts are the official Mineral Bridge details. FAQs come from the support API. */
export function HelpScreen() {
  const store = useStore(), s = store.state;
  const supportChat = () => { if (!s.user) return store.flash('Sign in to message support. You can still call, email or WhatsApp us.'); store.go('support'); };
  return (
    <HelpBoundary>
      <View style={{ paddingTop: 14, paddingHorizontal: 18, paddingBottom: 24 }}>
        <HelpContacts />
        <View style={{ marginTop: 10 }}><Btn label="Chat with support" icon="chat" onPress={supportChat} /></View>
        <HelpFaqs />
      </View>
    </HelpBoundary>
  );
}
