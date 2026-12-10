/** @description Sets the duration, in milliseconds, of the opacity crossfade between hero clips. */
const CROSSFADE_DURATION_MS = 420;

/** @description Sets how many seconds before the end of a clip the standby clip can begin loading. */
const PRELOAD_LEAD_SECONDS = 2;

/**
 * @description Alternates the decorative hero clips while playback is permitted.
 * @remarks One control owns playback and the crossfade; the outgoing frame stays visible until the incoming clip plays.
 * @returns Nothing.
 */
export function initialiseHeroBackground(): void {
  /** @description Provides the section whose visibility governs backdrop playback. */
  const hero = document.querySelector<HTMLElement>('[data-hero-background]');
  /** @description Provides the shared play and pause control for both clips. */
  const toggle = hero?.querySelector<HTMLButtonElement>('#hero-motion-toggle');
  /** @description Resolves the clips in their initial playback order. */
  const [first, second] =
    hero?.querySelectorAll<HTMLVideoElement>('[data-hero-video]') ?? [];

  if (
    !hero ||
    !toggle ||
    !first?.dataset.heroVideo ||
    !second?.dataset.heroVideo
  ) {
    return;
  }

  /** @description Reflects whether the visitor's motion preference permits playback. */
  const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
  /** @description Identifies the clip whose frame is fully presented. */
  let active = first;
  /** @description Identifies the next clip while it prepares or fades into view. */
  let incoming: HTMLVideoElement | undefined;
  /** @description Holds the transition so playback and fading can pause together. */
  let crossfade: Animation | undefined;
  /** @description Reflects whether the hero intersects the viewport. */
  let inView = false;
  /** @description Persists a user-requested pause across visibility changes. */
  let pausedByUser = false;
  /** @description Prevents automatic retries after a playback policy rejection. */
  let autoplayBlocked = false;

  /**
   * @description Checks whether the shared playback and animation may run.
   * @returns Whether the backdrop is visible and motion has not been paused or blocked.
   */
  const canPlay = (): boolean =>
    motion.matches &&
    inView &&
    !document.hidden &&
    !pausedByUser &&
    !autoplayBlocked;

  /**
   * @description Assigns a clip source only when playback or standby loading is needed.
   * @param clip The video to prepare.
   * @returns Nothing.
   */
  const prepareClip = (clip: HTMLVideoElement): void => {
    /** @description Provides the deferred media URL for this clip. */
    const source = clip.dataset.heroVideo;

    if (source && !clip.hasAttribute('src')) {
      clip.preload = 'auto';
      clip.src = source;
    }
  };

  /**
   * @description Synchronises the playback target and freezes any in-progress crossfade on pause.
   * @remarks A policy rejection retains the visible frame and requires the shared control to retry.
   * @returns Nothing.
   */
  const syncPlayback = (): void => {
    /** @description Identifies the clip that owns playback at this point in the transition. */
    const target = incoming ?? active;

    if (!canPlay() || target.error) {
      first.pause();
      second.pause();
      crossfade?.pause();
      return;
    }

    /**
     * @description Updates the shared control when the current playback request needs user activation.
     * @param error The rejection reported by the media element.
     * @returns Nothing.
     */
    const handlePlayRejection = (error: unknown): void => {
      if (
        target === (incoming ?? active) &&
        canPlay() &&
        error instanceof DOMException &&
        error.name === 'NotAllowedError'
      ) {
        autoplayBlocked = true;
        hero.dataset.heroMotionAvailable = '';
        toggle.setAttribute('aria-pressed', 'true');
        crossfade?.pause();
      }
    };

    prepareClip(target);
    void target.play().catch(handlePlayRejection);
  };

  /**
   * @description Makes the incoming clip fully visible and resets the previous clip for the next cycle.
   * @param clip The incoming clip that has finished fading in.
   * @returns Nothing.
   */
  const completeCrossfade = (clip: HTMLVideoElement): void => {
    if (incoming !== clip) {
      return;
    }

    /** @description Identifies the previous clip so it can be reset for the next cycle. */
    const outgoing = active;
    active = clip;
    incoming = undefined;
    clip.dataset.heroVideoState = 'active';
    delete outgoing.dataset.heroVideoState;
    crossfade?.cancel();
    crossfade = undefined;
    outgoing.currentTime = 0;
  };

  /** @description Pairs each active clip with the clip that follows it. */
  const clipPairs = [
    [first, second],
    [second, first],
  ] as const;

  for (const [clip, standby] of clipPairs) {
    /**
     * @description Starts loading the standby clip shortly before the playing clip ends.
     * @returns Nothing.
     */
    const handleTimeUpdate = (): void => {
      if (
        clip === active &&
        canPlay() &&
        !standby.error &&
        clip.duration - clip.currentTime <= PRELOAD_LEAD_SECONDS
      ) {
        prepareClip(standby);
      }
    };

    /**
     * @description Starts the next clip or replays the current one when the standby clip failed.
     * @returns Nothing.
     */
    const handleEnded = (): void => {
      if (clip !== active || incoming) {
        return;
      }

      if (standby.error) {
        clip.currentTime = 0;
      } else {
        incoming = standby;
      }

      syncPlayback();
    };

    /**
     * @description Promotes this clip to the active backdrop after its transition completes.
     * @returns Nothing.
     */
    const handleFadeFinish = (): void => completeCrossfade(clip);

    /**
     * @description Shows this clip or starts its crossfade once playback is confirmed.
     * @returns Nothing.
     */
    const handlePlaying = (): void => {
      if (!canPlay() || clip !== (incoming ?? active)) {
        return;
      }

      hero.dataset.heroMotionAvailable = '';

      if (!incoming) {
        clip.dataset.heroVideoState = 'active';
      } else if (crossfade) {
        crossfade.play();
      } else if (typeof clip.animate === 'function') {
        clip.dataset.heroVideoState = 'incoming';
        crossfade = clip.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: CROSSFADE_DURATION_MS,
          easing: 'ease-in-out',
          fill: 'both',
        });
        crossfade.onfinish = handleFadeFinish;
      } else {
        completeCrossfade(clip);
      }
    };

    /**
     * @description Holds the outgoing frame while the incoming clip buffers.
     * @returns Nothing.
     */
    const handleWaiting = (): void => {
      if (clip === incoming) {
        crossfade?.pause();
      }
    };

    /**
     * @description Clears a failed clip and restores the previous video or the still image.
     * @returns Nothing.
     */
    const handleError = (): void => {
      delete clip.dataset.heroVideoState;

      if (clip === incoming) {
        incoming = undefined;
        crossfade?.cancel();
        crossfade = undefined;

        if (!active.error) {
          active.currentTime = 0;
          syncPlayback();
        }
      }

      if (active.error && !incoming) {
        delete hero.dataset.heroMotionAvailable;
      }
    };

    clip.muted = true;
    clip.addEventListener('timeupdate', handleTimeUpdate);
    clip.addEventListener('ended', handleEnded);
    clip.addEventListener('playing', handlePlaying);
    clip.addEventListener('waiting', handleWaiting);
    clip.addEventListener('error', handleError);
  }

  /**
   * @description Toggles playback and uses the visitor's activation to retry blocked playback.
   * @returns Nothing.
   */
  const handleToggle = (): void => {
    pausedByUser = !(pausedByUser || autoplayBlocked);
    autoplayBlocked = false;
    toggle.setAttribute('aria-pressed', String(pausedByUser));
    syncPlayback();
  };

  /**
   * @description Suspends or resumes playback when the hero leaves or enters the viewport.
   * @param entries The intersection updates for the observed hero.
   * @returns Nothing.
   */
  const handleIntersection = ([entry]: IntersectionObserverEntry[]): void => {
    inView = Boolean(entry?.isIntersecting);
    syncPlayback();
  };

  toggle.addEventListener('click', handleToggle);
  motion.addEventListener('change', syncPlayback);
  document.addEventListener('visibilitychange', syncPlayback);

  /** @description Observes section visibility without polling for scroll changes. */
  const observer = new IntersectionObserver(handleIntersection);
  observer.observe(hero);
}
