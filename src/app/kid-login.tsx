import { router } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "../lib/api";
import { friendly } from "../lib/errors";
import { kid, radius, space, colors } from "../lib/theme";

// Child-friendly sign-in. Same endpoint as the grown-up login: login code as the user name, PIN as the password.
export default function KidLogin() {
  const [code, setCode] = useState("");
  const [pin, setPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (!code || !pin || busy) return;
    setBusy(true);
    setError(null);
    try {
      await api.login({ email: code, password: pin });
      router.replace("/");
    } catch (e) {
      setError(friendly(e, "Oops! That code or PIN didn't match. Ask a grown-up to check it with you."));
    } finally {
      setBusy(false);
    }
  }

  const input = {
    textAlign: "center" as const,
    fontFamily: "Courier",
    fontSize: 32,
    fontWeight: "700" as const,
    borderRadius: radius.lg,
    paddingVertical: 14,
    color: colors.ink,
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: kid.sky }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.lg }} keyboardShouldPersistTaps="handled">
          <View style={{ alignItems: "center", gap: space.sm, marginTop: space.md }}>
            <Text style={{ fontSize: 88 }} accessibilityElementsHidden>🐷</Text>
            <Text accessibilityRole="header" style={{ fontFamily: "Georgia", fontSize: 34, fontWeight: "800", color: colors.ink, textAlign: "center" }}>
              Hi there, money explorer!
            </Text>
            <Text style={{ fontSize: 17, color: colors.ink, textAlign: "center" }}>Type your secret code and PIN to see your jars.</Text>
          </View>

          <View style={{ backgroundColor: colors.white, borderRadius: radius.xl, borderWidth: 4, borderColor: kid.blue, padding: space.lg, gap: space.md }}>
            <Text style={{ fontWeight: "800", color: kid.blue, textAlign: "center", fontSize: 16 }}>🔑 Your login code</Text>
            <TextInput
              accessibilityLabel="Login code"
              value={code}
              onChangeText={(t) => setCode(t.replace(/\D/g, "").slice(0, 6))}
              keyboardType="number-pad"
              autoComplete="off"
              placeholder="000000"
              placeholderTextColor="#9AA4B2"
              style={[input, { backgroundColor: kid.sky, letterSpacing: 6 }]}
            />
            <Text style={{ fontWeight: "800", color: kid.blue, textAlign: "center", fontSize: 16 }}>🔒 Your secret PIN</Text>
            <View>
              <TextInput
                accessibilityLabel="PIN"
                value={pin}
                onChangeText={(t) => setPin(t.replace(/\D/g, "").slice(0, 6))}
                keyboardType="number-pad"
                secureTextEntry={!showPin}
                autoComplete="off"
                placeholder="••••"
                placeholderTextColor="#9AA4B2"
                style={[input, { backgroundColor: kid.sun, letterSpacing: 8 }]}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={showPin ? "Hide PIN" : "Show PIN"}
                onPress={() => setShowPin((v) => !v)}
                style={{ position: "absolute", right: 14, top: 0, bottom: 0, justifyContent: "center" }}
              >
                <Text style={{ fontSize: 26 }}>{showPin ? "🙈" : "👀"}</Text>
              </Pressable>
            </View>

            {error && (
              <View accessibilityRole="alert" style={{ backgroundColor: kid.coral, padding: 12, borderRadius: radius.md }}>
                <Text style={{ textAlign: "center", fontWeight: "600", color: colors.ink }}>{error}</Text>
              </View>
            )}

            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: !code || !pin || busy, busy }}
              onPress={submit}
              style={{ backgroundColor: kid.blue, borderRadius: 999, paddingVertical: 16, alignItems: "center", opacity: !code || !pin || busy ? 0.4 : 1 }}
            >
              <Text style={{ color: colors.white, fontSize: 22, fontWeight: "800" }}>{busy ? "Checking…" : "Let's go! 🚀"}</Text>
            </Pressable>
          </View>

          <Pressable accessibilityRole="button" onPress={() => router.replace("/login")}>
            <Text style={{ textAlign: "center", color: colors.bronze, fontWeight: "700" }}>Grown-up? Sign in here instead</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
