import {
  isSiteThemeId,
  SITE_THEMES,
  SITE_THEME_STORAGE_KEY,
  SITE_THEME_SYSTEM_DEFAULTS,
} from '../data/site-themes';

/**
 * @description Manages the explicit theme preference for one document.
 * @remarks An absent root attribute leaves the system preference in control of CSS.
 * The first-paint bootstrap applies any stored choice before this manager starts.
 */
export class ThemeManager {
  /** @description Owns the attribute that selects an explicit theme. */
  readonly #root: HTMLElement;

  /** @description Reports the current system colour scheme and changes to it. */
  readonly #systemTheme: MediaQueryList;

  /** @description Updates the presentation when the effective theme changes. */
  readonly #onChange: (theme: keyof typeof SITE_THEMES) => void;

  /** @description Holds the selected theme, or null when the system decides. */
  #preference: keyof typeof SITE_THEMES | null;

  /** @description Prevents duplicate document lifetime listeners. */
  #initialised = false;

  /** @description Retains a preference that could only be applied to this document. */
  #hasPageOnlyPreference = false;

  /**
   * @description Connects a theme manager to the root and its presentation.
   * @param root Document element previously handled by the theme bootstrap.
   * @param onChange Callback that presents the effective theme.
   * @returns A manager for this document.
   */
  constructor(
    root: HTMLElement,
    onChange: (theme: keyof typeof SITE_THEMES) => void,
  ) {
    /** @description Carries the explicit theme validated at first paint, if any. */
    const initialTheme = root.dataset.theme;

    this.#root = root;
    this.#systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
    this.#onChange = onChange;
    this.#preference = isSiteThemeId(initialTheme) ? initialTheme : null;
  }

  /**
   * @description Resolves the appearance currently presented by the document.
   * @returns The explicit theme, or the theme matching the system colour scheme.
   */
  get effectiveTheme(): keyof typeof SITE_THEMES {
    return (
      this.#preference ??
      SITE_THEME_SYSTEM_DEFAULTS[this.#systemTheme.matches ? 'dark' : 'light']
    );
  }

  /**
   * @description Presents the initial theme and observes relevant browser preference changes.
   * @returns Nothing.
   */
  initialise(): void {
    if (this.#initialised) {
      return;
    }

    this.#initialised = true;
    this.#systemTheme.addEventListener('change', this.#handleSystemChange);
    window.addEventListener('pageshow', this.#handlePageShow);
    this.#applyPreference();
  }

  /**
   * @description Applies and remembers a theme, or restores the system preference.
   * @param theme Explicit theme identifier, or null to follow the system.
   * @returns Nothing.
   */
  setPreference(theme: keyof typeof SITE_THEMES | null): void {
    this.#preference = theme;
    this.#applyPreference();

    try {
      if (theme === null) {
        window.localStorage.removeItem(SITE_THEME_STORAGE_KEY);
      } else {
        window.localStorage.setItem(SITE_THEME_STORAGE_KEY, theme);
      }

      this.#hasPageOnlyPreference = false;
    } catch {
      this.#hasPageOnlyPreference = true;
    }
  }

  /**
   * @description Reflects the choice in CSS and reports the effective theme.
   * @returns Nothing.
   */
  #applyPreference(): void {
    if (this.#preference === null) {
      delete this.#root.dataset.theme;
    } else if (this.#root.dataset.theme !== this.#preference) {
      this.#root.dataset.theme = this.#preference;
    }

    this.#onChange(this.effectiveTheme);
  }

  /**
   * @description Presents current system colours when no explicit preference is set.
   * @returns Nothing.
   */
  readonly #handleSystemChange = (): void => {
    if (this.#preference === null) {
      this.#onChange(this.effectiveTheme);
    }
  };

  /**
   * @description Restores the latest saved preference when returning to a cached document.
   * @param event Browser event describing whether the document was restored from history.
   * @returns Nothing.
   */
  readonly #handlePageShow = (event: PageTransitionEvent): void => {
    if (event.persisted && !this.#hasPageOnlyPreference) {
      try {
        /** @description Captures the preference saved by the most recent page. */
        const savedTheme = window.localStorage.getItem(SITE_THEME_STORAGE_KEY);

        this.#preference = isSiteThemeId(savedTheme) ? savedTheme : null;
      } catch {
        // The current document retains its preference when storage is unavailable.
      }
    }

    if (event.persisted) {
      this.#applyPreference();
    }
  };
}
