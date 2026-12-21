const hindiNames: Record<string, string> = {
  Tomato: 'टमाटर', Chili: 'मिर्च', Paddy: 'धान', Cotton: 'कपास', Soybean: 'सोयाबीन',
  Wheat: 'गेहूँ', Maize: 'मक्का', Groundnut: 'मूँगफली', Sugarcane: 'गन्ना', Onion: 'प्याज़',
};

export function cropLabel(name: string, locale: string) {
  return locale === 'hi' ? hindiNames[name] ?? name : name;
}
