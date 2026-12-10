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
  const hero = document.querySelector<HTMLElement>('[data-hero-background]');
  const toggle = hero?.querySelector<HTMLButtonElement>('#hero-motion-toggle');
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

  const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
  let active = first;
  let incoming: HTMLVideoElement | undefined;
  let crossfade: Animation | undefined;
  let inView = false;
  let pausedByUser = false;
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
    const target = incoming ?? active;

    if (!canPlay() || target.error) {
      first.pause();
      second.pause();
      crossfade?.pause();
      return;
    }

    prepareClip(target);
    void target.play().catch((error: unknown) => {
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
    });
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

    const outgoing = active;
    active = clip;
    incoming = undefined;
    clip.dataset.heroVideoState = 'active';
    delete outgoing.dataset.heroVideoState;
    crossfade?.cancel();
    crossfade = undefined;
    outgoing.currentTime = 0;
  };

  for (const [clip, standby] of [
    [first, second],
    [second, first],
  ] as const) {
    clip.muted = true;
    clip.addEventListener('timeupdate', () => {
      if (
        clip === active &&
        canPlay() &&
        !standby.error &&
        clip.duration - clip.currentTime <= PRELOAD_LEAD_SECONDS
      ) {
        prepareClip(standby);
      }
    });
    clip.addEventListener('ended', () => {
      if (clip !== active || incoming) {
        return;
      }

      if (standby.error) {
        clip.currentTime = 0;
      } else {
        incoming = standby;
      }

      syncPlayback();
    });
    clip.addEventListener('playing', () => {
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
        crossfade.onfinish = () => completeCrossfade(clip);
      } else {
        completeCrossfade(clip);
      }
    });
    clip.addEventListener('waiting', () => {
      if (clip === incoming) {
        crossfade?.pause();
      }
    });
    clip.addEventListener('error', () => {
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
    });
  }

  toggle.addEventListener('click', () => {
    pausedByUser = !(pausedByUser || autoplayBlocked);
    autoplayBlocked = false;
    toggle.setAttribute('aria-pressed', String(pausedByUser));
    syncPlayback();
  });
  motion.addEventListener('change', syncPlayback);
  document.addEventListener('visibilitychange', syncPlayback);

  const observer = new IntersectionObserver(([entry]) => {
    inView = Boolean(entry?.isIntersecting);
    syncPlayback();
  });

  observer.observe(hero);
}
