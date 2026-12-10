/** @description Defines the appearance choices shared by the bootstrap and theme manager. */
export const SITE_THEMES = Object.freeze({
  light: Object.freeze({
    label: 'Claro',
    colourScheme: 'light',
  } as const),
  dark: Object.freeze({
    label: 'Oscuro',
    colourScheme: 'dark',
  } as const),
});

/** @description Identifies the local preference shared by all pages on the same origin. */
export const SITE_THEME_STORAGE_KEY = 'bq-rincon.theme';

/** @description Maps each system colour scheme to its default site theme. */
export const SITE_THEME_SYSTEM_DEFAULTS = Object.freeze({
  light: 'light',
  dark: 'dark',
} as const satisfies Readonly<
  Record<'light' | 'dark', keyof typeof SITE_THEMES>
>);

/**
 * @description Checks whether a value identifies a published site theme.
 * @param value Preference obtained from browser storage or the document.
 * @returns Whether the preference is a key in the published catalogue.
 */
export function isSiteThemeId(
  value: unknown,
): value is keyof typeof SITE_THEMES {
  return typeof value === 'string' && Object.hasOwn(SITE_THEMES, value);
}
