// Declare API Configuration
export const API_CONFIG = {
  BASE_URL: 'https://api.example.com', // API base URL
  TIMEOUT: 5000, // API request timeout (ms)
  HEADERS: {
    'Content-Type': 'application/json', // Request content type
    Accept: 'application/json', // Response content type
  },
  AUTH: {
    TOKEN: '',
    REFRESH_TOKEN: '',
  },

  MAX_RETRY_COUNT: 3, // Maximum number of retries
  API_LIMIT: 100, // API request limit
  RETRY_DELAY: 200,
  MIN_RETRY_DELAY: 100, // Minimum delay between retries (ms)
  MAX_TIMEOUT: 1000, // Maximum wait time (ms)
} as const;
