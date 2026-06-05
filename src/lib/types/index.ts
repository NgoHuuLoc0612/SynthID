import { z } from 'zod';

// ─── Locale ────────────────────────────────────────────────────────────────
export const LocaleSchema = z.enum([
  'en_US', 'en_GB', 'de_DE', 'fr_FR', 'ja_JP', 'zh_CN',
  'pt_BR', 'es_ES', 'ru_RU', 'ko_KR', 'ar_SA', 'vi_VN'
]);
export type Locale = z.infer<typeof LocaleSchema>;

// ─── Info Types ─────────────────────────────────────────────────────────────
export const InfoTypeSchema = z.enum([
  'person', 'network', 'location', 'credit_card', 'company',
  'vehicle', 'cryptocurrency', 'internet', 'full_profile'
]);
export type InfoType = z.infer<typeof InfoTypeSchema>;

// ─── Address ────────────────────────────────────────────────────────────────
export const AddressSchema = z.object({
  street: z.string(),
  streetNumber: z.string(),
  apartment: z.string().optional(),
  city: z.string(),
  state: z.string(),
  stateCode: z.string(),
  postalCode: z.string(),
  country: z.string(),
  countryCode: z.string(),
  coordinates: z.object({ lat: z.number(), lng: z.number() }).optional(),
  timezone: z.string().optional()
});
export type Address = z.infer<typeof AddressSchema>;

// ─── Person ─────────────────────────────────────────────────────────────────
export const PersonSchema = z.object({
  id: z.string().uuid(),
  firstName: z.string(),
  lastName: z.string(),
  fullName: z.string(),
  prefix: z.string().optional(),
  suffix: z.string().optional(),
  gender: z.enum(['male', 'female', 'other']),
  dateOfBirth: z.string(),
  age: z.number().int(),
  zodiacSign: z.string(),
  ssn: z.string(),
  passport: z.string(),
  driverLicense: z.string(),
  height: z.object({ cm: z.number(), ft: z.string() }),
  weight: z.object({ kg: z.number(), lbs: z.number() }),
  bloodType: z.enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']),
  nationality: z.string(),
  ethnicity: z.string(),
  religion: z.string().optional(),
  maritalStatus: z.enum(['single', 'married', 'divorced', 'widowed', 'separated']),
  avatar: z.string().url(),
  randomUserAvatar: z.string().url().optional(),
  email: z.string().email(),
  emailAlt: z.string().email().optional(),
  phone: z.string(),
  phoneMobile: z.string(),
  address: AddressSchema.optional()
});
export type Person = z.infer<typeof PersonSchema>;

// ─── Network ─────────────────────────────────────────────────────────────────
export const NetworkInfoSchema = z.object({
  ip: z.object({
    v4: z.string(),
    v6: z.string().optional()
  }),
  realIp: z.string().optional(),
  mac: z.string(),
  isp: z.string(),
  organization: z.string().optional(),
  asn: z.string(),
  hostname: z.string(),
  browser: z.string(),
  browserVersion: z.string(),
  os: z.string(),
  userAgent: z.string(),
  languages: z.array(z.string()),
  connectionType: z.enum(['broadband', 'mobile', 'dial-up', 'satellite', 'fiber']),
  downloadSpeed: z.number(),
  uploadSpeed: z.number(),
  ping: z.number(),
  proxyDetected: z.boolean(),
  vpnDetected: z.boolean(),
  torDetected: z.boolean(),
  ports: z.array(z.number()),
  ssl: z.object({ version: z.string(), cipher: z.string(), valid: z.boolean() }),
  dns: z.array(z.string()),
  subnet: z.string(),
  gateway: z.string()
});
export type NetworkInfo = z.infer<typeof NetworkInfoSchema>;

// ─── Location ─────────────────────────────────────────────────────────────
export const LocationSchema = z.object({
  city: z.string(),
  region: z.string(),
  country: z.string(),
  countryCode: z.string(),
  continent: z.string(),
  lat: z.number(),
  lng: z.number(),
  altitude: z.number().optional(),
  timezone: z.string(),
  population: z.number().optional(),
  elevation: z.number().optional(),
  areaCode: z.string().optional(),
  postalCode: z.string(),
  currency: z.object({ code: z.string(), name: z.string(), symbol: z.string() }),
  language: z.object({ code: z.string(), name: z.string() }),
  callingCode: z.string(),
  mapUrl: z.string().url().optional(),
  nominatimData: z.record(z.unknown()).optional()
});
export type Location = z.infer<typeof LocationSchema>;

// ─── Credit Card ─────────────────────────────────────────────────────────────
export const CreditCardSchema = z.object({
  type: z.enum(['Visa', 'Mastercard', 'Amex', 'Discover', 'JCB', 'UnionPay', 'Maestro', 'Diners']),
  number: z.string(),
  numberFormatted: z.string(),
  cvv: z.string(),
  expiryMonth: z.string(),
  expiryYear: z.string(),
  expiryFormatted: z.string(),
  holderName: z.string(),
  issuerBank: z.string(),
  issuerCountry: z.string(),
  issuedDate: z.string(),
  creditLimit: z.number(),
  billingAddress: AddressSchema,
  swift: z.string(),
  iban: z.string()
});
export type CreditCard = z.infer<typeof CreditCardSchema>;

// ─── Company ─────────────────────────────────────────────────────────────────
export const CompanySchema = z.object({
  name: z.string(),
  legalName: z.string(),
  ticker: z.string().optional(),
  type: z.enum(['LLC', 'Corp', 'Inc', 'Ltd', 'GmbH', 'SA', 'SRL', 'Plc']),
  industry: z.string(),
  sector: z.string(),
  founded: z.number().int(),
  employees: z.number().int(),
  revenue: z.number(),
  website: z.string().url(),
  email: z.string().email(),
  phone: z.string(),
  description: z.string(),
  ceo: z.string(),
  headquarters: AddressSchema,
  logo: z.string().url(),
  logoAlt: z.string().url().optional(),
  ein: z.string(),
  duns: z.string(),
  naicsCode: z.string(),
  stockExchange: z.string().optional(),
  socialMedia: z.object({
    twitter: z.string().optional(),
    linkedin: z.string().optional(),
    facebook: z.string().optional()
  })
});
export type Company = z.infer<typeof CompanySchema>;

// ─── Vehicle ─────────────────────────────────────────────────────────────────
export const VehicleSchema = z.object({
  vin: z.string().length(17),
  make: z.string(),
  model: z.string(),
  year: z.number().int(),
  color: z.string(),
  type: z.enum(['Sedan', 'SUV', 'Truck', 'Coupe', 'Convertible', 'Hatchback', 'Minivan', 'Motorcycle']),
  fuelType: z.enum(['Gasoline', 'Diesel', 'Electric', 'Hybrid', 'Hydrogen']),
  transmission: z.enum(['Automatic', 'Manual', 'CVT']),
  mileage: z.number().int(),
  plateNumber: z.string(),
  plateState: z.string(),
  registrationDate: z.string(),
  insuranceCompany: z.string(),
  insurancePolicy: z.string(),
  owner: z.string()
});
export type Vehicle = z.infer<typeof VehicleSchema>;

// ─── Cryptocurrency ──────────────────────────────────────────────────────────
export const CryptoSchema = z.object({
  bitcoin: z.object({ address: z.string(), privateKey: z.string(), balance: z.number() }),
  ethereum: z.object({ address: z.string(), privateKey: z.string(), balance: z.number() }),
  wallet: z.object({ mnemonic: z.array(z.string()), passphrase: z.string() }),
  exchanges: z.array(z.object({
    name: z.string(), username: z.string(), email: z.string(), twoFa: z.string()
  }))
});
export type Crypto = z.infer<typeof CryptoSchema>;

// ─── Internet Identity ────────────────────────────────────────────────────────
export const InternetIdentitySchema = z.object({
  username: z.string(),
  password: z.string(),
  passwordStrength: z.enum(['weak', 'fair', 'strong', 'very-strong']),
  email: z.string().email(),
  emailProvider: z.string(),
  domain: z.string(),
  website: z.string().url(),
  ipv4: z.string(),
  ipv6: z.string(),
  macAddress: z.string(),
  userAgent: z.string(),
  cookieId: z.string().uuid(),
  googleAnalyticsId: z.string(),
  socialAccounts: z.object({
    twitter: z.string(), instagram: z.string(), facebook: z.string(),
    github: z.string(), linkedin: z.string(), reddit: z.string(), discord: z.string()
  }),
  apiKeys: z.object({ aws: z.string(), stripe: z.string(), twilio: z.string() }),
  sshKey: z.object({ publicKey: z.string(), fingerprint: z.string(), type: z.string() })
});
export type InternetIdentity = z.infer<typeof InternetIdentitySchema>;

// ─── Quote ────────────────────────────────────────────────────────────────
export const QuoteSchema = z.object({
  content: z.string(),
  author: z.string(),
  tags: z.array(z.string()),
  authorSlug: z.string().optional(),
  length: z.number().int()
});
export type Quote = z.infer<typeof QuoteSchema>;

// ─── Full Profile ─────────────────────────────────────────────────────────
export const FullProfileSchema = z.object({
  id: z.string().uuid(),
  generatedAt: z.string(),
  locale: LocaleSchema,
  person: PersonSchema.optional(),
  network: NetworkInfoSchema.optional(),
  location: LocationSchema.optional(),
  creditCard: CreditCardSchema.optional(),
  company: CompanySchema.optional(),
  vehicle: VehicleSchema.optional(),
  crypto: CryptoSchema.optional(),
  internet: InternetIdentitySchema.optional(),
  quote: QuoteSchema.optional(),
  randomUserData: z.record(z.unknown()).optional()
});
export type FullProfile = z.infer<typeof FullProfileSchema>;

// ─── Generation Request ───────────────────────────────────────────────────
export const GenerateRequestSchema = z.object({
  types: z.array(InfoTypeSchema).min(1),
  locale: LocaleSchema.default('en_US'),
  count: z.number().int().min(1).max(10).default(1),
  includeRealIp: z.boolean().default(false),
  includeQuote: z.boolean().default(true),
  includeRandomUser: z.boolean().default(true),
  seed: z.string().optional(),
  sessionId: z.string().optional()
});
export type GenerateRequest = z.infer<typeof GenerateRequestSchema>;

// ─── History Entry ────────────────────────────────────────────────────────
export const HistoryEntrySchema = z.object({
  id: z.string().uuid(),
  sessionId: z.string(),
  infoType: InfoTypeSchema,
  locale: LocaleSchema,
  data: FullProfileSchema,
  isFavorited: z.boolean(),
  tags: z.array(z.string()),
  createdAt: z.string()
});
export type HistoryEntry = z.infer<typeof HistoryEntrySchema>;

// ─── Stats ────────────────────────────────────────────────────────────────
export const StatsSchema = z.object({
  totalGenerated: z.number().int(),
  todayGenerated: z.number().int(),
  weeklyGenerated: z.array(z.object({ date: z.string(), count: z.number().int() })),
  byType: z.record(z.number().int()),
  byLocale: z.record(z.number().int()),
  cacheHitRate: z.number(),
  apiCallsToday: z.object({
    ipify: z.number().int(), nominatim: z.number().int(), quotable: z.number().int(),
    randomUser: z.number().int(), geodb: z.number().int()
  })
});
export type Stats = z.infer<typeof StatsSchema>;
