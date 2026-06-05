/// <reference lib="webworker" />

import { Faker, base, de, en, en_GB, es, fr, ja, ko, pt_BR, ru, zh_CN, ar, vi } from '@faker-js/faker';

// Types for worker messages
interface WorkerRequest {
  id: string;
  type: 'generate';
  payload: {
    types: string[];
    locale: string;
    count: number;
    seed?: string;
  };
}

interface WorkerResponse {
  id: string;
  type: 'result' | 'error' | 'progress';
  data?: unknown;
  error?: string;
  progress?: number;
}

// Pre-instantiate faker per locale
const LOCALE_FAKER_MAP: Record<string, Faker> = {
  en_US: new Faker({ locale: [en, base] }),
  en_GB: new Faker({ locale: [en_GB, en, base] }),
  de_DE: new Faker({ locale: [de, en, base] }),
  fr_FR: new Faker({ locale: [fr, en, base] }),
  ja_JP: new Faker({ locale: [ja, en, base] }),
  zh_CN: new Faker({ locale: [zh_CN, en, base] }),
  pt_BR: new Faker({ locale: [pt_BR, en, base] }),
  es_ES: new Faker({ locale: [es, en, base] }),
  ru_RU: new Faker({ locale: [ru, en, base] }),
  ko_KR: new Faker({ locale: [ko, en, base] }),
  ar_SA: new Faker({ locale: [ar, en, base] }),
  vi_VN: new Faker({ locale: [vi, en, base] }),
};

function getFaker(locale: string): Faker {
  return LOCALE_FAKER_MAP[locale] ?? LOCALE_FAKER_MAP['en_US']!;
}

// Zodiac sign helper
function getZodiacSign(month: number, day: number): string {
  const signs = [
    { name: 'Capricorn', end: [1, 19] },
    { name: 'Aquarius', end: [2, 18] },
    { name: 'Pisces', end: [3, 20] },
    { name: 'Aries', end: [4, 19] },
    { name: 'Taurus', end: [5, 20] },
    { name: 'Gemini', end: [6, 20] },
    { name: 'Cancer', end: [7, 22] },
    { name: 'Leo', end: [8, 22] },
    { name: 'Virgo', end: [9, 22] },
    { name: 'Libra', end: [10, 22] },
    { name: 'Scorpio', end: [11, 21] },
    { name: 'Sagittarius', end: [12, 21] },
    { name: 'Capricorn', end: [12, 31] }
  ];
  for (const sign of signs) {
    const [endMonth, endDay] = sign.end as [number, number];
    if (month < endMonth || (month === endMonth && day <= endDay)) return sign.name;
  }
  return 'Capricorn';
}

function generateVIN(): string {
  const chars = 'ABCDEFGHJKLMNPRSTUVWXYZ0123456789';
  let vin = '';
  for (let i = 0; i < 17; i++) vin += chars[Math.floor(Math.random() * chars.length)] ?? '0';
  return vin;
}

function generateMAC(): string {
  return Array.from({ length: 6 }, () => Math.floor(Math.random() * 256).toString(16).padStart(2, '0')).join(':');
}

function generateCardNumber(type: string): string {
  const prefixes: Record<string, string> = { Visa: '4', Mastercard: '5', Amex: '3', Discover: '6011', JCB: '3528', UnionPay: '62', Maestro: '6304', Diners: '38' };
  const prefix = prefixes[type] ?? '4';
  const length = type === 'Amex' ? 15 : type === 'Diners' ? 14 : 16;
  let number = prefix;
  while (number.length < length - 1) number += Math.floor(Math.random() * 10).toString();
  const digits = number.split('').map(Number);
  let sum = 0, alternate = true;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = digits[i] ?? 0;
    if (alternate) { d *= 2; if (d > 9) d -= 9; }
    sum += d; alternate = !alternate;
  }
  return number + ((10 - (sum % 10)) % 10);
}

function formatCardNumber(number: string, type: string): string {
  if (type === 'Amex' || type === 'Diners') return `${number.slice(0, 4)} ${number.slice(4, 10)} ${number.slice(10)}`;
  return `${number.slice(0, 4)} ${number.slice(4, 8)} ${number.slice(8, 12)} ${number.slice(12)}`;
}

function generateBitcoinAddress(): string {
  const chars = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  let address = '1';
  for (let i = 0; i < 33; i++) address += chars[Math.floor(Math.random() * chars.length)];
  return address;
}

function generateEthAddress(): string {
  let address = '0x';
  for (let i = 0; i < 40; i++) address += Math.floor(Math.random() * 16).toString(16);
  return address;
}

function genHex(length: number): string {
  let hex = '';
  for (let i = 0; i < length; i++) hex += Math.floor(Math.random() * 16).toString(16);
  return hex;
}

// Full ISO 3166-1 alpha-2 country codes — independent of faker locale
const ISO_COUNTRY_CODES = [
  'AF','AX','AL','DZ','AS','AD','AO','AI','AQ','AG','AR','AM','AW','AU','AT','AZ',
  'BS','BH','BD','BB','BY','BE','BZ','BJ','BM','BT','BO','BQ','BA','BW','BV','BR',
  'IO','BN','BG','BF','BI','CV','KH','CM','CA','KY','CF','TD','CL','CN','CX','CC',
  'CO','KM','CG','CD','CK','CR','CI','HR','CU','CW','CY','CZ','DK','DJ','DM','DO',
  'EC','EG','SV','GQ','ER','EE','SZ','ET','FK','FO','FJ','FI','FR','GF','PF','TF',
  'GA','GM','GE','DE','GH','GI','GR','GL','GD','GP','GU','GT','GG','GN','GW','GY',
  'HT','HM','VA','HN','HK','HU','IS','IN','ID','IR','IQ','IE','IM','IL','IT','JM',
  'JP','JE','JO','KZ','KE','KI','KP','KR','KW','KG','LA','LV','LB','LS','LR','LY',
  'LI','LT','LU','MO','MG','MW','MY','MV','ML','MT','MH','MQ','MR','MU','YT','MX',
  'FM','MD','MC','MN','ME','MS','MA','MZ','MM','NA','NR','NP','NL','NC','NZ','NI',
  'NE','NG','NU','NF','MK','MP','NO','OM','PK','PW','PS','PA','PG','PY','PE','PH',
  'PN','PL','PT','PR','QA','RE','RO','RU','RW','BL','SH','KN','LC','MF','PM','VC',
  'WS','SM','ST','SA','SN','RS','SC','SL','SG','SX','SK','SI','SB','SO','ZA','GS',
  'SS','ES','LK','SD','SR','SJ','SE','CH','SY','TW','TJ','TZ','TH','TL','TG','TK',
  'TO','TT','TN','TR','TM','TC','TV','UG','UA','AE','GB','US','UM','UY','UZ','VU',
  'VE','VN','VG','VI','WF','EH','YE','ZM','ZW'
];

function randomCountryCode(): string {
  return ISO_COUNTRY_CODES[Math.floor(Math.random() * ISO_COUNTRY_CODES.length)] ?? 'US';
}

function generateSSHKey(): { publicKey: string; fingerprint: string; type: string } {
  const keyType = 'ssh-rsa';
  const randomBytes = Array.from({ length: 64 }, () => Math.floor(Math.random() * 256).toString(16).padStart(2, '0')).join('');
  const base64Key = btoa(unescape(encodeURIComponent(randomBytes))).replace(/(.{64})/g, '$1\n');
  const fingerprint = Array.from({ length: 8 }, () => genHex(2)).join(':');
  return { publicKey: `${keyType} AAAA${base64Key.slice(0, 100)}...`, fingerprint: `SHA256:${btoa(fingerprint).slice(0, 43)}`, type: keyType };
}

function generateAddress(f: Faker): Record<string, unknown> {
  const lat = f.location.latitude();
  const lng = f.location.longitude();
  return {
    street: f.location.street(), streetNumber: f.location.buildingNumber(),
    apartment: f.helpers.maybe(() => `Apt ${f.string.alphanumeric(3).toUpperCase()}`, { probability: 0.4 }),
    city: f.location.city(), state: f.location.state(), stateCode: f.location.state({ abbreviated: true }),
    postalCode: f.location.zipCode(), country: f.location.country(), countryCode: randomCountryCode(),
    coordinates: { lat, lng }, timezone: f.location.timeZone()
  };
}

function generatePerson(f: Faker): Record<string, unknown> {
  const gender = f.helpers.arrayElement(['male', 'female', 'other'] as const);
  const sexType = gender === 'other' ? 'male' : gender;
  const firstName = f.person.firstName(sexType as 'male' | 'female');
  const lastName = f.person.lastName();
  const dob = f.date.birthdate({ min: 18, max: 80, mode: 'age' });
  const month = dob.getMonth() + 1, day = dob.getDate();
  const heightCm = gender === 'female' ? f.number.int({ min: 152, max: 182 }) : f.number.int({ min: 163, max: 198 });
  const weightKg = f.number.int({ min: 50, max: 100 });
  const avatarStyle = f.helpers.arrayElement(['adventurer', 'adventurer-neutral', 'avataaars', 'big-ears', 'bottts', 'croodles', 'fun-emoji', 'identicon', 'lorelei', 'micah', 'pixel-art', 'shapes', 'thumbs']);
  return {
    id: f.string.uuid(), firstName, lastName, fullName: `${firstName} ${lastName}`,
    prefix: f.helpers.maybe(() => f.person.prefix(), { probability: 0.3 }),
    suffix: f.helpers.maybe(() => f.person.suffix(), { probability: 0.1 }),
    gender, dateOfBirth: dob.toISOString().split('T')[0],
    age: new Date().getFullYear() - dob.getFullYear(),
    zodiacSign: getZodiacSign(month, day),
    ssn: `${f.string.numeric(3)}-${f.string.numeric(2)}-${f.string.numeric(4)}`,
    passport: `${f.string.alpha({ length: 2, casing: 'upper' })}${f.string.numeric(7)}`,
    driverLicense: `${f.string.alpha({ length: 1, casing: 'upper' })}${f.string.numeric(8)}`,
    height: { cm: heightCm, ft: `${Math.floor(heightCm / 30.48)}'${Math.round((heightCm % 30.48) / 2.54)}"` },
    weight: { kg: weightKg, lbs: Math.round(weightKg * 2.205) },
    bloodType: f.helpers.arrayElement(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']),
    nationality: f.location.country(),
    ethnicity: f.helpers.arrayElement(['White', 'Hispanic', 'Black', 'Asian', 'Pacific Islander', 'Native American', 'Middle Eastern', 'Mixed']),
    religion: f.helpers.maybe(() => f.helpers.arrayElement(['Christianity', 'Islam', 'Buddhism', 'Hinduism', 'Judaism', 'Atheism', 'Agnosticism', 'Other']), { probability: 0.7 }),
    maritalStatus: f.helpers.arrayElement(['single', 'married', 'divorced', 'widowed', 'separated']),
    avatar: `https://api.dicebear.com/7.x/${avatarStyle}/svg?seed=${f.string.alphanumeric(10)}`,
    email: f.internet.email({ firstName, lastName }).toLowerCase(),
    emailAlt: f.helpers.maybe(() => f.internet.email().toLowerCase(), { probability: 0.5 }),
    phone: f.phone.number(), phoneMobile: f.phone.number(),
    address: generateAddress(f)
  };
}

function generateNetwork(f: Faker): Record<string, unknown> {
  const browsers = ['Chrome', 'Firefox', 'Safari', 'Edge', 'Opera'];
  const oses = ['Windows 11', 'Windows 10', 'macOS 14', 'Ubuntu 22.04', 'Android 14', 'iOS 17'];
  const browser = f.helpers.arrayElement(browsers);
  const os = f.helpers.arrayElement(oses);
  const browserVersion = `${f.number.int({ min: 80, max: 120 })}.0.${f.number.int({ min: 1000, max: 9999 })}`;
  return {
    ip: { v4: f.internet.ip(), v6: f.internet.ipv6() }, mac: generateMAC(),
    isp: f.company.name(), organization: f.helpers.maybe(() => f.company.name(), { probability: 0.6 }),
    asn: `AS${f.number.int({ min: 1000, max: 99999 })}`,
    hostname: `${f.internet.domainWord()}.${f.helpers.arrayElement(['isp', 'comcast', 'verizon', 'att'])}.net`,
    browser, browserVersion, os,
    userAgent: `Mozilla/5.0 (${os.includes('Windows') ? 'Windows NT 10.0; Win64; x64' : os.includes('Mac') ? 'Macintosh; Intel Mac OS X 10_15_7' : 'X11; Linux x86_64'}) AppleWebKit/537.36 (KHTML, like Gecko) ${browser}/${browserVersion} Safari/537.36`,
    languages: f.helpers.arrayElements(['en-US', 'en-GB', 'fr-FR', 'de-DE', 'ja-JP', 'zh-CN', 'es-ES'], { min: 1, max: 3 }),
    connectionType: f.helpers.arrayElement(['broadband', 'mobile', 'fiber', 'satellite']),
    downloadSpeed: f.number.float({ min: 10, max: 1000, fractionDigits: 1 }),
    uploadSpeed: f.number.float({ min: 5, max: 500, fractionDigits: 1 }),
    ping: f.number.int({ min: 1, max: 120 }),
    proxyDetected: f.datatype.boolean({ probability: 0.15 }),
    vpnDetected: f.datatype.boolean({ probability: 0.25 }),
    torDetected: f.datatype.boolean({ probability: 0.05 }),
    ports: f.helpers.arrayElements([80, 443, 22, 8080, 3306, 5432, 27017, 6379, 3000], { min: 2, max: 5 }),
    ssl: { version: f.helpers.arrayElement(['TLS 1.2', 'TLS 1.3']), cipher: f.helpers.arrayElement(['AES-256-GCM', 'CHACHA20-POLY1305', 'AES-128-GCM']), valid: f.datatype.boolean({ probability: 0.9 }) },
    dns: [f.internet.ip(), f.internet.ip()],
    subnet: `${f.internet.ip()}/24`, gateway: `192.168.${f.number.int({ min: 1, max: 5 })}.1`
  };
}

function generateLocation(f: Faker): Record<string, unknown> {
  const lat = f.location.latitude(), lng = f.location.longitude();
  const currencies: Record<string, { name: string; symbol: string }> = {
    USD: { name: 'US Dollar', symbol: '$' }, EUR: { name: 'Euro', symbol: '€' },
    GBP: { name: 'British Pound', symbol: '£' }, JPY: { name: 'Japanese Yen', symbol: '¥' },
    CNY: { name: 'Chinese Yuan', symbol: '¥' }, AUD: { name: 'Australian Dollar', symbol: 'A$' },
    CAD: { name: 'Canadian Dollar', symbol: 'C$' }
  };
  const currencyCode = f.helpers.arrayElement(Object.keys(currencies)) as string;
  const currencyInfo = currencies[currencyCode] ?? { name: 'US Dollar', symbol: '$' };
  return {
    city: f.location.city(), region: f.location.state(), country: f.location.country(),
    countryCode: randomCountryCode(),
    continent: f.helpers.arrayElement(['North America', 'South America', 'Europe', 'Asia', 'Africa', 'Oceania']),
    lat, lng, altitude: f.helpers.maybe(() => f.number.int({ min: 0, max: 4000 }), { probability: 0.5 }),
    timezone: f.location.timeZone(), population: f.number.int({ min: 50000, max: 15000000 }),
    elevation: f.number.int({ min: 0, max: 3000 }), areaCode: f.string.numeric(3),
    postalCode: f.location.zipCode(), currency: { code: currencyCode, ...currencyInfo },
    language: { code: f.helpers.arrayElement(['en', 'fr', 'de', 'ja', 'zh', 'es', 'ru']), name: f.helpers.arrayElement(['English', 'French', 'German', 'Japanese', 'Chinese', 'Spanish', 'Russian']) },
    callingCode: `+${f.number.int({ min: 1, max: 99 })}`,
    mapUrl: `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}&zoom=12`
  };
}

function generateCreditCard(f: Faker, holderName: string): Record<string, unknown> {
  const type = f.helpers.arrayElement(['Visa', 'Mastercard', 'Amex', 'Discover', 'JCB', 'UnionPay'] as const);
  const number = generateCardNumber(type);
  const expiryYear = f.number.int({ min: new Date().getFullYear() + 1, max: new Date().getFullYear() + 7 });
  const expiryMonth = f.number.int({ min: 1, max: 12 }).toString().padStart(2, '0');
  const banks: Record<string, string> = { Visa: 'Bank of America', Mastercard: 'Citibank', Amex: 'American Express', Discover: 'Discover Financial', JCB: 'Japan Credit Bureau', UnionPay: 'China UnionPay' };
  return {
    type, number, numberFormatted: formatCardNumber(number, type),
    cvv: type === 'Amex' ? f.string.numeric(4) : f.string.numeric(3),
    expiryMonth, expiryYear: expiryYear.toString().slice(-2),
    expiryFormatted: `${expiryMonth}/${expiryYear.toString().slice(-2)}`,
    holderName, issuerBank: banks[type] ?? 'Unknown Bank', issuerCountry: f.location.country(),
    issuedDate: f.date.past({ years: 3 }).toISOString().split('T')[0],
    creditLimit: f.helpers.arrayElement([1000, 2500, 5000, 7500, 10000, 15000, 25000, 50000]),
    billingAddress: generateAddress(f),
    swift: f.string.alpha({ length: 4, casing: 'upper' }) + randomCountryCode() + f.string.alphanumeric(6).toUpperCase(),
    iban: `${randomCountryCode()}${f.string.numeric(2)}${f.string.alphanumeric(20).toUpperCase()}`
  };
}

function generateCompany(f: Faker): Record<string, unknown> {
  const name = f.company.name().replace(/[^a-zA-Z\s]/g, '').trim();
  const domain = name.toLowerCase().replace(/\s+/g, '') + '.com';
  const style = f.helpers.arrayElement(['shapes', 'identicon', 'bottts']);
  const seed = f.string.alphanumeric(8);
  return {
    name, legalName: `${name} ${f.helpers.arrayElement(['Inc', 'LLC', 'Corp', 'Ltd'])}`,
    ticker: f.helpers.maybe(() => f.string.alpha({ length: 4, casing: 'upper' }), { probability: 0.4 }),
    type: f.helpers.arrayElement(['LLC', 'Corp', 'Inc', 'Ltd', 'GmbH']),
    industry: f.helpers.arrayElement(['Technology', 'Finance', 'Healthcare', 'Retail', 'Manufacturing', 'Energy', 'Real Estate', 'Media', 'Transportation', 'Education']),
    sector: f.helpers.arrayElement(['Software', 'Hardware', 'Banking', 'Insurance', 'Pharmaceuticals', 'E-Commerce', 'Oil & Gas', 'Renewable Energy', 'Construction']),
    founded: f.number.int({ min: 1950, max: 2023 }), employees: f.number.int({ min: 5, max: 500000 }),
    revenue: f.number.int({ min: 100000, max: 100000000000 }),
    website: `https://www.${domain}`, email: `info@${domain}`, phone: f.phone.number(),
    description: f.company.catchPhrase(), ceo: f.person.fullName(),
    headquarters: generateAddress(f),
    logo: `https://api.dicebear.com/7.x/${style}/svg?seed=${seed}&backgroundColor=0a0a12`,
    logoAlt: `https://logo.clearbit.com/${domain}`,
    ein: `${f.string.numeric(2)}-${f.string.numeric(7)}`, duns: f.string.numeric(9), naicsCode: f.string.numeric(6),
    stockExchange: f.helpers.maybe(() => f.helpers.arrayElement(['NYSE', 'NASDAQ', 'LSE', 'TSE', 'HKEX']), { probability: 0.4 }),
    socialMedia: { twitter: `@${f.internet.username()}`, linkedin: `https://linkedin.com/company/${f.internet.username()}`, facebook: f.helpers.maybe(() => `https://facebook.com/${f.internet.username()}`, { probability: 0.7 }) }
  };
}

function generateVehicle(f: Faker, ownerName: string): Record<string, unknown> {
  const makes = ['Toyota', 'Ford', 'Honda', 'Chevrolet', 'BMW', 'Mercedes', 'Audi', 'Volkswagen', 'Tesla', 'Hyundai', 'Kia', 'Nissan', 'Subaru', 'Mazda'];
  const models: Record<string, string[]> = {
    Toyota: ['Camry', 'Corolla', 'RAV4', 'Highlander', 'Prius'], Ford: ['F-150', 'Mustang', 'Explorer', 'Escape', 'Focus'],
    Honda: ['Civic', 'Accord', 'CR-V', 'Pilot', 'HR-V'], Chevrolet: ['Silverado', 'Equinox', 'Malibu', 'Traverse'],
    BMW: ['3 Series', '5 Series', 'X3', 'X5', '7 Series'], Mercedes: ['C-Class', 'E-Class', 'GLE', 'S-Class', 'GLC'],
    Audi: ['A4', 'Q5', 'A6', 'Q7', 'A3'], Volkswagen: ['Golf', 'Passat', 'Tiguan', 'Atlas'],
    Tesla: ['Model 3', 'Model Y', 'Model S', 'Model X'], Hyundai: ['Sonata', 'Tucson', 'Elantra', 'Santa Fe'],
    Kia: ['Optima', 'Sportage', 'Telluride', 'Sorento'], Nissan: ['Altima', 'Rogue', 'Sentra', 'Pathfinder'],
    Subaru: ['Outback', 'Forester', 'Impreza', 'Crosstrek'], Mazda: ['Mazda3', 'Mazda6', 'CX-5', 'CX-9']
  };
  const make = f.helpers.arrayElement(makes) as string;
  const modelList = models[make] ?? ['Model X'];
  const model = f.helpers.arrayElement(modelList) as string;
  return {
    vin: generateVIN(), make, model, year: f.number.int({ min: 2010, max: 2024 }),
    color: f.vehicle.color(), type: f.helpers.arrayElement(['Sedan', 'SUV', 'Truck', 'Coupe', 'Hatchback', 'Minivan']),
    fuelType: make === 'Tesla' ? 'Electric' : f.helpers.arrayElement(['Gasoline', 'Diesel', 'Hybrid', 'Electric']),
    transmission: f.helpers.arrayElement(['Automatic', 'Manual', 'CVT']),
    mileage: f.number.int({ min: 0, max: 200000 }),
    plateNumber: `${f.string.alpha({ length: 3, casing: 'upper' })}${f.string.numeric(4)}`,
    plateState: f.location.state({ abbreviated: true }),
    registrationDate: f.date.past({ years: 5 }).toISOString().split('T')[0],
    insuranceCompany: f.helpers.arrayElement(['State Farm', 'Geico', 'Progressive', 'Allstate', 'USAA', 'Liberty Mutual']),
    insurancePolicy: `${f.string.alpha({ length: 2, casing: 'upper' })}-${f.string.numeric(8)}`,
    owner: ownerName
  };
}

function generateCrypto(f: Faker): Record<string, unknown> {
  const mnemonicWords = ['abandon', 'ability', 'able', 'about', 'above', 'absent', 'absorb', 'abstract', 'absurd', 'abuse', 'access', 'accident', 'account', 'accuse', 'achieve', 'acid', 'acoustic', 'acquire', 'across', 'act', 'action', 'actor', 'actual', 'adapt', 'add', 'addict', 'address', 'adjust', 'admit', 'adult'];
  return {
    bitcoin: { address: generateBitcoinAddress(), privateKey: genHex(64), balance: f.number.float({ min: 0, max: 10, fractionDigits: 8 }) },
    ethereum: { address: generateEthAddress(), privateKey: '0x' + genHex(64), balance: f.number.float({ min: 0, max: 50, fractionDigits: 6 }) },
    wallet: { mnemonic: f.helpers.arrayElements(mnemonicWords, { min: 12, max: 12 }), passphrase: f.internet.password({ length: 20 }) },
    exchanges: Array.from({ length: f.number.int({ min: 1, max: 3 }) }, () => ({
      name: f.helpers.arrayElement(['Binance', 'Coinbase', 'Kraken', 'KuCoin', 'Bybit', 'OKX']),
      username: f.internet.username(), email: f.internet.email(), twoFa: f.string.numeric(6)
    }))
  };
}

function generateInternet(f: Faker): Record<string, unknown> {
  const username = f.internet.username();
  const domain = f.internet.domainName();
  const password = f.internet.password({ length: 20, memorable: false, pattern: /[A-Za-z0-9!@#$%]/ });
  const hasUpper = /[A-Z]/.test(password), hasLower = /[a-z]/.test(password), hasNum = /[0-9]/.test(password), hasSpec = /[!@#$%]/.test(password);
  const strengthScore = [password.length > 12, hasUpper, hasLower, hasNum, hasSpec].filter(Boolean).length;
  const strength = strengthScore >= 4 ? 'very-strong' : strengthScore === 3 ? 'strong' : strengthScore === 2 ? 'fair' : 'weak';
  return {
    username, password, passwordStrength: strength, email: f.internet.email().toLowerCase(),
    emailProvider: f.helpers.arrayElement(['gmail.com', 'yahoo.com', 'outlook.com', 'protonmail.com', 'icloud.com']),
    domain, website: `https://${domain}`, ipv4: f.internet.ip(), ipv6: f.internet.ipv6(), macAddress: generateMAC(),
    userAgent: `Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${f.number.int({ min: 100, max: 120 })}.0.0.0 Safari/537.36`,
    cookieId: f.string.uuid(), googleAnalyticsId: `UA-${f.string.numeric(9)}-${f.number.int({ min: 1, max: 9 })}`,
    socialAccounts: { twitter: `@${username}`, instagram: username, facebook: `${f.person.firstName().toLowerCase()}.${f.person.lastName().toLowerCase()}`, github: username, linkedin: `in/${username}-${f.string.alphanumeric(6)}`, reddit: `u/${username}`, discord: `${username}#${f.string.numeric(4)}` },
    apiKeys: { aws: `AKIA${f.string.alphanumeric(16).toUpperCase()}`, stripe: `sk_live_${f.string.alphanumeric(24)}`, twilio: `AC${f.string.alphanumeric(32)}` },
    sshKey: generateSSHKey()
  };
}

function generateFullProfile(locale: string, types: string[]): Record<string, unknown> {
  const f = getFaker(locale);
  const result: Record<string, unknown> = { id: f.string.uuid(), generatedAt: new Date().toISOString(), locale };
  const generateAll = types.includes('full_profile');
  if (generateAll || types.includes('person')) result['person'] = generatePerson(f);
  if (generateAll || types.includes('network')) result['network'] = generateNetwork(f);
  if (generateAll || types.includes('location')) result['location'] = generateLocation(f);
  if (generateAll || types.includes('credit_card')) {
    const personData = result['person'] as Record<string, unknown> | undefined;
    const name = typeof personData?.['fullName'] === 'string' ? personData['fullName'] : f.person.fullName();
    result['creditCard'] = generateCreditCard(f, name);
  }
  if (generateAll || types.includes('company')) result['company'] = generateCompany(f);
  if (generateAll || types.includes('vehicle')) {
    const personData = result['person'] as Record<string, unknown> | undefined;
    const name = typeof personData?.['fullName'] === 'string' ? personData['fullName'] : f.person.fullName();
    result['vehicle'] = generateVehicle(f, name);
  }
  if (generateAll || types.includes('cryptocurrency')) result['crypto'] = generateCrypto(f);
  if (generateAll || types.includes('internet')) result['internet'] = generateInternet(f);
  return result;
}

self.addEventListener('message', (event: MessageEvent<WorkerRequest>) => {
  const { id, type, payload } = event.data;
  if (type === 'generate') {
    const { types, locale, count, seed } = payload;
    if (seed) getFaker(locale).seed(parseInt(seed, 36) || 0);
    try {
      const results: unknown[] = [];
      for (let i = 0; i < count; i++) {
        results.push(generateFullProfile(locale, types));
        self.postMessage({ id, type: 'progress', progress: ((i + 1) / count) * 100 } as WorkerResponse);
      }
      self.postMessage({ id, type: 'result', data: results } as WorkerResponse);
    } catch (err) {
      self.postMessage({ id, type: 'error', error: err instanceof Error ? err.message : 'Unknown error' } as WorkerResponse);
    }
  }
});

export {};
