/**
 * @description Controls the progressive visibility of the native return-to-top link.
 */
class BackToTopObserver {
  /** @description Return action whose visibility follows the page boundary. */
  readonly #action: HTMLElement;

  /** @description Introductory region used to decide when a return action becomes useful. */
  readonly #boundary: HTMLElement;

  /** @description Sticky header height excluded from the observer viewport. */
  readonly #headerOffset: number;

  /**
   * @description Creates the visibility controller for one return action and page boundary.
   * @param action Return action being progressively enhanced.
   * @param boundary Introductory region that controls visibility.
   * @param headerOffset Sticky header height excluded from the observer viewport.
   */
  constructor(
    action: HTMLElement,
    boundary: HTMLElement,
    headerOffset: number,
  ) {
    this.#action = action;
    this.#boundary = boundary;
    this.#headerOffset = headerOffset;
  }

  /**
   * @description Establishes the initial state and observes subsequent boundary visibility changes.
   * @remarks Read the boundary and set visibility before enabling rendering, so initialisation cannot animate a state change.
   * @returns Nothing.
   */
  initialise(): void {
    this.#setVisible(
      this.#boundary.getBoundingClientRect().bottom <= this.#headerOffset,
    );

    /** @description Observes the boundary below the sticky header. */
    const observer = new IntersectionObserver(this.#handleIntersection, {
      rootMargin: `-${this.#headerOffset}px 0px 0px 0px`,
      threshold: 0,
    });

    observer.observe(this.#boundary);
    this.#action.dataset.backToTopReady = '';
  }

  /**
   * @description Shows the return action only after the boundary passes above the usable viewport.
   * @param entries Intersection changes reported for the page boundary.
   * @returns Nothing.
   */
  readonly #handleIntersection = (
    entries: readonly IntersectionObserverEntry[],
  ): void => {
    /** @description Uses the latest observation of the controller's only target. */
    const boundaryEntry = entries.at(-1);

    if (boundaryEntry) {
      this.#setVisible(
        !boundaryEntry.isIntersecting &&
          boundaryEntry.boundingClientRect.bottom <= this.#headerOffset,
      );
    }
  };

  /**
   * @description Reflects the requested visibility through a CSS-owned data state.
   * @param visible Whether the return action should accept interaction.
   * @returns Nothing.
   */
  #setVisible(visible: boolean): void {
    if (visible) {
      delete this.#action.dataset.backToTopHidden;
      return;
    }

    this.#action.dataset.backToTopHidden = '';
  }
}

/**
 * @description Initialises the unowned return action when the page declares a boundary.
 * @returns Nothing.
 */
export function initialiseBackToTopObserver(): void {
  /** @description Identifies the floating return action to enhance. */
  const action = document.querySelector<HTMLElement>('[data-back-to-top]');
  /** @description Supplies the threshold after which the return action is shown. */
  const boundary = document.querySelector<HTMLElement>(
    '[data-back-to-top-boundary]',
  );

  if (
    !action ||
    !boundary ||
    typeof IntersectionObserver !== 'function' ||
    action.dataset.backToTopReady !== undefined
  ) {
    return;
  }

  /** @description Measures the fixed top area excluded from observation. */
  const header = document.querySelector<HTMLElement>('.site-header');
  /** @description Preserves a native return link when the floating action cannot initialise. */
  const fallback = document.querySelector<HTMLElement>(
    '[data-back-to-top-fallback]',
  );

  new BackToTopObserver(
    action,
    boundary,
    header?.offsetHeight ?? 0,
  ).initialise();

  if (fallback) {
    fallback.hidden = true;
  }
}
