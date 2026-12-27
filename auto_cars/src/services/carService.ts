import type { Car, CarFilters } from '../types'
import {
  api,
  delay,
  PUBLISHED_CARS_STORAGE_KEY,
  USE_LIVE_API,
} from './api'

export function loadPublishedCars(): Car[] {
  try {
    const raw = localStorage.getItem(PUBLISHED_CARS_STORAGE_KEY)
    if (!raw) return []
    const cars = JSON.parse(raw) as Car[]
    return Array.isArray(cars) ? cars : []
  } catch {
    return []
  }
}

export function savePublishedCars(cars: Car[]): void {
  localStorage.setItem(PUBLISHED_CARS_STORAGE_KEY, JSON.stringify(cars))
}

export const FLEET_CARS: Car[] = [
  {
    id: 'porsche-taycan-4s',
    make: 'Porsche',
    model: 'Taycan 4S',
    name: 'Porsche Taycan 4S',
    category: 'Electric Luxury',
    year: 2025,
    pricePerDay: 185,
    fuel: 'Electric',
    transmission: 'Automatic',
    seats: 4,
    horsepower: 536,
    rangeOrConsumption: '464 km WLTP',
    location: 'Casablanca — Marina Showroom',
    rating: 4.9,
    reviewCount: 128,
    status: 'Available',
    image:
      'https://images.unsplash.com/photo-1614200187524-dc4b892acf16?auto=format&fit=crop&w=1200&q=85',
    description:
      'Dual-motor all-wheel-drive electric grand tourer combining track-calibrated precision with silent executive comfort. Ideal for coastal drives and flagship business arrivals.',
    features: [
      '800V Ultra-Fast Charging',
      'Adaptive Air Suspension',
      'Panoramic Fixed Glass Roof',
      'BOSE Surround Sound',
      'Night Vision Assist',
      'Apple CarPlay & Android Auto',
    ],
    featured: true,
  },
  {
    id: 'mercedes-c-class-amg',
    make: 'Mercedes-Benz',
    model: 'C-Class AMG Line',
    name: 'Mercedes-Benz C-Class AMG Line',
    category: 'Executive Sedan',
    year: 2024,
    pricePerDay: 120,
    fuel: 'Hybrid',
    transmission: 'Automatic',
    seats: 5,
    horsepower: 255,
    rangeOrConsumption: '5.8 L / 100 km',
    location: 'Casablanca — Anfa Boulevard',
    rating: 4.8,
    reviewCount: 94,
    status: 'Available',
    image:
      'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=1200&q=85',
    description:
      'Mild-hybrid executive saloon finished with AMG Line aero styling, sculpted ambient lighting, and MBUX voice navigation. Engineered for effortless highway cruising.',
    features: [
      'AMG Styling Package',
      'MBUX 11.9" Vertical Display',
      'Active Distance Assist',
      '64-Color Ambient Lighting',
      'Heated Leather Seats',
      '360° Parking Camera',
    ],
    featured: true,
  },
  {
    id: 'volkswagen-golf-gti',
    make: 'Volkswagen',
    model: 'Golf GTI',
    name: 'Volkswagen Golf GTI',
    category: 'Hot Hatch',
    year: 2024,
    pricePerDay: 78,
    fuel: 'Petrol',
    transmission: 'Manual',
    seats: 5,
    horsepower: 245,
    rangeOrConsumption: '7.1 L / 100 km',
    location: 'Rabat — Agdal Hub',
    rating: 4.7,
    reviewCount: 152,
    status: 'Available',
    image:
      'https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?auto=format&fit=crop&w=1200&q=85',
    description:
      'Crisp 6-speed manual hot hatch blending everyday urban agility with unmistakable GTI cornering dynamics. A driver-focused favorite for spirited weekend escapes.',
    features: [
      '6-Speed Manual Gearbox',
      'Limited-Slip Front Diff',
      'Digital Cockpit Pro',
      'Sport Bucket Seats',
      'LED Matrix Headlights',
      'Wireless Phone Charging',
    ],
    featured: false,
  },
  {
    id: 'bmw-x5-xdrive40i',
    make: 'BMW',
    model: 'X5 xDrive40i',
    name: 'BMW X5 xDrive40i',
    category: 'Luxury SUV',
    year: 2025,
    pricePerDay: 155,
    fuel: 'Hybrid',
    transmission: 'Automatic',
    seats: 5,
    horsepower: 375,
    rangeOrConsumption: '8.4 L / 100 km',
    location: 'Marrakech — Gueliz Lounge',
    rating: 4.9,
    reviewCount: 111,
    status: 'Rented',
    image:
      'https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=1200&q=85',
    description:
      'Commanding all-terrain luxury SUV pairing a silky inline-six mild-hybrid powertrain with expansive cabin space and xDrive confidence across mountain and city routes.',
    features: [
      'xDrive Intelligent AWD',
      'Curved Live Cockpit',
      'Harman Kardon Audio',
      'Four-Zone Climate Control',
      'Soft-Close Doors',
      'Hands-Free Tailgate',
    ],
    featured: false,
  },
  {
    id: 'audi-a3-sportback',
    make: 'Audi',
    model: 'A3 Sportback',
    name: 'Audi A3 Sportback',
    category: 'Compact',
    year: 2024,
    pricePerDay: 68,
    fuel: 'Diesel',
    transmission: 'Automatic',
    seats: 5,
    horsepower: 150,
    rangeOrConsumption: '4.4 L / 100 km',
    location: 'Tangier — City Center',
    rating: 4.6,
    reviewCount: 83,
    status: 'Available',
    image:
      'https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?auto=format&fit=crop&w=1200&q=85',
    description:
      'Efficient, razor-sharp compact hatchback built for effortless city parking and ultra-low fuel consumption on intercity trips with signature Audi build quality.',
    features: [
      'S tronic Dual-Clutch',
      'Virtual Cockpit 10.25"',
      'Lane Departure Warning',
      'Dual-Zone Climate',
      'Rear Cross-Traffic Alert',
      'Keyless Go',
    ],
    featured: false,
  },
  {
    id: 'tesla-model-3-lr',
    make: 'Tesla',
    model: 'Model 3 Long Range',
    name: 'Tesla Model 3 Long Range',
    category: 'Electric Sedan',
    year: 2025,
    pricePerDay: 95,
    fuel: 'Electric',
    transmission: 'Automatic',
    seats: 5,
    horsepower: 394,
    rangeOrConsumption: '629 km WLTP',
    location: 'Casablanca — Marina Showroom',
    rating: 4.8,
    reviewCount: 207,
    status: 'Available',
    image:
      'https://images.unsplash.com/photo-1560958089-b8a1929cea89?auto=format&fit=crop&w=1200&q=85',
    description:
      'Minimalist long-range EV with Supercharger access, Autopilot highway assistance, and whisper-quiet acoustic glass. Smart, economical, and thrilling off the line.',
    features: [
      '629 km Long Range Battery',
      'Autopilot Suite',
      '15.4" Center Touchscreen',
      'Acoustic Glass Cabin',
      'Heated Front & Rear Seats',
      'Sentry Mode Security',
    ],
    featured: true,
  },
  {
    id: 'toyota-rav4-hybrid',
    make: 'Toyota',
    model: 'RAV4 Hybrid',
    name: 'Toyota RAV4 Hybrid',
    category: 'Hybrid SUV',
    year: 2025,
    pricePerDay: 88,
    fuel: 'Hybrid',
    transmission: 'Automatic',
    seats: 5,
    horsepower: 219,
    rangeOrConsumption: '5.8 L / 100 km',
    location: 'Rabat — Agdal Hub',
    rating: 4.7,
    reviewCount: 76,
    status: 'Available',
    image:
      'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1200&q=85',
    description:
      'Versatile hybrid SUV with confident road manners, generous luggage space, and efficient fuel economy for family trips across Morocco.',
    features: [
      'All-Wheel Drive',
      'Toyota Safety Sense',
      'Dual-Zone Climate Control',
      'Power Liftgate',
      'Adaptive Cruise Control',
      'Apple CarPlay & Android Auto',
    ],
  },
  {
    id: 'range-rover-evoque',
    make: 'Land Rover',
    model: 'Range Rover Evoque',
    name: 'Range Rover Evoque',
    category: 'Compact Luxury SUV',
    year: 2024,
    pricePerDay: 145,
    fuel: 'Petrol',
    transmission: 'Automatic',
    seats: 5,
    horsepower: 246,
    rangeOrConsumption: '8.1 L / 100 km',
    location: 'Marrakech — Gueliz Lounge',
    rating: 4.8,
    reviewCount: 61,
    status: 'Available',
    image:
      'https://images.unsplash.com/photo-1511919884226-fd3cad34687c?auto=format&fit=crop&w=1200&q=85',
    description:
      'A refined compact SUV with distinctive British styling, a quiet premium cabin, and composed handling for city streets and countryside escapes.',
    features: [
      'Terrain Response',
      'Panoramic Roof',
      'Meridian Sound System',
      'Driver Assistance Pack',
      'Heated Front Seats',
      '360-Degree Camera',
    ],
  },
  {
    id: 'porsche-911-carrera',
    make: 'Porsche',
    model: '911 Carrera',
    name: 'Porsche 911 Carrera',
    category: 'Sports Coupe',
    year: 2025,
    pricePerDay: 290,
    fuel: 'Petrol',
    transmission: 'Automatic',
    seats: 4,
    horsepower: 388,
    rangeOrConsumption: '9.8 L / 100 km',
    location: 'Casablanca — Marina Showroom',
    rating: 5.0,
    reviewCount: 42,
    status: 'Available',
    image:
      'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=85',
    description:
      'Iconic rear-engine sports coupe delivering precise steering, exhilarating acceleration, and everyday comfort for an unforgettable drive.',
    features: [
      'Twin-Turbo Flat-Six',
      'Sport Chrono Package',
      'Porsche Active Suspension',
      'Bose Surround Sound',
      'Sport Exhaust System',
      'Front and Rear Park Assist',
    ],
  },
  {
    id: 'volvo-xc60-recharge',
    make: 'Volvo',
    model: 'XC60 Recharge',
    name: 'Volvo XC60 Recharge',
    category: 'Plug-in Hybrid SUV',
    year: 2025,
    pricePerDay: 165,
    fuel: 'Hybrid',
    transmission: 'Automatic',
    seats: 5,
    horsepower: 455,
    rangeOrConsumption: '2.8 L / 100 km',
    location: 'Tangier — City Center',
    rating: 4.9,
    reviewCount: 54,
    status: 'Available',
    image:
      'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1200&q=85',
    description:
      'Comfort-focused plug-in hybrid SUV combining powerful electric-assisted performance with Scandinavian design and advanced passenger safety.',
    features: [
      'Plug-in Hybrid Powertrain',
      'Pilot Assist',
      'Google Built-In',
      'Harman Kardon Audio',
      'Air Quality System',
      'Panoramic Glass Roof',
    ],
  },
  {
    id: 'mini-cooper-s',
    make: 'MINI',
    model: 'Cooper S',
    name: 'MINI Cooper S',
    category: 'Premium Hatchback',
    year: 2024,
    pricePerDay: 82,
    fuel: 'Petrol',
    transmission: 'Manual',
    seats: 4,
    horsepower: 201,
    rangeOrConsumption: '6.5 L / 100 km',
    location: 'Casablanca — Anfa Boulevard',
    rating: 4.6,
    reviewCount: 68,
    status: 'Available',
    image:
      'https://images.unsplash.com/photo-1504215680853-026ed2a45def?auto=format&fit=crop&w=1200&q=85',
    description:
      'Compact, energetic hatchback with responsive manual shifting and nimble handling that makes navigating busy city streets fun.',
    features: [
      'Six-Speed Manual',
      'Sport Driving Modes',
      'Circular OLED Display',
      'Heated Front Seats',
      'Parking Assistant',
      'Apple CarPlay',
    ],
  },
  {
    id: 'mercedes-benz-glc',
    make: 'Mercedes-Benz',
    model: 'GLC 300',
    name: 'Mercedes-Benz GLC 300',
    category: 'Luxury SUV',
    year: 2025,
    pricePerDay: 175,
    fuel: 'Hybrid',
    transmission: 'Automatic',
    seats: 5,
    horsepower: 255,
    rangeOrConsumption: '7.4 L / 100 km',
    location: 'Marrakech — Gueliz Lounge',
    rating: 4.8,
    reviewCount: 87,
    status: 'Available',
    image:
      'https://images.unsplash.com/photo-1617469767053-d3b523a0b982?auto=format&fit=crop&w=1200&q=85',
    description:
      'Spacious luxury SUV with a smooth mild-hybrid drivetrain, intuitive MBUX technology, and a comfortable cabin for longer journeys.',
    features: [
      '4MATIC All-Wheel Drive',
      'MBUX Multimedia System',
      'Adaptive Damping',
      'Burmester Surround Sound',
      'Blind Spot Assist',
      'Hands-Free Tailgate',
    ],
  },
]

export function filterAndSortCars(cars: Car[], filters: CarFilters): Car[] {
  const query = filters.search.trim().toLowerCase()

  const filtered = cars.filter((car) => {
    const matchesSearch =
      !query ||
      car.name.toLowerCase().includes(query) ||
      car.make.toLowerCase().includes(query) ||
      car.model.toLowerCase().includes(query) ||
      car.category.toLowerCase().includes(query)

    const matchesFuel = filters.fuel === 'All' || car.fuel === filters.fuel
    const matchesTransmission =
      filters.transmission === 'All' || car.transmission === filters.transmission

    return matchesSearch && matchesFuel && matchesTransmission
  })

  switch (filters.sort) {
    case 'price-asc':
      return [...filtered].sort((a, b) => a.pricePerDay - b.pricePerDay)
    case 'price-desc':
      return [...filtered].sort((a, b) => b.pricePerDay - a.pricePerDay)
    case 'rating':
      return [...filtered].sort((a, b) => b.rating - a.rating)
    case 'featured':
    default:
      return [...filtered].sort(
        (a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)),
      )
  }
}

export async function fetchCars(signal?: AbortSignal): Promise<Car[]> {
  if (USE_LIVE_API) {
    try {
      const { data } = await api.get<Car[]>('/cars', { signal })
      if (Array.isArray(data) && data.length > 0) {
        return data
      }
    } catch {
    }
  }
  await delay(280, signal)
  return FLEET_CARS
}

export async function fetchCarById(
  id: string,
  signal?: AbortSignal,
): Promise<Car | null> {
  if (USE_LIVE_API) {
    try {
      const { data } = await api.get<Car>(`/cars/${id}`, { signal })
      if (data) return data
    } catch {
    }
  }
  await delay(180, signal)
  return FLEET_CARS.find((car) => car.id === id) ?? null
}
