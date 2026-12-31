export interface MediaHubTheme {
  isDark: boolean;
  // Outer simulator workspace
  stageBg: string;
  topBarBg: string;
  topBarBorder: string;
  panelBg: string;
  panelBorder: string;
  // Phone inner surfaces
  phoneBg: string;
  barBg: string;
  barBorder: string;
  cardBg: string;
  cardHoverBg: string;
  cardElevatedBg: string;
  cardBorder: string;
  divider: string;
  // Inks
  text: string;
  textSecondary: string;
  muted: string;
  // Accents
  accent: string;
  accentText: string;
  accentUnderline: string;
  navPillBg: string;
  navPillText: string;
  navActiveLabel: string;
  iconBtnHover: string;
  chipBg: string;
  chipBorder: string;
  toggleOffTrack: string;
  toggleOffBorder: string;
  toggleOffThumb: string;
  toggleOnThumb: string;
  // Placeholder & chrome
  placeholderBg: string;
  placeholderBorder: string;
  placeholderIcon: string;
  placeholderText: string;
  statusBarBg: string;
  statusBarText: string;
  gestureBar: string;
  // Overlays
  bannerBg: string;
  bannerBorder: string;
  bannerText: string;
  bannerMuted: string;
  snackbarBg: string;
  snackbarText: string;
  // Control buttons (outside phone)
  controlBg: string;
  controlBorder: string;
  controlHover: string;
  controlText: string;
}

export function getMediaHubTheme(isDark: boolean): MediaHubTheme {
  if (isDark) {
    return {
      isDark: true,
      stageBg: 'bg-[#0B0C11]',
      topBarBg: 'bg-[#0F1017]',
      topBarBorder: 'border-white/10',
      panelBg: 'bg-[#12131B]',
      panelBorder: 'border-white/10',
      phoneBg: 'bg-[#0E0E13]',
      barBg: 'bg-[#121118]',
      barBorder: 'border-white/5',
      cardBg: 'bg-[#1A1922]',
      cardHoverBg: 'hover:bg-[#22212E]',
      cardElevatedBg: 'bg-[#1F1E28]',
      cardBorder: 'border-white/[0.06]',
      divider: 'bg-white/[0.06]',
      text: 'text-[#F2F1F6]',
      textSecondary: 'text-[#C7C5D2]',
      muted: 'text-[#9E9CAA]',
      accent: 'bg-[#B8B5E8]',
      accentText: 'text-[#C4C1F5]',
      accentUnderline: 'bg-[#B8B5E8]',
      navPillBg: 'bg-[#323045]',
      navPillText: 'text-[#C4C1F5]',
      navActiveLabel: 'text-white',
      iconBtnHover: 'hover:bg-white/10',
      chipBg: 'bg-[#2A2838]',
      chipBorder: 'border-white/15',
      toggleOffTrack: 'bg-[#262533]',
      toggleOffBorder: 'border-[#565468]',
      toggleOffThumb: 'bg-[#9E9CAA]',
      toggleOnThumb: 'bg-[#191825]',
      placeholderBg: 'bg-[#1B1A24]',
      placeholderBorder: 'border-white/10',
      placeholderIcon: 'text-[#9E9CAA]/70',
      placeholderText: 'text-[#C7C5D2]',
      statusBarBg: 'bg-[#121118]',
      statusBarText: 'text-[#F2F1F6]',
      gestureBar: 'bg-white/80',
      bannerBg: 'bg-[#232230]/95',
      bannerBorder: 'border-white/10',
      bannerText: 'text-[#F2F1F6]',
      bannerMuted: 'text-[#9E9CAA]',
      snackbarBg: 'bg-[#272635]/95 border-white/10',
      snackbarText: 'text-[#F2F1F6]',
      controlBg: 'bg-[#1A1B27]',
      controlBorder: 'border-white/10',
      controlHover: 'hover:border-[#B8B5E8]/40 hover:bg-[#232232]',
      controlText: 'text-[#F2F1F6]',
    };
  }

  return {
    isDark: false,
    stageBg: 'bg-[#FFFFFF]',
    topBarBg: 'bg-[#FFFFFF]',
    topBarBorder: 'border-slate-200',
    panelBg: 'bg-[#F5F5FA]',
    panelBorder: 'border-slate-200',
    phoneBg: 'bg-[#FFFFFF]',
    barBg: 'bg-[#F7F6FC]',
    barBorder: 'border-slate-200/80',
    cardBg: 'bg-[#F2F1F8]',
    cardHoverBg: 'hover:bg-[#E9E7F4]',
    cardElevatedBg: 'bg-[#ECEAF4]',
    cardBorder: 'border-[rgba(20,19,27,0.08)]',
    divider: 'bg-slate-200/80',
    text: 'text-[#14131B]',
    textSecondary: 'text-[#3A3847]',
    muted: 'text-[#5C5A6B]',
    accent: 'bg-[#544F9E]',
    accentText: 'text-[#544F9E]',
    accentUnderline: 'bg-[#544F9E]',
    navPillBg: 'bg-[#E4E1F9]',
    navPillText: 'text-[#2F2A6B]',
    navActiveLabel: 'text-[#14131B]',
    iconBtnHover: 'hover:bg-slate-200/70',
    chipBg: 'bg-slate-200/70',
    chipBorder: 'border-slate-300',
    toggleOffTrack: 'bg-slate-200',
    toggleOffBorder: 'border-slate-400',
    toggleOffThumb: 'bg-[#5C5A6B]',
    toggleOnThumb: 'bg-white',
    placeholderBg: 'bg-[#E7E5F0]',
    placeholderBorder: 'border-slate-300/80',
    placeholderIcon: 'text-[#6C6A7C]',
    placeholderText: 'text-[#6C6A7C]',
    statusBarBg: 'bg-[#F7F6FC]',
    statusBarText: 'text-[#14131B]',
    gestureBar: 'bg-[#14131B]/75',
    bannerBg: 'bg-white/95',
    bannerBorder: 'border-slate-200',
    bannerText: 'text-[#14131B]',
    bannerMuted: 'text-[#5C5A6B]',
    snackbarBg: 'bg-[#1D1C26] border-[#1D1C26]',
    snackbarText: 'text-[#F2F1F6]',
    controlBg: 'bg-[#FFFFFF]',
    controlBorder: 'border-slate-200',
    controlHover: 'hover:border-[#544F9E]/45 hover:bg-[#ECEAF6]',
    controlText: 'text-[#14131B]',
  };
}
