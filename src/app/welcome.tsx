import { router } from "expo-router";
import { Image, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, H1, P } from "../components/ui";
import { colors, space } from "../lib/theme";

export default function Welcome() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas, padding: space.lg, justifyContent: "space-between" }}>
      <View style={{ marginTop: 48, gap: space.md }}>
        <Image
          source={require("../../assets/logo-horizontal-navy.png")}
          accessibilityLabel="GrowGift"
          style={{ width: 220, height: 47 }}
          resizeMode="contain"
        />
        <H1>GIFT A SHARE THAT GROWS, FOR THEIR FUTURE</H1>
        <P muted>
          Ever caught yourself thinking, &quot;I wish I&apos;d started investing earlier&quot;? Gift a piece of a share with a box of gifts
          that teach money lessons, as the start of their journey as an owner.
        </P>
      </View>
      <View style={{ gap: space.sm }}>
        <Button title="Create an account" onPress={() => router.push("/signup")} />
        <Button title="Log in" kind="secondary" onPress={() => router.push("/login")} />
        <Button title="Child login" kind="ribbon" onPress={() => router.push("/kid-login")} />
        <Button title="About GrowGift" kind="secondary" onPress={() => router.push("/about")} />
        <P muted style={{ fontSize: 12, textAlign: "center" }}>
          Terms and conditions apply. Investing involves risk. The value of shares can go down as well as up.
        </P>
      </View>
    </SafeAreaView>
  );
}
