import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, RefreshControl, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "../components/ui";
import { api } from "../lib/api";
import { friendly } from "../lib/errors";
import { formatMoney } from "../lib/portfolio";
import { useSession } from "../lib/session";
import { colors, kid, radius, space } from "../lib/theme";

type ChildView = Awaited<ReturnType<typeof api.getChildView>>;

const JARS = [
  { key: "shortTerm", emoji: "🫙", label: "Soon Jar", sub: "you can use this in 1 year", bg: kid.sky },
  { key: "mediumTerm", emoji: "🌿", label: "Growing Jar", sub: "unlocks in 3 years", bg: kid.mint },
  { key: "longTerm", emoji: "🌳", label: "Future You Jar", sub: "for 18-year-old you", bg: kid.sun },
] as const;

export default function Kid() {
  const { signOut } = useSession();
  const [v, setV] = useState<ChildView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(() => api.getChildView().then(setV).catch((e) => setError(friendly(e))), []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (!v && !error)
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: kid.sky, alignItems: "center", justifyContent: "center", gap: space.md }}>
        <Text style={{ fontSize: 64 }}>🐷</Text>
        <ActivityIndicator color={kid.blue} />
        <Text style={{ fontWeight: "700", color: colors.ink }}>Loading your money garden…</Text>
      </SafeAreaView>
    );

  const cur = v?.jars.currency ?? "AUD";
  const total = v ? v.jars.shortTerm + v.jars.mediumTerm + v.jars.longTerm : 0;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: kid.sky }}>
      <ScrollView
        contentContainerStyle={{ padding: space.lg, gap: space.lg, paddingBottom: space.xl * 2 }}
        refreshControl={<RefreshControl refreshing={refreshing} tintColor={kid.blue} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}
      >
        {error && (
          <View accessibilityRole="alert" style={{ backgroundColor: kid.coral, padding: 14, borderRadius: radius.md }}>
            <Text style={{ fontWeight: "600", color: colors.ink }}>{error}</Text>
          </View>
        )}
        {v && (
          <>
            <View style={{ alignItems: "center", gap: space.sm }}>
              <Text style={{ fontSize: 72 }} accessibilityElementsHidden>🐷</Text>
              <Text accessibilityRole="header" style={{ fontFamily: "Georgia", fontSize: 34, fontWeight: "800", color: colors.ink }}>Hi {v.name}!</Text>
              <Text style={{ color: colors.ink, fontSize: 16 }}>Here is your money garden. Look how much you have!</Text>
              <View style={{ backgroundColor: colors.white, borderColor: kid.blue, borderWidth: 4, borderRadius: radius.xl, paddingHorizontal: 32, paddingVertical: 12 }}>
                <Text style={{ fontFamily: "Courier", fontSize: 40, fontWeight: "800", color: kid.blue }}>{formatMoney(total, cur)}</Text>
              </View>
            </View>

            {JARS.map((j) => (
              <View key={j.key} style={{ backgroundColor: j.bg, borderRadius: radius.xl, borderWidth: 4, borderColor: colors.white, padding: space.md, flexDirection: "row", alignItems: "center", gap: space.md }}>
                <Text style={{ fontSize: 48 }} accessibilityElementsHidden>{j.emoji}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: "Georgia", fontSize: 22, fontWeight: "800", color: colors.ink }}>{j.label}</Text>
                  <Text style={{ color: colors.ink, opacity: 0.7 }}>{j.sub}</Text>
                </View>
                <Text style={{ fontFamily: "Courier", fontSize: 22, fontWeight: "800", color: colors.ink }}>{formatMoney(v.jars[j.key], cur)}</Text>
              </View>
            ))}

            {v.pendingTasks.length > 0 && (
              <View style={{ gap: space.sm }}>
                <Text accessibilityRole="header" style={{ fontFamily: "Georgia", fontSize: 24, fontWeight: "800", color: colors.ink }}>🧹 My chores</Text>
                {v.pendingTasks.map((t) => (
                  <View key={t.id} style={{ backgroundColor: colors.white, borderColor: kid.grape, borderWidth: 4, borderRadius: radius.lg, padding: 14, flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <Text style={{ flex: 1, fontWeight: "700", fontSize: 16, color: colors.ink }}>{t.title}</Text>
                    <Text style={{ backgroundColor: kid.sun, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4, fontFamily: "Courier", fontWeight: "800" }}>{formatMoney(t.reward, cur)}</Text>
                  </View>
                ))}
              </View>
            )}

            <View style={{ gap: space.sm }}>
              <Text accessibilityRole="header" style={{ fontFamily: "Georgia", fontSize: 24, fontWeight: "800", color: colors.ink }}>🏢 Companies I own a piece of</Text>
              {v.giftedShares.length === 0 ? (
                <Text style={{ backgroundColor: colors.white, borderRadius: radius.lg, padding: 14, fontWeight: "600", color: colors.ink }}>Nothing yet. Ask a grown-up to redeem a gift for you! 🎁</Text>
              ) : (
                v.giftedShares.map((g, i) => (
                  <View key={i} style={{ backgroundColor: colors.white, borderColor: kid.mint, borderWidth: 4, borderRadius: radius.lg, padding: 14, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                    <Text style={{ fontWeight: "700", fontSize: 16, color: colors.ink }}>You own a piece of {g.symbol}!</Text>
                    <Text style={{ fontFamily: "Courier", fontWeight: "800" }}>{formatMoney(g.amount, g.currency)}</Text>
                  </View>
                ))
              )}
            </View>
          </>
        )}
        <Button title="Sign out" kind="secondary" onPress={() => signOut()} />
      </ScrollView>
    </SafeAreaView>
  );
}
