export const FUELS = {
  essence: "Essence",
  diesel: "Diesel",
  hybride: "Hybride",
  hybride_rechargeable: "Hybride rechargeable",
  electrique: "Électrique",
  gpl: "GPL",
  ethanol: "Éthanol (E85)",
  autre: "Autre",
} as const;
export type Fuel = keyof typeof FUELS;
export const FUEL_KEYS = Object.keys(FUELS) as Fuel[];

export const TRANSMISSIONS = {
  manuelle: "Manuelle",
  automatique: "Automatique",
} as const;
export type Transmission = keyof typeof TRANSMISSIONS;
export const TRANSMISSION_KEYS = Object.keys(TRANSMISSIONS) as Transmission[];

export const STATUSES = {
  available: "Disponible",
  reserved: "Réservé",
  sold: "Vendu",
} as const;
export type VehicleStatus = keyof typeof STATUSES;
export const STATUS_KEYS = Object.keys(STATUSES) as VehicleStatus[];

export const SORTS = {
  recent: "Plus récents en ligne",
  price_asc: "Prix croissant",
  price_desc: "Prix décroissant",
  year_desc: "Année : plus récente",
  year_asc: "Année : plus ancienne",
  km_asc: "Kilométrage croissant",
} as const;
export type SortKey = keyof typeof SORTS;
export const SORT_KEYS = Object.keys(SORTS) as SortKey[];

export const PAGE_SIZE = 12;
export const MAX_IMAGES_PER_VEHICLE = 30;
/** Vue 360° : nombre d'images d'une séquence (minimum pour l'afficher, maximum accepté). */
export const SPIN_MIN_FRAMES = 12;
export const SPIN_MAX_FRAMES = 72;
export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"] as const;

export interface Specification {
  label: string;
  value: string;
}

export interface VehicleImage {
  id: string;
  vehicle_id: string;
  storage_key: string;
  image_url: string;
  url_md: string;
  url_sm: string;
  width: number;
  height: number;
  blur: string | null;
  alt: string | null;
  position: number;
  is_primary: boolean;
}

export interface SpinFrame {
  id: string;
  vehicle_id: string;
  storage_key: string;
  url_lg: string;
  url_md: string;
  url_sm: string;
  width: number;
  height: number;
  position: number;
}

export interface Vehicle {
  id: string;
  slug: string;
  brand: string;
  model: string;
  version: string | null;
  year: number | null;
  price: number | null;
  mileage: number | null;
  fuel: Fuel | null;
  transmission: Transmission | null;
  power_hp: number | null;
  engine: string | null;
  body_type: string | null;
  color: string | null;
  doors: number | null;
  seats: number | null;
  description: string | null;
  specifications: Specification[];
  status: VehicleStatus;
  published: boolean;
  featured: boolean;
  created_at: Date;
  updated_at: Date;
  sold_at: Date | null;
}

export interface VehicleWithImages extends Vehicle {
  images: VehicleImage[];
  spin: SpinFrame[];
}

export interface VehicleListItem extends Vehicle {
  primary_image: VehicleImage | null;
  image_count: number;
  spin_count: number;
}
