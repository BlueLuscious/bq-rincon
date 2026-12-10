import cleaningPoster from '../assets/images/video-posters/field-cleaning.jpeg';
import preparationPoster from '../assets/images/video-posters/unit-preparation.jpeg';
import transportPoster from '../assets/images/video-posters/unit-transport.jpeg';

/**
 * @description Defines the published field clips and their matching poster photographs.
 */
export const FIELD_VIDEOS = {
  preparation: {
    src: '/videos/unit-preparation.mp4',
    poster: preparationPoster,
    title: 'Preparación de unidades',
    description: 'Baños químicos alineados en el galpón de BQ.',
  },
  cleaning: {
    src: '/videos/field-cleaning.mp4',
    poster: cleaningPoster,
    title: 'Servicio en obra',
    description: 'Manguera de servicio junto a una unidad en obra.',
  },
  transport: {
    src: '/videos/unit-transport.mp4',
    poster: transportPoster,
    title: 'Traslado de unidades',
    description:
      'Camioneta de BQ con equipo de servicio y un remolque con baños químicos.',
  },
} as const;
