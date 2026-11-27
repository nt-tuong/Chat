// Declare the application constants
export const APP = {
  NAME: 'My App', // Application name
  VERSION: '1.0.0', // Application version
  DESCRIPTION: 'This is a sample application', // Application description
  PRODUCTION: 'production', // Production environment
  DEVELOPMENT: 'development', // Development environment (keeping only this for clarity)
  API_URL: 'https://api.example.com', // API endpoint

  THEME: 'light', // Application theme
  SUPPORTED_LANGUAGES: ['en', 'es', 'fr'],
  SUPPORTS_DARK_MODE: true,
  SUPPORTED_FEATURES: ['notifications', 'analytics'],

  PREFIX: 'gunouta',

  STYLE_NAME: 'gunouta-style',

  MAIN_APP_ID: 'gunouta-main-app',
  SIDE_PANEL_ID: 'gunouta-side-panel',
  SNIPPET_APP_ID: 'gunouta-snippet-app',
} as const;

// Declare the magic numbers
export const MAGIC_NUMBERS = {
  DEFAULT_TIMEOUT: 500, // Default wait time (ms)
  ANIMATION_DURATION: 300, // Animation run time (ms)
} as const;

export const IS_CONNECTED = 'isConnected';
