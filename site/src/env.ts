import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	BACKEND_URL: {},
  BACKEND_API_KEY: {},
  TURNSTILE_SITE_KEY: {},
  TURNSTILE_SECRET_KEY: {},
});
