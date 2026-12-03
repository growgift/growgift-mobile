// GrowGift design tokens: navy + sand on white, matching frontend/tailwind.config.ts.
// Key names (leaf, ribbon, mint) are kept from the earlier palette so screens did not need
// renaming; read them as: leaf = brand navy, ribbon = sand accent, mint = soft sand tint.
export const colors = {
  ink: "#0F1C2E",
  canvas: "#FFFFFF",
  leaf: "#0F1C2E",
  leafDeep: "#243B5C",
  ribbon: "#DCC9B8",
  mint: "#F6F1EC",
  white: "#FFFFFF",
  muted: "#5B6778",
  line: "#E6DED5",
  bronze: "#8F6540",
  bad: "#B3261E",
  badBg: "#FCEBE9",
  warnBg: "#FFF3DC",
  goodBg: "#E3F4EA",
  infoBg: "#EEF3FA",
};
// Playful palette used only on the child screens.
export const kid = {
  sky: "#DCEEFF",
  sun: "#FFE9A8",
  mint: "#D5F5E3",
  coral: "#FFD9D2",
  grape: "#E8DEFF",
  blue: "#2E6BE6",
};
export const radius = { sm: 8, md: 14, lg: 22, xl: 32 };
export const space = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };
export const fonts = { display: "Georgia", body: undefined as string | undefined, mono: "Courier" };
