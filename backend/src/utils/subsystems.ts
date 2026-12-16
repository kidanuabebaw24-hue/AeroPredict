/**
 * Canonical Subsystem Category Normalization & Component Mapping
 * Ensures selected subsystem categories are never dropped or defaulted to ENGINE.
 */

export const SUBSYSTEM_CATEGORIES = [
  'Engine',
  'Hydraulic System',
  'Fuel System',
  'Electrical System',
  'Landing Gear',
  'Flight Control System',
  'Avionics',
  'Environmental Control System',
  'Battery',
  'Tail Controls',
] as const;

export type SubsystemCategory = (typeof SUBSYSTEM_CATEGORIES)[number];

interface SubsystemDescriptor {
  canonical: SubsystemCategory;
  componentType: string;
  defaultComponentName: string;
  aliases: string[];
}

const DESCRIPTORS: SubsystemDescriptor[] = [
  {
    canonical: 'Engine',
    componentType: 'ENGINE',
    defaultComponentName: 'Engine 1',
    aliases: ['engine', 'engine 1', 'engine 2', 'propulsion', 'turbine', 'ge90', 'trent', 'genx', 'cfm', 'pw150', 'turboprop', 'engine_bearing', 'engine_overheating', 'enginetemperature', 'oilpressure', 'enginevibration'],
  },
  {
    canonical: 'Hydraulic System',
    componentType: 'HYDRAULIC',
    defaultComponentName: 'Hydraulic System',
    aliases: ['hydraulic', 'hydraulic system', 'hydraulics', 'hydraulic_leak', 'hydraulic_degradation', 'hydraulicpressure', 'hydraulictemperature'],
  },
  {
    canonical: 'Fuel System',
    componentType: 'FUEL',
    defaultComponentName: 'Fuel System',
    aliases: ['fuel', 'fuel system', 'fuel_system', 'fuel delivery', 'fuelflow'],
  },
  {
    canonical: 'Electrical System',
    componentType: 'ELECTRICAL',
    defaultComponentName: 'Electrical System',
    aliases: ['electrical', 'electrical system', 'dc bus', 'idg', 'generator'],
  },
  {
    canonical: 'Landing Gear',
    componentType: 'LANDING_GEAR',
    defaultComponentName: 'Landing Gear',
    aliases: ['landing gear', 'landing_gear', 'gear', 'brake', 'strut'],
  },
  {
    canonical: 'Flight Control System',
    componentType: 'FLIGHT_CONTROL',
    defaultComponentName: 'Flight Control System',
    aliases: ['flight control', 'flight control system', 'flight_control', 'tail controls', 'rudder', 'aileron', 'elevator', 'actuator'],
  },
  {
    canonical: 'Avionics',
    componentType: 'AVIONICS',
    defaultComponentName: 'Avionics',
    aliases: ['avionics', 'avionics suite', 'fmc', 'navigation'],
  },
  {
    canonical: 'Environmental Control System',
    componentType: 'ENVIRONMENTAL_CONTROL',
    defaultComponentName: 'Environmental Control System',
    aliases: ['environmental control', 'environmental control system', 'ecs', 'environmental', 'cabin pressure', 'air conditioning', 'bleed air'],
  },
  {
    canonical: 'Battery',
    componentType: 'BATTERY',
    defaultComponentName: 'Battery',
    aliases: ['battery', 'apu battery', 'battery_degradation', 'batteryvoltage'],
  },
  {
    canonical: 'Tail Controls',
    componentType: 'TAIL_CONTROLS',
    defaultComponentName: 'Tail Controls',
    aliases: ['tail', 'tail controls', 'stabilizer'],
  },
];

/**
 * Normalizes a raw subsystem label, component name/type, failure type, or sensor name
 * into its canonical subsystem category. Never silently defaults a valid non-Engine input to Engine.
 */
export function normalizeSubsystemCategory(raw?: string | null): string | null {
  if (!raw || !raw.trim()) return null;
  const trimmed = raw.trim();
  const lower = trimmed.toLowerCase();

  // Exact canonical match first
  const exact = DESCRIPTORS.find((d) => d.canonical.toLowerCase() === lower);
  if (exact) return exact.canonical;

  // Component type match
  const byType = DESCRIPTORS.find((d) => d.componentType.toLowerCase() === lower);
  if (byType) return byType.canonical;

  // Specific multi-word or alias matches (ordered so "Flight Control System" doesn't collide)
  for (const desc of DESCRIPTORS) {
    if (desc.aliases.some((alias) => lower === alias || lower.includes(alias))) {
      return desc.canonical;
    }
  }

  // Preserve custom non-empty category if user supplied one
  return trimmed;
}

export function getComponentSpecForSubsystem(category: string): {
  canonical: string;
  componentType: string;
  defaultComponentName: string;
} {
  const normalized = normalizeSubsystemCategory(category) || category.trim();
  const found = DESCRIPTORS.find(
    (d) => d.canonical.toLowerCase() === normalized.toLowerCase()
  );
  if (found) {
    return {
      canonical: found.canonical,
      componentType: found.componentType,
      defaultComponentName: found.defaultComponentName,
    };
  }
  const typeSlug = normalized
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
  return {
    canonical: normalized,
    componentType: typeSlug || 'OTHER',
    defaultComponentName: normalized,
  };
}

export function subsystemsMatch(a?: string | null, b?: string | null): boolean {
  const normA = normalizeSubsystemCategory(a);
  const normB = normalizeSubsystemCategory(b);
  if (!normA || !normB) return false;
  if (normA.toLowerCase() === normB.toLowerCase()) return true;

  // Treat Tail Controls as related to Flight Control System if needed
  const pair = new Set([normA.toLowerCase(), normB.toLowerCase()]);
  if (pair.has('tail controls') && pair.has('flight control system')) return true;
  return false;
}
