// Accessibility widget settings: each one is a class on <html>, styled in app/accessibility.css.
// Shared by the widget and by the inline boot script in the root layout, which re-applies the
// saved classes before first paint so a returning visitor never sees the default look flash.

export const A11Y_STORAGE_KEY = "ownit-a11y";

export const TOGGLE_CLASSES = {
  contrast: "a11y-contrast",
  grayscale: "a11y-grayscale",
  links: "a11y-links",
  readable: "a11y-readable",
  spacing: "a11y-spacing",
  noMotion: "a11y-no-motion",
  cursor: "a11y-cursor",
  focus: "a11y-focus",
} as const;

export type ToggleKey = keyof typeof TOGGLE_CLASSES;

/** Root font-size per step; step 0 is the browser default. */
export const TEXT_STEPS = [100, 110, 125, 150] as const;

export type A11ySettings = { textStep: number } & Record<ToggleKey, boolean>;

export const DEFAULT_SETTINGS: A11ySettings = {
  textStep: 0,
  contrast: false,
  grayscale: false,
  links: false,
  readable: false,
  spacing: false,
  noMotion: false,
  cursor: false,
  focus: false,
};

const TEXT_CLASSES = TEXT_STEPS.map((_, i) => `a11y-text-${i}`).slice(1);
const ALL_CLASSES = [...TEXT_CLASSES, ...Object.values(TOGGLE_CLASSES)];

function classesFor(s: A11ySettings): string[] {
  const classes: string[] = [];
  if (s.textStep > 0) classes.push(`a11y-text-${s.textStep}`);
  for (const key of Object.keys(TOGGLE_CLASSES) as ToggleKey[]) {
    if (s[key]) classes.push(TOGGLE_CLASSES[key]);
  }
  return classes;
}

export function applySettings(s: A11ySettings) {
  const root = document.documentElement.classList;
  root.remove(...ALL_CLASSES);
  root.add(...classesFor(s));
}

export function readSettings(): A11ySettings {
  try {
    const saved = JSON.parse(localStorage.getItem(A11Y_STORAGE_KEY) ?? "null");
    if (!saved || typeof saved !== "object") return DEFAULT_SETTINGS;
    const s: A11ySettings = { ...DEFAULT_SETTINGS };
    const step = Number(saved.textStep);
    if (Number.isInteger(step) && step >= 0 && step < TEXT_STEPS.length) s.textStep = step;
    for (const key of Object.keys(TOGGLE_CLASSES) as ToggleKey[]) s[key] = saved[key] === true;
    return s;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(s: A11ySettings) {
  try {
    localStorage.setItem(A11Y_STORAGE_KEY, JSON.stringify(s));
  } catch {
    // Private mode or blocked storage: the settings still apply for this page view.
  }
}

/** Pauses autoplaying media; called whenever "stop animations" is on. */
export function pauseAutoplayMedia() {
  document.querySelectorAll("video").forEach((video) => {
    if (!video.paused) video.pause();
    video.autoplay = false;
  });
}

/** Inline <head> script: same logic as readSettings + applySettings, in plain ES5. */
export const A11Y_BOOT_SCRIPT = `(function(){try{var s=JSON.parse(localStorage.getItem(${JSON.stringify(
  A11Y_STORAGE_KEY,
)})||"null");if(!s||typeof s!=="object")return;var c=document.documentElement.classList,m=${JSON.stringify(
  TOGGLE_CLASSES,
)},t=s.textStep,k;if(t>0&&t<${TEXT_STEPS.length}&&t%1===0)c.add("a11y-text-"+t);for(k in m)if(s[k]===true)c.add(m[k])}catch(e){}})()`;
