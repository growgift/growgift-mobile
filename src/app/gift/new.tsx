import * as WebBrowser from "expo-web-browser";
import { router, useLocalSearchParams } from "expo-router";
import { useRef, useState } from "react";
import { Pressable, Text } from "react-native";
import { Banner, Button, Card, Chip, Field, H1, H2, P, Row, Screen } from "../../components/ui";
import { api, newKey, type DeliveryMethod } from "../../lib/api";
import { friendly } from "../../lib/errors";
import {
  AMOUNT_PRESETS,
  CURRENCY,
  DEFAULT_AMOUNT,
  GIFT_BOX,
  MAX_AMOUNT,
  MIN_AMOUNT,
  POSTAL_FEE,
  SERVICE_FEE,
  giftBreakdown,
  isValidAmount,
} from "../../lib/giftPricing";
import { fingerprintOf, getAttempt, rememberOrder, type Store } from "../../lib/orderAttempt";
import { formatMoney } from "../../lib/portfolio";
import { useSession } from "../../lib/session";
import { colors, radius } from "../../lib/theme";

// In-memory only: a retry within this screen reuses the same order instead of creating another.
function memoryStore(): Store {
  const m = new Map<string, string>();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) };
}

const BOX_BULLETS = [
  "Embossed share certificate featuring both giver and receiver names",
  "Personalised greeting card with your own note",
  "Designed to spark lifelong financial education",
  "Thoughtful tools to build healthy money habits early",
  "Curated fun extras and an Investor Welcome Guide",
  "Tracked delivery straight to the giver's or receiver's doorstep",
];

export default function NewGift() {
  const { symbol, name } = useLocalSearchParams<{ symbol: string; name?: string }>();
  const { session } = useSession();
  const store = useRef(memoryStore()).current;
  const [amount, setAmount] = useState<number>(DEFAULT_AMOUNT);
  const [custom, setCustom] = useState("");
  const [method, setMethod] = useState<DeliveryMethod | null>(null);
  const [recipientName, setRecipientName] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [placedOrderId, setPlacedOrderId] = useState<string | null>(null);

  const dollars = custom ? Number(custom) : amount;
  const valid = isValidAmount(dollars);
  const breakdown = method ? giftBreakdown(method, valid ? dollars : 0) : null;

  async function pay() {
    setError(null);
    if (!symbol) return setError("Choose a company first.");
    if (!method) return setError("Choose how you would like to gift.");
    if (!valid) return setError(`Choose an amount between $${MIN_AMOUNT} and $${MAX_AMOUNT}.`);
    if (!recipientName.trim()) return setError("Who is the gift for?");
    if (method === "Email" && !/^\S+@\S+\.\S+$/.test(recipientEmail.trim())) return setError("Enter the recipient's email address.");
    setBusy(true);
    try {
      // A retry (failed payment start, double tap) reuses the order already created for these exact details.
      const boxSku = method === "Physical" ? GIFT_BOX.sku : null;
      const fp = fingerprintOf({
        symbol,
        amount: dollars,
        method,
        recipientName: recipientName.trim(),
        recipientEmail: method === "Email" ? recipientEmail.trim() : null,
        message: message.trim(),
        boxSku,
      });
      let attempt = getAttempt(store, fp, newKey);
      if (!attempt.orderId) {
        const order = await api.createGiftOrder({
          symbol,
          amount: dollars,
          currency: CURRENCY,
          recipientName: recipientName.trim(),
          message: message.trim(),
          deliveryMethod: method,
          boxSku: boxSku ?? undefined,
          recipientEmail: recipientEmail.trim(),
          idempotencyKey: attempt.idempotencyKey,
        });
        attempt = rememberOrder(store, attempt, order.id);
      }
      setPlacedOrderId(attempt.orderId);
      const url = await api.createCheckoutSession(attempt.orderId!);
      // Stripe's hosted page: card, Apple Pay and Google Pay. Card details never touch this app.
      await WebBrowser.openBrowserAsync(url);
      router.replace("/(tabs)/gifts");
    } catch (e) {
      const code = (e as { code?: string }).code;
      setError(code === "shipping_address.required" ? "Add a shipping address in Profile before ordering a gift box." : friendly(e));
    } finally {
      setBusy(false);
    }
  }

  if (session && !session.billingOk)
    return (
      <Screen>
        <Banner tone="warn">Your subscription needs attention before you can send new gifts.</Banner>
        <Button title="Manage subscription" onPress={() => router.push("/subscription")} />
      </Screen>
    );

  // Step 1: how to gift. Gift box first, digital below it. No Back button on the first screen.
  if (!method)
    return (
      <Screen>
        <H1>How would you like to gift?</H1>
        <Pressable accessibilityRole="button" accessibilityLabel="Physical Gift Box" onPress={() => setMethod("Physical")} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
          <Card style={{ borderColor: colors.leaf, borderWidth: 2 }}>
            <Text style={{ fontSize: 12, fontWeight: "800", letterSpacing: 1.2, color: colors.bronze }}>PHYSICAL GIFT BOX · MOST POPULAR</Text>
            {/* Replace the emoji with a photo once the gift-box photography is ready. */}
            <Text style={{ fontSize: 56, textAlign: "center" }}>🎁</Text>
            <H2>{GIFT_BOX.name}</H2>
            <P muted>An unforgettable physical unboxing, made to celebrate their ownership milestone.</P>
            {BOX_BULLETS.map((b) => <P key={b}>{`✓  ${b}`}</P>)}
            <P muted>{`$${GIFT_BOX.price} gift box + shares from $${MIN_AMOUNT} + $${POSTAL_FEE} postage`}</P>
          </Card>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Digital via email" onPress={() => setMethod("Email")} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
          <Card>
            <Text style={{ fontSize: 12, fontWeight: "800", letterSpacing: 1.2, color: colors.muted }}>DIGITAL VIA EMAIL · NEED IT LAST-MINUTE?</Text>
            <H2>Instant Digital Gift</H2>
            <P muted>No physical gift box. Just the digital share gift and a unique redemption code, delivered straight to their email inbox.</P>
            <P>• Delivered by email</P>
            <P>• Digital gift and redemption code only (no keepsake box)</P>
            <P muted>{`Shares from $${MIN_AMOUNT} + $${SERVICE_FEE} service fee`}</P>
          </Card>
        </Pressable>
      </Screen>
    );

  return (
    <Screen>
      <H2>{name ?? symbol}</H2>
      <Row style={{ justifyContent: "space-between" }}>
        <P>{method === "Physical" ? GIFT_BOX.name : "Instant Digital Gift"}</P>
        <Pressable accessibilityRole="button" onPress={() => setMethod(null)}>
          <Text style={{ color: colors.bronze, fontWeight: "700" }}>Change</Text>
        </Pressable>
      </Row>
      {error && <Banner tone="bad">{error}</Banner>}
      {placedOrderId && error && <P muted>Your order is saved in My gifts. You can finish paying from there.</P>}

      <H2>Do you want to invest more?</H2>
      <P muted>{`Every gift starts with $${MIN_AMOUNT} of shares. Any amount from $${MIN_AMOUNT} to $${MAX_AMOUNT} ${CURRENCY} works.`}</P>
      <Row>
        {AMOUNT_PRESETS.map((a) => (
          <Chip key={a} label={`$${a}`} selected={!custom && amount === a} onPress={() => { setCustom(""); setAmount(a); }} />
        ))}
      </Row>
      <Field label={`Or enter an amount (${CURRENCY})`} value={custom} onChangeText={setCustom} keyboardType="decimal-pad" placeholder="e.g. 75" />

      <H2>Who is it for?</H2>
      <Field label="Recipient's name" value={recipientName} onChangeText={setRecipientName} autoCapitalize="words" />
      {method === "Email" && <Field label="Recipient's email" value={recipientEmail} onChangeText={setRecipientEmail} keyboardType="email-address" />}
      <Field label="Message (optional)" value={message} onChangeText={setMessage} multiline autoCapitalize="sentences" maxLength={140} />

      {breakdown && (
        <Card style={{ borderRadius: radius.lg }}>
          <P>{`Shares: ${formatMoney(breakdown.shares, CURRENCY)}`}</P>
          {breakdown.box > 0 && <P>{`Gift box: ${formatMoney(breakdown.box, CURRENCY)}`}</P>}
          <P>{`${method === "Physical" ? "Postage" : "Service fee"}: ${formatMoney(breakdown.fee, CURRENCY)}`}</P>
          <H2>{`Total: ${formatMoney(breakdown.total, CURRENCY)}`}</H2>
        </Card>
      )}
      <Button title="Continue to payment" kind="ribbon" onPress={pay} busy={busy} />
      <P muted style={{ fontSize: 12 }}>Payment is handled on Stripe&apos;s secure page. Shares are bought when the gift is redeemed.</P>
    </Screen>
  );
}
