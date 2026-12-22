import * as WebBrowser from "expo-web-browser";
import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useRef, useState } from "react";
import { Image, Pressable, Text } from "react-native";
import { Banner, Button, Card, Chip, Field, H1, H2, P, Row, Screen } from "../../components/ui";
import { collections, type Company } from "../../lib/collections";
import { US_ONLY_NOTE, filterRows, screenerRows } from "../../lib/screener";
import { api, newKey, type DeliveryMethod } from "../../lib/api";
import { friendly } from "../../lib/errors";
import {
  AMOUNT_PRESETS,
  CURRENCY,
  DEFAULT_AMOUNT,
  GIFT_BOX,
  MAX_AMOUNT,
  MIN_AMOUNT,
  GIFT_BOX_BUNDLE_PRICE,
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
  const params = useLocalSearchParams<{ symbol?: string; name?: string }>();
  const [share, setShare] = useState<Company | null>(params.symbol ? { symbol: params.symbol, name: params.name ?? params.symbol, blurb: "" } : null);
  const [mode, setMode] = useState<"choose" | "interests" | "screener">("choose");
  const [slug, setSlug] = useState(collections[0].slug);
  const [step, setStep] = useState<"amount" | "details">("amount");
  const [search, setSearch] = useState("");
  const [etfOnly, setEtfOnly] = useState(false);
  const [postageKnown, setPostageKnown] = useState(false);
  const symbol = share?.symbol;
  const name = share?.name;
  const rows = useMemo(() => screenerRows(), []);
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
  const breakdown = method ? giftBreakdown(method, valid ? dollars : MIN_AMOUNT, postageKnown) : null;

  // Postage is added only once a delivery address is known (saved on the account).
  async function loadAddress() {
    try {
      const me = await api.me();
      setPostageKnown(method === "Physical" && !!me.shippingAddress);
    } catch {
      setPostageKnown(false);
    }
  }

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

  // Step 1: how to gift. Select buttons sit inside each card, no prices, no Back on the first screen.
  if (!method)
    return (
      <Screen>
        <P muted style={{ textAlign: "right" }}>Step 1 of 3</P>
        <H1>How would you like to gift?</H1>
        <Card style={{ borderColor: colors.leaf, borderWidth: 2 }}>
          <Text style={{ fontSize: 12, fontWeight: "800", letterSpacing: 1.2, color: colors.bronze }}>PHYSICAL GIFT BOX · PREFERRED &amp; MOST POPULAR</Text>
          <Image source={require("../../../assets/gift-box-outside.jpg")} accessibilityLabel="The GrowGift gift box with a chocolate ribbon and gold tag" style={{ width: "100%", aspectRatio: 4 / 3, borderRadius: radius.md }} resizeMode="cover" />
          <H2>{GIFT_BOX.name}</H2>
          <P muted>An unforgettable physical unboxing, made to celebrate their ownership milestone.</P>
          {BOX_BULLETS.map((b) => <P key={b}>{`✓  ${b}`}</P>)}
          <Button title="Select Physical Box" onPress={() => { setMethod("Physical"); }} />
        </Card>
        <Card>
          <Text style={{ fontSize: 12, fontWeight: "800", letterSpacing: 1.2, color: colors.muted }}>DIGITAL VIA EMAIL · NEED IT LAST-MINUTE?</Text>
          <H2>Instant Digital Gift</H2>
          <P muted>No physical gift box. Just the digital share gift and a unique redemption code, delivered straight to their email inbox.</P>
          <P>• Delivered instantly by email</P>
          <P>• Digital gift and redemption code only (no keepsake box)</P>
          <Button title="Select Digital Gift" onPress={() => setMethod("Email")} />
        </Card>
      </Screen>
    );

  // Step 2: which share. Two pages: choose how to browse, then interests or screener.
  if (!share) {
    const back = <Button title="Back" kind="secondary" onPress={() => (mode === "choose" ? setMethod(null) : setMode("choose"))} />;
    if (mode === "choose")
      return (
        <Screen>
          <P muted style={{ textAlign: "right" }}>Step 2 of 3</P>
          <H1>Which share will start their story?</H1>
          <P muted>Choose how you want to discover their very first piece of a company.</P>
          <Card style={{ borderColor: colors.leaf, borderWidth: 2 }}>
            <Text style={{ fontSize: 12, fontWeight: "800", letterSpacing: 1.2, color: colors.bronze }}>RECOMMENDED · MOST POPULAR</Text>
            <H2>Interests &amp; Hobbies</H2>
            <P muted>Curated companies that kids know and love, matched to their passions.</P>
            <Button title="Browse by Interests →" onPress={() => setMode("interests")} />
          </Card>
          <Card>
            <H2>Advanced Stock Screener</H2>
            <P muted>Search and compare our vetted list of shares and ETFs to find the ideal starter share.</P>
            <Button title="Open Stock Screener →" kind="secondary" onPress={() => setMode("screener")} />
          </Card>
          <P muted style={{ fontSize: 12 }}>{US_ONLY_NOTE}</P>
          {back}
        </Screen>
      );
    if (mode === "interests") {
      const active = collections.find((c) => c.slug === slug) ?? collections[0];
      return (
        <Screen>
          <P muted style={{ textAlign: "right" }}>Step 2 of 3</P>
          <H1>Whose story are you gifting?</H1>
          <Row style={{ flexWrap: "wrap" }}>
            {collections.map((c) => <Chip key={c.slug} label={`${c.emoji} ${c.name}`} selected={c.slug === active.slug} onPress={() => setSlug(c.slug)} />)}
          </Row>
          {active.companies.map((co) => (
            <Card key={co.symbol}>
              <P muted>{co.symbol}</P>
              <H2>{co.name}</H2>
              <P muted>{co.blurb}</P>
              <Button title="Select Share" onPress={() => { setShare(co); setStep("amount"); }} />
            </Card>
          ))}
          <P muted style={{ fontSize: 12 }}>{US_ONLY_NOTE}</P>
          {back}
        </Screen>
      );
    }
    const shown = filterRows(rows, { text: search, category: "All", kind: etfOnly ? "ETF" : "All", sort: "name" });
    return (
      <Screen>
        <P muted style={{ textAlign: "right" }}>Step 2 of 3</P>
        <H1>Find the perfect share to gift</H1>
        <Field label="Search stock or brand" value={search} onChangeText={setSearch} autoCapitalize="none" placeholder="e.g. Apple, Disney, Nike" />
        <Row>
          <Chip label="Shares and ETFs" selected={!etfOnly} onPress={() => setEtfOnly(false)} />
          <Chip label="ETFs only" selected={etfOnly} onPress={() => setEtfOnly(true)} />
        </Row>
        {shown.map((r) => (
          <Card key={r.symbol}>
            <P muted>{`${r.symbol} · ${r.kind} · ${r.category}`}</P>
            <H2>{r.name}</H2>
            <P muted>{r.hook}</P>
            <Button title="Select Share" onPress={() => { setShare({ symbol: r.symbol, name: r.name, blurb: r.hook }); setStep("amount"); }} />
          </Card>
        ))}
        {shown.length === 0 && <P muted>Nothing matches. Try a different search.</P>}
        <P muted style={{ fontSize: 12 }}>{`Showing ${shown.length} of ${rows.length} vetted shares and ETFs. ${US_ONLY_NOTE} Live prices and performance are not shown yet.`}</P>
        {back}
      </Screen>
    );
  }

  const physical = method === "Physical";
  const unitLabel = physical ? GIFT_BOX.name : "Instant Digital Gift";

  // Step 3: amount, one-row summary.
  if (step === "amount")
    return (
      <Screen>
        <P muted style={{ textAlign: "right" }}>Step 3 of 3</P>
        <H1>Do you want to invest more?</H1>
        <P muted>
          {physical
            ? `Every $${GIFT_BOX_BUNDLE_PRICE} gift box includes $${MIN_AMOUNT} of shares. Add more up to $${MAX_AMOUNT.toLocaleString("en-AU")}.`
            : `Every digital gift includes at least $${MIN_AMOUNT} of shares. Add more up to $${MAX_AMOUNT.toLocaleString("en-AU")}.`}
        </P>
        <Row>
          {AMOUNT_PRESETS.map((a) => (
            <Chip key={a} label={`$${a}`} selected={!custom && amount === a} onPress={() => { setCustom(""); setAmount(a); }} />
          ))}
        </Row>
        <Field label={`Custom amount (${CURRENCY})`} value={custom} onChangeText={setCustom} keyboardType="decimal-pad" placeholder="Custom" />
        {!valid && custom ? <Banner tone="warn">{`Amount must be between $${MIN_AMOUNT} and $${MAX_AMOUNT}.`}</Banner> : null}
        {breakdown && (
          <Card>
            <Text style={{ fontSize: 11, fontWeight: "800", letterSpacing: 1, color: colors.bronze }}>{unitLabel.toUpperCase()}</Text>
            <H2>{`${name} (${symbol}) Share`}</H2>
            <P muted>{`Includes $${valid ? dollars : MIN_AMOUNT} of shares`}</P>
            <P>{`Total payable: ${formatMoney(breakdown.total, CURRENCY)}`}</P>
          </Card>
        )}
        <P muted style={{ fontSize: 12 }}>You&apos;re buying a gift, not opening a brokerage account. The shares are bought when your recipient redeems, into an account in their own name. {US_ONLY_NOTE}</P>
        <Row style={{ justifyContent: "space-between" }}>
          <Button title="Back" kind="secondary" onPress={() => setShare(null)} />
          <Button title="Continue to checkout →" disabled={!valid} onPress={() => { void loadAddress(); setStep("details"); }} />
        </Row>
      </Screen>
    );

  // Checkout: who it is for, then a short price box, then pay.
  return (
    <Screen>
      <H1>Checkout</H1>
      {error && <Banner tone="bad">{error}</Banner>}
      {placedOrderId && error && <P muted>Your order is saved in My gifts. You can finish paying from there.</P>}
      <H2>Who is it for?</H2>
      <Field label="Recipient's name" value={recipientName} onChangeText={setRecipientName} autoCapitalize="words" />
      {method === "Email" && <Field label="Recipient's email" value={recipientEmail} onChangeText={setRecipientEmail} keyboardType="email-address" />}
      <Field label="Gift message (optional)" value={message} onChangeText={setMessage} multiline autoCapitalize="sentences" maxLength={140} />

      {breakdown && (
        <Card style={{ borderRadius: radius.lg }}>
          {physical ? (
            <P>{`Gift box (includes $${Math.min(dollars, MIN_AMOUNT)} shares): ${formatMoney(breakdown.bundle, CURRENCY)}`}</P>
          ) : (
            <P>{`Digital gift shares: ${formatMoney(breakdown.shares, CURRENCY)}`}</P>
          )}
          {breakdown.extraShares > 0 && <P>{`Additional shares: ${formatMoney(breakdown.extraShares, CURRENCY)}`}</P>}
          {(breakdown.fee > 0 || !physical) && <P>{`${physical ? "Postage (standard delivery)" : "Service fee"}: ${formatMoney(breakdown.fee, CURRENCY)}`}</P>}
          {physical && breakdown.fee === 0 && <P muted style={{ fontSize: 12 }}>Postage is added once you have a delivery address saved in Profile.</P>}
          <H2>{`Total: ${formatMoney(breakdown.total, CURRENCY)}`}</H2>
        </Card>
      )}
      <Row style={{ justifyContent: "space-between" }}>
        <Button title="Back" kind="secondary" onPress={() => setStep("amount")} />
        <Button title="Pay securely" kind="ribbon" onPress={pay} busy={busy} />
      </Row>
      <P muted style={{ fontSize: 12 }}>Payment is handled on Stripe&apos;s secure page. Your redemption code is sent by email.</P>
    </Screen>
  );
}
