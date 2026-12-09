import { router } from "expo-router";
import { useState } from "react";
import { Banner, Button, Field, H2, P, Screen } from "../components/ui";
import { api } from "../lib/api";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<"sent" | "unavailable" | "error" | null>(null);

  async function submit() {
    if (!/^\S+@\S+\.\S+$/.test(email.trim()) || busy) return;
    setBusy(true);
    setResult(null);
    try {
      setResult(await api.requestPasswordReset(email.trim()));
    } catch {
      setResult("error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <H2>Reset your password</H2>
      <P muted>Enter the email you signed up with and we&apos;ll send you a link to choose a new password.</P>
      <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoComplete="email" />
      {result === "sent" && <Banner tone="good">If an account exists for that email, a reset link is on its way. It can take a few minutes.</Banner>}
      {result === "unavailable" && <Banner tone="warn">Password reset isn&apos;t switched on yet. Please contact GrowGift support and we&apos;ll help you get back in.</Banner>}
      {result === "error" && <Banner tone="bad">Something went wrong. Please try again.</Banner>}
      <Button title="Send reset link" onPress={submit} busy={busy} disabled={!email} />
      <Button title="Back to sign in" kind="secondary" onPress={() => router.replace("/login")} />
    </Screen>
  );
}
