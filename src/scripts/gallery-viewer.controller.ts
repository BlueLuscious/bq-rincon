/** @description Minimum horizontal touch movement that advances the media viewer. */
const MEDIA_SWIPE_MINIMUM_PX = 48;

/** @description Reserves the bottom of the player for the browser's native controls. */
const VIDEO_CONTROLS_STRIP_PX = 64;

/**
 * @description Owns selection, playback and focus for one manually operated gallery dialog.
 * @remarks The native dialog contains focus; only the selected item receives a media source.
 */
class GalleryViewerController {
  /** @description Native dialog presented on top of the gallery. */
  readonly #dialog: HTMLDialogElement;

  /** @description Display area used to size media and read touch gestures. */
  readonly #stage: HTMLElement;

  /** @description Original source-free markup cloned when the selection changes or closes. */
  readonly #templateMedia: HTMLImageElement | HTMLVideoElement;

  /** @description Boundary for media loading and error feedback. */
  readonly #status: HTMLElement;

  /** @description Indicator of the active item's position in the full sequence. */
  readonly #position: HTMLElement;

  /** @description Caption and accessible playback label for the active item. */
  readonly #caption: HTMLElement;

  /** @description Control that dismisses the viewer and receives initial focus. */
  readonly #closeButton: HTMLButtonElement;

  /** @description Control that selects the preceding item. */
  readonly #previousButton: HTMLButtonElement;

  /** @description Control that selects the following item. */
  readonly #nextButton: HTMLButtonElement;

  /** @description Gallery links in their original visual and reading order. */
  readonly #triggers: readonly HTMLAnchorElement[];

  /** @description Observer that adjusts the active photograph's sizing hint while open. */
  readonly #resize?: ResizeObserver;

  /** @description Media currently mounted in the stage, with or without an active source. */
  #media: HTMLImageElement | HTMLVideoElement;

  /** @description Index of the selected item in the gallery sequence. */
  #currentIndex = 0;

  /** @description Thumbnail that opened the native dialog and receives restored focus. */
  #opener?: HTMLAnchorElement;

  /** @description Page scroll position before the dialog opened. */
  #scrollBeforeOpen = 0;

  /** @description Whether the current pointer interaction started outside the modal box. */
  #backdropPressed = false;

  /** @description Starting touch for a possible horizontal media swipe. */
  #swipeStart?: Touch;

  /**
   * @description Creates a controller for the verified controls, media and links of one gallery.
   * @param dialog Native modal dialog.
   * @param stage Region used to display the current selection.
   * @param templateMedia Original image or video without a source.
   * @param status Feedback element for media loading and errors.
   * @param position Active item count indicator.
   * @param caption Active item caption.
   * @param closeButton Focus target and dismissal control.
   * @param previousButton Previous-item control.
   * @param nextButton Next-item control.
   * @param triggers Gallery links in their original order.
   * @returns Nothing.
   */
  constructor(
    dialog: HTMLDialogElement,
    stage: HTMLElement,
    templateMedia: HTMLImageElement | HTMLVideoElement,
    status: HTMLElement,
    position: HTMLElement,
    caption: HTMLElement,
    closeButton: HTMLButtonElement,
    previousButton: HTMLButtonElement,
    nextButton: HTMLButtonElement,
    triggers: readonly HTMLAnchorElement[],
  ) {
    this.#dialog = dialog;
    this.#stage = stage;
    this.#templateMedia = templateMedia;
    this.#status = status;
    this.#position = position;
    this.#caption = caption;
    this.#closeButton = closeButton;
    this.#previousButton = previousButton;
    this.#nextButton = nextButton;
    this.#triggers = triggers;
    this.#media = templateMedia;

    if (
      templateMedia instanceof HTMLImageElement &&
      typeof ResizeObserver === 'function'
    ) {
      this.#resize = new ResizeObserver(this.#updateImageSize);
    }
  }

  /**
   * @description Enhances the original-file links and attaches modal controls.
   * @returns Nothing.
   */
  initialise(): void {
    for (const trigger of this.#triggers) {
      trigger.setAttribute('aria-haspopup', 'dialog');
      trigger.setAttribute('aria-controls', this.#dialog.id);
      trigger.addEventListener('click', this.#handleTriggerClick);
    }

    this.#previousButton.disabled = this.#nextButton.disabled =
      this.#triggers.length < 2;
    this.#previousButton.addEventListener('click', this.#handlePrevious);
    this.#nextButton.addEventListener('click', this.#handleNext);
    this.#closeButton.addEventListener('click', this.#dismissViewer);
    this.#dialog.addEventListener('cancel', this.#pauseVideo);
    this.#dialog.addEventListener('keydown', this.#handleKeydown);
    this.#dialog.addEventListener('pointerdown', this.#handlePointerDown);
    this.#dialog.addEventListener('click', this.#handleDialogClick);
    this.#dialog.addEventListener('close', this.#handleClose);
    this.#stage.addEventListener('touchstart', this.#handleTouchStart, {
      capture: true,
      passive: true,
    });
    this.#stage.addEventListener('touchend', this.#handleTouchEnd, {
      capture: true,
      passive: true,
    });
    this.#stage.addEventListener('touchcancel', this.#handleTouchCancel);
  }

  /**
   * @description Sets the responsive hint to the rendered width of the contained photograph.
   * @returns Nothing.
   */
  readonly #updateImageSize = (): void => {
    if (!this.#dialog.open || !(this.#media instanceof HTMLImageElement)) {
      return;
    }

    /** @description Intrinsic width exposed by the current photograph. */
    const width = Number(this.#media.getAttribute('width'));
    /** @description Intrinsic height exposed by the current photograph. */
    const height = Number(this.#media.getAttribute('height'));
    /** @description Width occupied by the photograph when fitted inside the stage. */
    const containedWidth =
      width > 0 && height > 0 && this.#stage.clientHeight > 0
        ? Math.min(
            this.#stage.clientWidth,
            this.#stage.clientHeight * (width / height),
          )
        : this.#stage.clientWidth;

    if (containedWidth > 0) {
      this.#media.sizes = `${Math.ceil(containedWidth)}px`;
    }
  };

  /**
   * @description Stops playback if the current selection is a video.
   * @returns Nothing.
   */
  readonly #pauseVideo = (): void => {
    if (this.#media instanceof HTMLVideoElement && !this.#media.paused) {
      this.#media.pause();
    }
  };

  /**
   * @description Releases the previous selection and restores the styled, source-free markup.
   * @remarks Replacing the element separates stale load and error events from the new selection.
   * @returns The media element for the current selection.
   */
  #resetMedia(): HTMLImageElement | HTMLVideoElement {
    /** @description Previous rendered item, which can still hold a network or playback source. */
    const previousMedia = this.#media;
    /** @description New item that inherits only the original markup. */
    const replacement = this.#templateMedia.cloneNode() as
      HTMLImageElement | HTMLVideoElement;
    this.#pauseVideo();
    previousMedia.replaceWith(replacement);
    this.#media = replacement;

    if (
      previousMedia instanceof HTMLVideoElement &&
      previousMedia.hasAttribute('src')
    ) {
      previousMedia.removeAttribute('src');
      previousMedia.removeAttribute('poster');
      previousMedia.load();
    }

    return replacement;
  }

  /**
   * @description Selects one item, wrapping in the original gallery order.
   * @param index Index to display, before wrapping.
   * @returns Nothing.
   */
  #showMedia(index: number): void {
    this.#currentIndex =
      ((index % this.#triggers.length) + this.#triggers.length) %
      this.#triggers.length;
    /** @description Gallery link that owns the incoming item's metadata. */
    const trigger = this.#triggers[this.#currentIndex];

    if (!trigger) {
      return;
    }

    /** @description Source-free element mounted for this item. */
    const selection = this.#resetMedia();
    /** @description Source, sizing and labelling metadata supplied by the gallery link. */
    const {
      gallerySrc,
      gallerySrcset,
      galleryTitle,
      galleryWidth,
      galleryHeight,
      galleryPoster,
    } = trigger.dataset;
    /** @description Whether the selection exposes native playback controls instead of image loading feedback. */
    const isVideo = selection instanceof HTMLVideoElement;

    this.#position.textContent = `${this.#currentIndex + 1} / ${this.#triggers.length}`;
    this.#caption.textContent = galleryTitle ?? '';
    this.#status.textContent = isVideo ? '' : 'Cargando foto…';
    this.#status.hidden = isVideo;
    this.#stage.setAttribute('aria-busy', String(!isVideo));

    if (galleryWidth && galleryHeight) {
      selection.setAttribute('width', galleryWidth);
      selection.setAttribute('height', galleryHeight);
    }

    selection.addEventListener('error', this.#handleMediaError, { once: true });

    if (isVideo) {
      selection.setAttribute(
        'aria-label',
        galleryTitle ?? 'Video de la galería',
      );
      if (galleryPoster) {
        selection.poster = galleryPoster;
      }
      selection.preload = 'metadata';
      selection.hidden = false;
    } else {
      selection.alt = trigger.querySelector('img')?.alt ?? galleryTitle ?? '';
      selection.addEventListener('load', this.#handleImageLoad, { once: true });

      this.#updateImageSize();
      if (gallerySrcset) {
        selection.srcset = gallerySrcset;
      }
    }

    selection.src = gallerySrc || trigger.href;
  }

  /**
   * @description Replaces a failed active selection with a legible error message.
   * @param event Error event scoped to the media element that failed.
   * @returns Nothing.
   */
  readonly #handleMediaError = (event: Event): void => {
    if (this.#media !== event.currentTarget || !this.#dialog.open) {
      return;
    }

    this.#media.hidden = true;
    this.#status.textContent =
      this.#media instanceof HTMLVideoElement
        ? 'No se pudo cargar el video.'
        : 'No se pudo cargar la foto.';
    this.#status.hidden = false;
    this.#stage.setAttribute('aria-busy', 'false');
  };

  /**
   * @description Reveals a loaded photograph only if it is still the active selection.
   * @param event Load event scoped to the completed photograph.
   * @returns Nothing.
   */
  readonly #handleImageLoad = (event: Event): void => {
    if (this.#media !== event.currentTarget || !this.#dialog.open) {
      return;
    }

    this.#media.hidden = false;
    this.#status.hidden = true;
    this.#stage.setAttribute('aria-busy', 'false');
  };

  /**
   * @description Opens the native modal for an unmodified primary thumbnail activation.
   * @remarks Modified clicks keep their native link actions.
   * @param event Click received by a gallery link.
   * @returns Nothing.
   */
  readonly #handleTriggerClick = (event: MouseEvent): void => {
    /** @description Trigger that owns this interaction and later receives restored focus. */
    const trigger = event.currentTarget;

    if (
      !(trigger instanceof HTMLAnchorElement) ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      this.#dialog.open
    ) {
      return;
    }

    this.#scrollBeforeOpen = window.scrollY;
    this.#dialog.showModal();
    event.preventDefault();
    this.#opener = trigger;
    this.#showMedia(this.#triggers.indexOf(trigger));
    this.#resize?.observe(this.#stage);
    this.#closeButton.focus({ preventScroll: true });
  };

  /**
   * @description Selects the media preceding the current selection.
   * @returns Nothing.
   */
  readonly #handlePrevious = (): void => {
    this.#showMedia(this.#currentIndex - 1);
  };

  /**
   * @description Selects the media following the current selection.
   * @returns Nothing.
   */
  readonly #handleNext = (): void => {
    this.#showMedia(this.#currentIndex + 1);
  };

  /**
   * @description Handles gallery arrow keys without intercepting native video controls.
   * @param event Keyboard event from within the dialog.
   * @returns Nothing.
   */
  readonly #handleKeydown = (event: KeyboardEvent): void => {
    if (
      event.defaultPrevented ||
      event.target instanceof HTMLVideoElement ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.repeat
    ) {
      return;
    }

    /** @description Index delta for the supported unmodified keys. */
    const direction =
      event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0;

    if (direction && this.#triggers.length > 1) {
      event.preventDefault();
      this.#showMedia(this.#currentIndex + direction);
    }
  };

  /**
   * @description Checks whether a pointer event targets the backdrop outside the dialog box.
   * @param event Pointer interaction with the dialog or its backdrop.
   * @returns Whether the event is outside the dialog box.
   */
  #isBackdrop(event: MouseEvent): boolean {
    /** @description Dialog edges in the event's viewport coordinate system. */
    const { left, right, top, bottom } = this.#dialog.getBoundingClientRect();
    return (
      event.target === this.#dialog &&
      (event.clientX < left ||
        event.clientX >= right ||
        event.clientY < top ||
        event.clientY >= bottom)
    );
  }

  /**
   * @description Records whether the pointer initially pressed on the backdrop.
   * @param event Beginning of a pointer interaction with the viewer.
   * @returns Nothing.
   */
  readonly #handlePointerDown = (event: PointerEvent): void => {
    this.#backdropPressed = this.#isBackdrop(event);
  };

  /**
   * @description Dismisses the viewer only when a click begins and ends on the backdrop.
   * @param event Click received by or bubbling through the dialog.
   * @returns Nothing.
   */
  readonly #handleDialogClick = (event: MouseEvent): void => {
    if (this.#backdropPressed && this.#isBackdrop(event)) {
      this.#dismissViewer();
    }

    this.#backdropPressed = false;
  };

  /**
   * @description Identifies touches that may be using the native video controls.
   * @remarks Browser controls do not expose a consistent event target, so the lower strip of the player is reserved.
   * @param touch The starting touch in viewport coordinates.
   * @returns Whether the touch is within the reserved player strip.
   */
  #startsOnVideoControls(touch: Touch): boolean {
    if (
      !(this.#media instanceof HTMLVideoElement) ||
      !this.#media.controls ||
      this.#media.hidden
    ) {
      return false;
    }

    /** @description Video edges in the touch's viewport coordinate system. */
    const { left, right, top, bottom } = this.#media.getBoundingClientRect();
    return (
      touch.clientX >= left &&
      touch.clientX <= right &&
      touch.clientY >= Math.max(top, bottom - VIDEO_CONTROLS_STRIP_PX) &&
      touch.clientY <= bottom
    );
  }

  /**
   * @description Records single-touch gestures that do not belong to native player controls.
   * @param event Start of a touch interaction in the stage.
   * @returns Nothing.
   */
  readonly #handleTouchStart = (event: TouchEvent): void => {
    /** @description Only touch eligible to begin a gallery swipe. */
    const touch = event.touches.length === 1 ? event.touches.item(0) : null;
    this.#swipeStart =
      touch &&
      !document.fullscreenElement &&
      !this.#startsOnVideoControls(touch)
        ? touch
        : undefined;
  };

  /**
   * @description Advances by one item if the completed gesture is a horizontal swipe.
   * @param event End of a touch interaction in the stage.
   * @returns Nothing.
   */
  readonly #handleTouchEnd = (event: TouchEvent): void => {
    /** @description Remembered touch eligible to start media navigation. */
    const start = this.#swipeStart;
    /** @description Touch ending the matching single-touch gesture. */
    const end = event.changedTouches.item(0);
    this.#swipeStart = undefined;

    if (
      !start ||
      !end ||
      end.identifier !== start.identifier ||
      event.touches.length ||
      document.fullscreenElement ||
      this.#triggers.length < 2
    ) {
      return;
    }

    /** @description Horizontal movement of the touch in CSS pixels. */
    const horizontal = end.clientX - start.clientX;
    /** @description Vertical movement of the touch in CSS pixels. */
    const vertical = end.clientY - start.clientY;

    if (
      Math.abs(horizontal) >= MEDIA_SWIPE_MINIMUM_PX &&
      Math.abs(horizontal) > Math.abs(vertical)
    ) {
      this.#showMedia(this.#currentIndex + (horizontal < 0 ? 1 : -1));
    }
  };

  /**
   * @description Discards a gesture cancelled by the browser.
   * @returns Nothing.
   */
  readonly #handleTouchCancel = (): void => {
    this.#swipeStart = undefined;
  };

  /**
   * @description Pauses any video immediately before dismissing the gallery viewer.
   * @returns Nothing.
   */
  readonly #dismissViewer = (): void => {
    this.#pauseVideo();
    this.#dialog.close();
  };

  /**
   * @description Releases the current selection and restores focus and scroll position on close.
   * @remarks Ignores a queued close event if the dialog has already been reopened.
   * @returns Nothing.
   */
  readonly #handleClose = (): void => {
    if (this.#dialog.open) {
      return;
    }

    this.#resize?.disconnect();
    this.#backdropPressed = false;
    this.#swipeStart = undefined;
    this.#resetMedia();
    this.#stage.setAttribute('aria-busy', 'false');

    if (this.#opener?.isConnected) {
      this.#opener.focus({ preventScroll: true });
    }

    if (window.scrollY !== this.#scrollBeforeOpen) {
      window.scrollTo({ top: this.#scrollBeforeOpen, behavior: 'instant' });
    }

    this.#opener = undefined;
  };
}

/**
 * @description Initialises the viewer when the native dialog and its shared markup are available.
 * @remarks The original links remain usable when progressive enhancement is unavailable.
 * @returns Nothing.
 */
export function initialiseGalleryViewer(): void {
  /** @description Gallery boundary containing the links and their dialog. */
  const root = document.querySelector<HTMLElement>('[data-gallery-media]');

  if (!root || root.dataset.galleryViewerOwned !== undefined) {
    return;
  }

  /** @description Native dialog used to display the selected media. */
  const dialog = root.querySelector<HTMLDialogElement>('[data-gallery-viewer]');
  /** @description Display area within the native dialog. */
  const stage = dialog?.querySelector<HTMLElement>('[data-gallery-stage]');
  /** @description Original source-free media used to mount and clear the current item. */
  const templateMedia = stage?.querySelector<
    HTMLImageElement | HTMLVideoElement
  >('[data-gallery-image], [data-gallery-video]');
  /** @description Display element for media feedback. */
  const status = stage?.querySelector<HTMLElement>('[data-gallery-status]');
  /** @description Display element for the selected item's count. */
  const position = dialog?.querySelector<HTMLElement>(
    '[data-gallery-position]',
  );
  /** @description Display element for the selected item's caption. */
  const caption = dialog?.querySelector<HTMLElement>('[data-gallery-caption]');
  /** @description Native dialog dismissal control. */
  const closeButton = dialog?.querySelector<HTMLButtonElement>(
    '#field-gallery-close',
  );
  /** @description Control for the previous selection. */
  const previousButton = dialog?.querySelector<HTMLButtonElement>(
    '#field-gallery-previous',
  );
  /** @description Control for the next selection. */
  const nextButton = dialog?.querySelector<HTMLButtonElement>(
    '#field-gallery-next',
  );
  /** @description Original-file links in their display order. */
  const triggers = Array.from(
    root.querySelectorAll<HTMLAnchorElement>('[data-gallery-trigger]'),
  );

  if (
    !dialog ||
    typeof dialog.showModal !== 'function' ||
    !stage ||
    !templateMedia ||
    !status ||
    !position ||
    !caption ||
    !closeButton ||
    !previousButton ||
    !nextButton ||
    triggers.length === 0
  ) {
    return;
  }

  root.dataset.galleryViewerOwned = '';
  new GalleryViewerController(
    dialog,
    stage,
    templateMedia,
    status,
    position,
    caption,
    closeButton,
    previousButton,
    nextButton,
    triggers,
  ).initialise();
}
