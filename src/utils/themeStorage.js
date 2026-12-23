import { notifyCloudContentChanged } from "./cloudStorage";

export const DEFAULT_THEME = {
  bgPrimary: "#080808",
  bgSecondary: "#0e0e0e",
  bgCard: "#121212",
  textPrimary: "#f5f5f5",
  textSecondary: "#b8b8b8",
  textMuted: "#929292",
  heading: "#f5f5f5",
  accent: "#16a8f5",
};

const STORAGE_KEY = "artfolio-theme";
const SETTINGS_KEY = "artfolio_settings";

const CSS_VARIABLES = {
  bgPrimary: "--bg-primary",
  bgSecondary: "--bg-secondary",
  bgCard: "--bg-card",
  textPrimary: "--text-primary",
  textSecondary: "--text-secondary",
  textMuted: "--text-muted",
  heading: "--text-heading",
  accent: "--accent",
};

const OBSIDIAN_THEME = {
  ...DEFAULT_THEME,
  bgPrimary: "#000000",
  bgSecondary: "#070707",
  bgCard: "#101010",
  textPrimary: "#ffffff",
  textSecondary: "#dedede",
  textMuted: "#aaaaaa",
  heading: "#ffffff",
};

const LIGHT_THEME = {
  bgPrimary: "#f4f6f8",
  bgSecondary: "#ffffff",
  bgCard: "#ffffff",
  textPrimary: "#171a1f",
  textSecondary: "#424a55",
  textMuted: "#687382",
  heading: "#101820",
  accent: "#087fbd",
};

let systemColorQuery = null;
let systemColorHandler = null;

export function loadTheme() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    return { ...DEFAULT_THEME, ...(saved || {}) };
  } catch {
    return { ...DEFAULT_THEME };
  }
}

export function applyTheme(theme) {
  if (typeof document === "undefined") return;

  const root = document.documentElement;
  Object.entries(CSS_VARIABLES).forEach(([key, variable]) => {
    root.style.setProperty(variable, theme[key] || DEFAULT_THEME[key]);
  });

  root.style.setProperty(
    "--accent-hover",
    theme.accent || DEFAULT_THEME.accent
  );
  root.style.setProperty(
    "--accent-bg",
    `${theme.accent || DEFAULT_THEME.accent}1f`
  );
}

export function saveTheme(theme) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(theme));
  notifyCloudContentChanged();
  applyTheme(theme);
}

export function resetTheme() {
  localStorage.removeItem(STORAGE_KEY);
  applyTheme(DEFAULT_THEME);
  return { ...DEFAULT_THEME };
}

function getSystemTheme() {
  if (typeof window === "undefined" || !window.matchMedia) {
    return { ...DEFAULT_THEME };
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? { ...DEFAULT_THEME }
    : { ...LIGHT_THEME };
}

function stopFollowingSystemTheme() {
  if (systemColorQuery && systemColorHandler) {
    if (systemColorQuery.removeEventListener) {
      systemColorQuery.removeEventListener("change", systemColorHandler);
    } else if (systemColorQuery.removeListener) {
      systemColorQuery.removeListener(systemColorHandler);
    }
  }
  systemColorQuery = null;
  systemColorHandler = null;
}

function followSystemTheme() {
  if (typeof window === "undefined" || !window.matchMedia) return;

  stopFollowingSystemTheme();
  systemColorQuery = window.matchMedia("(prefers-color-scheme: dark)");
  systemColorHandler = (event) => {
    // Apply the OS preference immediately without changing the saved selection.
    applyTheme(event.matches ? DEFAULT_THEME : LIGHT_THEME);
  };

  if (systemColorQuery.addEventListener) {
    systemColorQuery.addEventListener("change", systemColorHandler);
  } else if (systemColorQuery.addListener) {
    // Compatibility with older browsers.
    systemColorQuery.addListener(systemColorHandler);
  }
}

export function applyAppearancePreference(preference = "dark") {
  let theme;

  if (preference === "obsidian") {
    stopFollowingSystemTheme();
    theme = OBSIDIAN_THEME;
  } else if (preference === "system") {
    theme = getSystemTheme();
    followSystemTheme();
  } else {
    stopFollowingSystemTheme();
    theme = DEFAULT_THEME;
  }

  saveTheme({ ...theme });
  return { ...theme };
}

export function initializeTheme() {
  // A custom Design & Appearance theme takes priority over the general
  // dashboard appearance preference. This keeps the selected palette active
  // on the public homepage and project pages after a reload.
  try {
    const customTheme = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (customTheme && typeof customTheme === "object") {
      stopFollowingSystemTheme();
      const theme = { ...DEFAULT_THEME, ...customTheme };
      applyTheme(theme);
      return theme;
    }
  } catch {
    // Fall back to the general appearance preference when custom data is invalid.
  }

  let preference = "dark";
  try {
    const settings = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "null");
    preference = settings?.appearance || "dark";
  } catch {
    preference = "dark";
  }

  return applyAppearancePreference(preference);
}
