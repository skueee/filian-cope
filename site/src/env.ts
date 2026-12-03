import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	BACKEND_URL: {},
	BACKEND_API_KEY: {},
	TURNSTILE_SITE_KEY: { public: true },
	TURNSTILE_SECRET_KEY: {},
	TURNSTILE_HOSTNAMES: {
		schema: (value) => value ?? 'cope.skue.dev',
		description: 'Comma-separated list of hostnames allowed to solve the Turnstile widget'
	}
});
