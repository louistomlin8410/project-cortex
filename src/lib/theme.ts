export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "cortex.theme";

/** Browser UI colour (address bar etc.) per theme; matches --color-void. */
export const THEME_COLOR: Record<Theme, string> = { dark: "#06080b", light: "#f3f5f8" };

/**
 * Inlined into <head> so it runs before first paint: a saved choice wins,
 * otherwise follow the device's light/dark setting.
 */
export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: light)").matches?"light":"dark";document.documentElement.setAttribute("data-theme",t)}catch(e){}})()`;
