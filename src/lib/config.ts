// Centralized app configuration
// These values can be overridden via environment variables (VITE_ prefix for client-side)

export const APP_CONFIG = {
  APP_NAME: import.meta.env.VITE_APP_NAME || 'Dukkzy',
  APP_DOMAIN: import.meta.env.VITE_APP_DOMAIN || 'https://dukkzy.com',
  ADMIN_PHONE: import.meta.env.VITE_ADMIN_PHONE || '9599420359',
  ADMIN_EMAIL: import.meta.env.VITE_ADMIN_EMAIL || 'apnadukkzy@gmail.com',
} as const;
