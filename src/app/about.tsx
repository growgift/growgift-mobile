import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Card, H1, H2, P, Screen } from "../components/ui";
import { FAMILY, FAQS, GIFTING_STEPS, TERMS_SECTIONS } from "../lib/content";
import { colors } from "../lib/theme";

type Tab = "story" | "how" | "faq" | "terms";
const TABS: { id: Tab; label: string }[] = [
  { id: "story", label: "Our story" },
  { id: "how", label: "How it works" },
  { id: "faq", label: "FAQ" },
  { id: "terms", label: "Terms" },
];

export default function About() {
  const [tab, setTab] = useState<Tab>("story");
  const [open, setOpen] = useState<number | null>(null);
  return (
    <Screen>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {TABS.map((t) => (
          <Pressable
            key={t.id}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === t.id }}
            onPress={() => setTab(t.id)}
            style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1.5, borderColor: tab === t.id ? colors.leaf : colors.line, backgroundColor: tab === t.id ? colors.leaf : colors.white }}
          >
            <Text style={{ fontWeight: "700", color: tab === t.id ? colors.white : colors.ink }}>{t.label}</Text>
          </Pressable>
        ))}
      </View>

      {tab === "story" && (
        <>
          <H1>Our story</H1>
          <P>
            GrowGift started with a simple thought: the best time to start investing was years ago, and the next best time is a
            child&apos;s first gift. We help you give a piece of a real share, with a box of gifts that teach money lessons, as the
            start of their journey as an owner.
          </P>
          <P muted>This is draft wording. The founder&apos;s story will replace it.</P>
        </>
      )}

      {tab === "how" && (
        <>
          <H1>Gifting in 3 simple steps</H1>
          {GIFTING_STEPS.map((s) => (
            <Card key={s.n}>
              <H2>{`${s.n}  ${s.title}`}</H2>
              {s.bullets.map((b) => <P key={b}>{`•  ${b}`}</P>)}
            </Card>
          ))}
          <H2>{FAMILY.heading}</H2>
          <P muted>{FAMILY.description}</P>
          {FAMILY.jars.map((j) => (
            <Card key={j.name}>
              <H2>{`${j.name}  ${j.pct}`}</H2>
              <P muted>{j.note}</P>
            </Card>
          ))}
        </>
      )}

      {tab === "faq" && (
        <>
          <H1>Frequently asked questions</H1>
          {FAQS.map((f, i) => (
            <Pressable key={f.q} accessibilityRole="button" accessibilityState={{ expanded: open === i }} onPress={() => setOpen(open === i ? null : i)}>
              <Card>
                <Text style={{ fontWeight: "700", fontSize: 16, color: colors.ink }}>{f.q}</Text>
                {open === i && <P muted>{f.a}</P>}
              </Card>
            </Pressable>
          ))}
        </>
      )}

      {tab === "terms" && (
        <>
          <H1>Terms and conditions</H1>
          {TERMS_SECTIONS.map((t) => (
            <Card key={t.title}>
              <H2>{t.title}</H2>
              {t.body.map((b) => <P key={b} muted>{b}</P>)}
            </Card>
          ))}
        </>
      )}
    </Screen>
  );
}
