import {
  SITE_THEMES,
  SITE_THEME_STORAGE_KEY,
} from '../src/data/site-themes.ts';

/**
 * @description Serialises catalogue values for use as classic script literals.
 * @param {string | readonly string[]} value Catalogue key or list to emit.
 * @returns {string} A JavaScript literal safe to embed inside a script element.
 */
function serialiseScriptLiteral(value) {
  return JSON.stringify(value).replaceAll('<', '\\u003c');
}

/**
 * @description Applies only a recognised explicit theme preference before the body is parsed.
 * @remarks Leaving the attribute absent lets CSS follow the system preference if storage is unavailable.
 */
export const THEME_BOOTSTRAP_SCRIPT = `(() => {
  try {
    /** @description Holds the visitor's explicit preference when browser storage is available. */
    const preference = window.localStorage.getItem(${serialiseScriptLiteral(SITE_THEME_STORAGE_KEY)});

    if (${serialiseScriptLiteral(Object.keys(SITE_THEMES))}.includes(preference)) {
      document.documentElement.dataset.theme = preference;
    }
  } catch {
    // Keep the system preference when browser storage is unavailable.
  }
})();`;

/**
 * @description Injects the classic theme bootstrap into every generated document head.
 * @returns {import('astro').AstroIntegration} The Astro integration that also registers the inline CSP hash.
 */
export function themeBootstrapIntegration() {
  return {
    name: 'bq-theme-bootstrap',
    hooks: {
      /**
       * @description Registers the startup code before the page's deferred modules run.
       * @param {Parameters<NonNullable<import('astro').AstroIntegration['hooks']['astro:config:setup']>>[0]} context Astro build setup context.
       * @returns {void} Nothing after registering the startup code.
       */
      'astro:config:setup': ({ injectScript }) => {
        injectScript('head-inline', THEME_BOOTSTRAP_SCRIPT);
      },
    },
  };
}
