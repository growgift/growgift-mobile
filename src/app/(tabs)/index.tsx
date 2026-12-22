import { router } from "expo-router";
import { Image } from "react-native";
import { Button, H1, P, Screen } from "../../components/ui";

export default function Home() {
  return (
    <Screen>
      <H1>GIFT A SHARE. GROW THEIR FUTURE.</H1>
      <Image
        source={require("../../../assets/gift-box-inside.jpg")}
        accessibilityLabel="The GrowGift gift box, opened to show the share certificate, a small gift and a ribbon"
        style={{ width: "100%", aspectRatio: 1, borderRadius: 22 }}
        resizeMode="cover"
      />
      <P muted>
        Ever caught yourself thinking, &quot;I wish I&apos;d started investing earlier&quot;? Gift a piece of a share in a premium keepsake box that
        teaches money lessons, launching their journey as an owner.
      </P>
      <Button title="Buy a Gift →" onPress={() => router.push("/gift/new")} />
      <P muted style={{ fontSize: 12 }}>Terms and conditions apply.</P>
    </Screen>
  );
}
