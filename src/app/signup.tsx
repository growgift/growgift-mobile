import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { Banner, Button, Field, H2, P, Screen } from "../components/ui";
import { api } from "../lib/api";
import { friendly } from "../lib/errors";
import { MIN_PASSWORD_LENGTH, validateSignup } from "../lib/signup";

// One short form for everyone (website review, comment 6). A delivery address is asked for later, at checkout.
export default function Signup() {
  const [firstName, setFirstName] = useState("");
  const [familyName, setFamilyName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [dob, setDob] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const errors = validateSignup({ firstName, familyName, email, phone, dateOfBirth: dob, password });
  const err = (k: keyof typeof errors) => (touched ? errors[k] ?? null : null);

  async function submit() {
    setTouched(true);
    setError(null);
    if (Object.keys(errors).length > 0) return;
    setBusy(true);
    try {
      const r = await api.register({
        email: email.trim(),
        password,
        role: "buyer",
        firstName: firstName.trim(),
        familyName: familyName.trim(),
        phone: phone.trim(),
        dateOfBirth: dob,
      });
      setDone(r.message || "Check your email to verify your account, then sign in.");
    } catch (e) {
      setError(friendly(e));
    } finally {
      setBusy(false);
    }
  }

  if (done)
    return (
      <Screen>
        <H2>Almost there</H2>
        <Banner tone="good">{done}</Banner>
        <Button title="Go to sign in" onPress={() => router.replace("/login")} />
      </Screen>
    );

  return (
    <Screen>
      <H2>Create your account, it&apos;s quick</H2>
      {error && <Banner tone="bad">{error}</Banner>}
      <View style={{ flexDirection: "row", gap: 12 }}>
        <View style={{ flex: 1 }}><Field label="First name" value={firstName} onChangeText={setFirstName} autoCapitalize="words" autoComplete="given-name" error={err("firstName")} /></View>
        <View style={{ flex: 1 }}><Field label="Family name" value={familyName} onChangeText={setFamilyName} autoCapitalize="words" autoComplete="family-name" error={err("familyName")} /></View>
      </View>
      <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoComplete="email" error={err("email")} />
      <Field label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" autoComplete="tel" placeholder="04xx xxx xxx" error={err("phone")} />
      <Field label="Date of birth (YYYY-MM-DD)" value={dob} onChangeText={setDob} keyboardType="numbers-and-punctuation" placeholder="1988-05-20" maxLength={10} error={err("dateOfBirth")} />
      <Field
        label={`Password (${MIN_PASSWORD_LENGTH}+ characters)`}
        value={password}
        onChangeText={setPassword}
        secureTextEntry={!showPassword}
        autoComplete="new-password"
        error={err("password")}
      />
      <Button title={showPassword ? "Hide password" : "Show password"} kind="secondary" onPress={() => setShowPassword((v) => !v)} />
      <Button title="Create account" onPress={submit} busy={busy} />
      <P muted style={{ fontSize: 12 }}>If you will receive or redeem a gift, we will ask you to verify your identity after you sign in.</P>
    </Screen>
  );
}
