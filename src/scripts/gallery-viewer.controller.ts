/** @description Minimum horizontal touch movement that advances the media viewer. */
const MEDIA_SWIPE_MINIMUM_PX = 48;

/** @description Reserves the bottom of the player for the browser's native controls. */
const VIDEO_CONTROLS_STRIP_PX = 64;

/**
 * @description Adds a manual media viewer to the gallery's original-file links.
 * @remarks The native dialog owns focus containment, and only the selected item is loaded in the viewer.
 * @returns Nothing.
 */
export function initialiseGalleryViewer(): void {
  const root = document.querySelector<HTMLElement>('[data-gallery-media]');
  const dialog = root?.querySelector<HTMLDialogElement>(
    '[data-gallery-viewer]',
  );
  const stage = dialog?.querySelector<HTMLElement>('[data-gallery-stage]');
  const templateMedia = stage?.querySelector<
    HTMLImageElement | HTMLVideoElement
  >('[data-gallery-image], [data-gallery-video]');
  const status = stage?.querySelector<HTMLElement>('[data-gallery-status]');
  const position = dialog?.querySelector<HTMLElement>(
    '[data-gallery-position]',
  );
  const caption = dialog?.querySelector<HTMLElement>('[data-gallery-caption]');
  const close = dialog?.querySelector<HTMLButtonElement>(
    '#field-gallery-close',
  );
  const previous = dialog?.querySelector<HTMLButtonElement>(
    '#field-gallery-previous',
  );
  const next = dialog?.querySelector<HTMLButtonElement>('#field-gallery-next');
  const triggers = Array.from(
    root?.querySelectorAll<HTMLAnchorElement>('[data-gallery-trigger]') ?? [],
  );

  if (
    !dialog ||
    typeof dialog.showModal !== 'function' ||
    !stage ||
    !templateMedia ||
    !status ||
    !position ||
    !caption ||
    !close ||
    !previous ||
    !next ||
    triggers.length === 0
  ) {
    return;
  }

  let media = templateMedia;
  let currentIndex = 0;
  let opener: HTMLAnchorElement | undefined;
  let scrollBeforeOpen = 0;
  let backdropPressed = false;
  let swipeStart: Touch | undefined;

  /**
   * @description Sets the responsive hint to the rendered width of the contained photograph.
   * @returns Nothing.
   */
  const updateImageSize = (): void => {
    if (!dialog.open || !(media instanceof HTMLImageElement)) {
      return;
    }

    const width = Number(media.getAttribute('width'));
    const height = Number(media.getAttribute('height'));
    const containedWidth =
      width > 0 && height > 0 && stage.clientHeight > 0
        ? Math.min(stage.clientWidth, stage.clientHeight * (width / height))
        : stage.clientWidth;

    if (containedWidth > 0) {
      media.sizes = `${Math.ceil(containedWidth)}px`;
    }
  };

  /**
   * @description Stops playback if the current selection is a video.
   * @returns Nothing.
   */
  const pauseVideo = (): void => {
    if (media instanceof HTMLVideoElement && !media.paused) {
      media.pause();
    }
  };

  /**
   * @description Releases the previous selection and restores the styled, source-free markup.
   * @returns The media element for the current selection.
   */
  const resetMedia = (): HTMLImageElement | HTMLVideoElement => {
    const previousMedia = media;
    const replacement = templateMedia.cloneNode() as typeof templateMedia;
    pauseVideo();
    previousMedia.replaceWith(replacement);
    media = replacement;

    if (
      previousMedia instanceof HTMLVideoElement &&
      previousMedia.hasAttribute('src')
    ) {
      previousMedia.removeAttribute('src');
      previousMedia.removeAttribute('poster');
      previousMedia.load();
    }

    return replacement;
  };

  /**
   * @description Selects one item, wrapping in the original gallery order.
   * @param index Index to display, before wrapping.
   * @returns Nothing.
   */
  const showMedia = (index: number): void => {
    currentIndex =
      ((index % triggers.length) + triggers.length) % triggers.length;
    const trigger = triggers[currentIndex];

    if (!trigger) {
      return;
    }

    const selection = resetMedia();
    const {
      gallerySrc,
      gallerySrcset,
      galleryTitle,
      galleryWidth,
      galleryHeight,
      galleryPoster,
    } = trigger.dataset;
    const isVideo = selection instanceof HTMLVideoElement;

    position.textContent = `${currentIndex + 1} / ${triggers.length}`;
    caption.textContent = galleryTitle ?? '';
    status.textContent = isVideo ? '' : 'Cargando foto…';
    status.hidden = isVideo;
    stage.setAttribute('aria-busy', String(!isVideo));

    if (galleryWidth && galleryHeight) {
      selection.setAttribute('width', galleryWidth);
      selection.setAttribute('height', galleryHeight);
    }

    selection.addEventListener(
      'error',
      () => {
        if (media === selection && dialog.open) {
          selection.hidden = true;
          status.textContent = isVideo
            ? 'No se pudo cargar el video.'
            : 'No se pudo cargar la foto.';
          status.hidden = false;
          stage.setAttribute('aria-busy', 'false');
        }
      },
      { once: true },
    );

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
      selection.addEventListener(
        'load',
        () => {
          if (media === selection && dialog.open) {
            selection.hidden = false;
            status.hidden = true;
            stage.setAttribute('aria-busy', 'false');
          }
        },
        { once: true },
      );

      updateImageSize();
      if (gallerySrcset) {
        selection.srcset = gallerySrcset;
      }
    }

    selection.src = gallerySrc || trigger.href;
  };

  /**
   * @description Checks whether a pointer event targets the backdrop outside the dialog box.
   * @param event Pointer interaction with the dialog or its backdrop.
   * @returns Whether the event is outside the dialog box.
   */
  const isBackdrop = (event: MouseEvent): boolean => {
    const { left, right, top, bottom } = dialog.getBoundingClientRect();
    return (
      event.target === dialog &&
      (event.clientX < left ||
        event.clientX >= right ||
        event.clientY < top ||
        event.clientY >= bottom)
    );
  };

  const resize =
    templateMedia instanceof HTMLImageElement &&
    typeof ResizeObserver === 'function'
      ? new ResizeObserver(updateImageSize)
      : undefined;

  /**
   * @description Pauses any video immediately before dismissing the gallery viewer.
   * @returns Nothing.
   */
  const dismissViewer = (): void => {
    pauseVideo();
    dialog.close();
  };

  for (const [index, trigger] of triggers.entries()) {
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-controls', dialog.id);
    trigger.addEventListener('click', (event) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        dialog.open
      ) {
        return;
      }

      scrollBeforeOpen = window.scrollY;
      dialog.showModal();
      event.preventDefault();
      opener = trigger;
      showMedia(index);
      resize?.observe(stage);
      close.focus({ preventScroll: true });
    });
  }

  previous.disabled = next.disabled = triggers.length < 2;
  previous.addEventListener('click', () => showMedia(currentIndex - 1));
  next.addEventListener('click', () => showMedia(currentIndex + 1));
  close.addEventListener('click', dismissViewer);
  dialog.addEventListener('cancel', pauseVideo);
  dialog.addEventListener('keydown', (event) => {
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

    const direction =
      event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0;

    if (direction && triggers.length > 1) {
      event.preventDefault();
      showMedia(currentIndex + direction);
    }
  });

  dialog.addEventListener('pointerdown', (event) => {
    backdropPressed = isBackdrop(event);
  });
  dialog.addEventListener('click', (event) => {
    if (backdropPressed && isBackdrop(event)) {
      dismissViewer();
    }

    backdropPressed = false;
  });

  /**
   * @description Identifies touches that may be using the native video controls.
   * @remarks Browser controls do not expose a consistent event target, so the lower strip of the player is reserved.
   * @param touch The starting touch in viewport coordinates.
   * @returns Whether the touch is within the reserved player strip.
   */
  const startsOnVideoControls = (touch: Touch): boolean => {
    if (
      !(media instanceof HTMLVideoElement) ||
      !media.controls ||
      media.hidden
    ) {
      return false;
    }

    const { left, right, top, bottom } = media.getBoundingClientRect();
    return (
      touch.clientX >= left &&
      touch.clientX <= right &&
      touch.clientY >= Math.max(top, bottom - VIDEO_CONTROLS_STRIP_PX) &&
      touch.clientY <= bottom
    );
  };

  stage.addEventListener(
    'touchstart',
    (event) => {
      const touch = event.touches.length === 1 ? event.touches.item(0) : null;
      swipeStart =
        touch && !document.fullscreenElement && !startsOnVideoControls(touch)
          ? touch
          : undefined;
    },
    { capture: true, passive: true },
  );
  stage.addEventListener(
    'touchend',
    (event) => {
      const start = swipeStart;
      const end = event.changedTouches.item(0);
      swipeStart = undefined;

      if (
        !start ||
        !end ||
        end.identifier !== start.identifier ||
        event.touches.length ||
        document.fullscreenElement ||
        triggers.length < 2
      ) {
        return;
      }

      const horizontal = end.clientX - start.clientX;
      const vertical = end.clientY - start.clientY;

      if (
        Math.abs(horizontal) >= MEDIA_SWIPE_MINIMUM_PX &&
        Math.abs(horizontal) > Math.abs(vertical)
      ) {
        showMedia(currentIndex + (horizontal < 0 ? 1 : -1));
      }
    },
    { capture: true, passive: true },
  );
  stage.addEventListener('touchcancel', () => {
    swipeStart = undefined;
  });

  dialog.addEventListener('close', () => {
    if (dialog.open) {
      return;
    }

    resize?.disconnect();
    backdropPressed = false;
    swipeStart = undefined;
    resetMedia();
    stage.setAttribute('aria-busy', 'false');

    if (opener?.isConnected) {
      opener.focus({ preventScroll: true });
    }

    if (window.scrollY !== scrollBeforeOpen) {
      window.scrollTo({ top: scrollBeforeOpen, behavior: 'instant' });
    }

    opener = undefined;
  });
}
