// Demo-only: which token each MUI palette slot should come from, to show next to the real theme values.
export const paletteMap = [
  ["primary.main", "semanticColor.surface.action.actionPrimary"],
  ["primary.contrastText", "semanticColor.content.action.onActionPrimary"],
  ["secondary.main", "semanticColor.surface.action.actionSecondary"],
  ["secondary.contrastText", "semanticColor.content.action.onActionSecondary"],
  ["error.main", "semanticColor.surface.negative.negativePrimary"],
  ["error.contrastText", "semanticColor.content.negative.onNegativePrimary"],
  ["background.default", "semanticColor.surface.general.generalDefault"],
  ["background.paper", "semanticColor.surface.general.generalRised"],
  ["text.primary", "semanticColor.content.general.generalSecondary"],
  ["text.secondary", "semanticColor.content.action.actionTertiary"],
  ["divider", "semanticColor.border.general.generalPrimary"],
];

export const get = (obj, path) => path.split(".").reduce((o, key) => o?.[key], obj);
