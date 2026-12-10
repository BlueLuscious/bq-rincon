import cleaningEquipmentImage from '../assets/images/field-cleaning-equipment.jpeg';
import fieldOperationsImage from '../assets/images/field-operations-poster.jpeg';
import perimeterSiteImage from '../assets/images/portable-toilet-perimeter-site.jpeg';
import ruralSiteImage from '../assets/images/portable-toilet-rural-site.jpeg';
import urbanServiceSiteImage from '../assets/images/portable-toilet-urban-service-site.jpeg';
import eventSiteImage from '../assets/images/portable-toilets-event-site.jpeg';
import industrialSiteImage from '../assets/images/portable-toilets-industrial-site.jpeg';
import residentialSiteImage from '../assets/images/portable-toilets-residential-site.jpeg';
import sportsSiteImage from '../assets/images/portable-toilets-sports-site.jpeg';
import urbanSiteImage from '../assets/images/portable-toilets-urban-site.jpeg';
import cabinInstallationImage from '../assets/images/surveillance-cabins/surveillance-cabins-field-installation.jpeg';
import singleCabinImage from '../assets/images/surveillance-cabins/surveillance-cabin-single.jpeg';

/**
 * @description Defines the approved installation and operations photographs used across the site.
 * @remarks Declaration order is the full gallery order; named entries let other views select the same photographs independently.
 */
export const FIELD_PHOTOS = {
  industrialSite: {
    image: industrialSiteImage,
    title: 'Instalación industrial',
    alt: 'Tres baños químicos junto a un espacio de trabajo modular',
  },
  sportsSite: {
    image: sportsSiteImage,
    title: 'Predio deportivo',
    alt: 'Cuatro baños químicos instalados junto a un campo deportivo',
  },
  fieldOperations: {
    image: fieldOperationsImage,
    title: 'Preparación en el galpón',
    alt: 'Camioneta de BQ estacionada junto a las unidades sujetas al remolque',
  },
  residentialSite: {
    image: residentialSiteImage,
    title: 'Proyecto residencial',
    alt: 'Baños químicos instalados en un proyecto residencial',
  },
  singleCabin: {
    image: singleCabinImage,
    title: 'Cabina de vigilancia',
    alt: 'Cabina individual de vigilancia con ventana en la puerta',
  },
  eventSite: {
    image: eventSiteImage,
    title: 'Instalación al aire libre',
    alt: 'Cuatro baños químicos de BQ en un predio al aire libre',
  },
  cleaningEquipment: {
    image: cleaningEquipmentImage,
    title: 'Equipamiento de servicio',
    alt: 'Tanque y mangueras montados en la caja de la camioneta de BQ',
  },
  urbanSite: {
    image: urbanSiteImage,
    title: 'Instalación urbana',
    alt: 'Dos baños químicos instalados en un entorno urbano',
  },
  ruralSite: {
    image: ruralSiteImage,
    title: 'Proyecto rural',
    alt: 'Baño químico instalado en un proyecto rural',
  },
  cabinInstallation: {
    image: cabinInstallationImage,
    title: 'Cabina instalada en campo',
    alt: 'Cabina de vigilancia instalada junto a otro módulo en un proyecto',
  },
  perimeterSite: {
    image: perimeterSiteImage,
    title: 'Instalación perimetral',
    alt: 'Baño químico junto al perímetro de un predio',
  },
  urbanServiceSite: {
    image: urbanServiceSiteImage,
    title: 'Servicio en un entorno urbano',
    alt: 'Baño químico instalado durante un servicio en un entorno urbano',
  },
} as const;
