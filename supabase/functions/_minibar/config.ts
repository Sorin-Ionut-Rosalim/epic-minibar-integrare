// Setările funcțiilor de server, citite din variabilele de mediu (secretele Supabase).
// Secretele se pun cu `npx supabase secrets set NUME=valoare` (vezi README), niciodată în cod.
import type { BillingData, NetopiaEnv } from './netopia.ts';

// Cheia publică cu care NETOPIA semnează notificările. E publică (nu e un secret): o publică NETOPIA
// în pluginul oficial WooCommerce v2. Se poate înlocui cu secretul MINIBAR_NETOPIA_PUBLIC_KEY dacă NETOPIA dă alta.
export const NETOPIA_PUBLIC_KEY_DEFAULT = `-----BEGIN PUBLIC KEY-----
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAy6pUDAFLVul4y499gz1P
gGSvTSc82U3/ih3e5FDUs/F0Jvfzc4cew8TrBDrw7Y+AYZS37D2i+Xi5nYpzQpu7
ryS4W+qvgAA1SEjiU1Sk2a4+A1HeH+vfZo0gDrIYTh2NSAQnDSDxk5T475ukSSwX
L9tYwO6CpdAv3BtpMT5YhyS3ipgPEnGIQKXjh8GMgLSmRFbgoCTRWlCvu7XOg94N
fS8l4it2qrEldU8VEdfPDfFLlxl3lUoLEmCncCjmF1wRVtk4cNu+WtWQ4mBgxpt0
tX2aJkqp4PV3o5kI4bqHq/MS7HVJ7yxtj/p8kawlVYipGsQj3ypgltQ3bnYV/LRq
8QIDAQAB
-----END PUBLIC KEY-----
`;

export const ROOMS = ['Jungle Room', 'Epic Suite', 'Brick Room', 'Golden Room', 'Vanilla Room', 'Lagoon Suite'];

// Datele de facturare trimise la NETOPIA. Oaspetele dă doar emailul (decizie din 2026-11-21);
// restul sunt datele hotelului, până confirmă NETOPIA ce câmpuri sunt cu adevărat obligatorii.
// MOCK: codul poștal nu e verificat.
export const BILLING_DEFAULTS: Omit<BillingData, 'email' | 'details'> = {
  phone: '0721488244',
  firstName: 'Oaspete',
  lastName: 'Minibar',
  city: 'Sibiu',
  state: 'Sibiu',
  postalCode: '550000',
};
export const HOTEL_ADDRESS = 'Epic Boutique Sibiu, Strada Konrad Haas nr. 1, Sibiu';

export interface ServerConfig {
  netopiaEnv: NetopiaEnv;
  apiKey: string;
  posSignature: string;
  publicKeyPem: string;
  notifyUrl: string;
  allowedOrigins: string[]; // adresele de pe care se poate porni o plată (și spre care se întoarce clientul)
}

export function loadConfig(env: (name: string) => string | undefined): ServerConfig {
  const required = (name: string) => {
    const value = env(name);
    if (!value) throw new Error(`Lipsește variabila de mediu ${name}`);
    return value;
  };
  // Prefixul MINIBAR_: site-ul poate avea mai târziu alte plăți NETOPIA (rezervări), cu alt punct de vânzare.
  const netopiaEnv = (env('MINIBAR_NETOPIA_ENV') ?? 'sandbox') as NetopiaEnv;
  if (netopiaEnv !== 'sandbox' && netopiaEnv !== 'live') {
    throw new Error('MINIBAR_NETOPIA_ENV trebuie să fie sandbox sau live');
  }

  return {
    netopiaEnv,
    apiKey: required('MINIBAR_NETOPIA_API_KEY'),
    posSignature: required('MINIBAR_NETOPIA_POS_SIGNATURE'),
    publicKeyPem: env('MINIBAR_NETOPIA_PUBLIC_KEY') ?? NETOPIA_PUBLIC_KEY_DEFAULT,
    // MINIBAR_NOTIFY_URL doar la testul cu Supabase local: adresa publică (tunel) la care NETOPIA trimite
    // notificarea. Pe un proiect Supabase obișnuit nu se pune: adresa se formează singură.
    notifyUrl:
      env('MINIBAR_NOTIFY_URL') || `${required('SUPABASE_URL')}/functions/v1/minibar-notificare-netopia`,
    allowedOrigins: required('MINIBAR_ALLOWED_ORIGINS')
      .split(',')
      .map((o) => o.trim().replace(/\/$/, ''))
      .filter(Boolean),
  };
}
