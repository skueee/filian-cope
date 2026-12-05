import { fail } from '@sveltejs/kit';
import type { Actions } from './$types';
import {
	BACKEND_URL,
	BACKEND_API_KEY,
	TURNSTILE_SECRET_KEY,
	TURNSTILE_HOSTNAMES
} from '$app/env/private';

const expectedAction = 'subscribe';
const expectedHostnames = new Set(
	TURNSTILE_HOSTNAMES.split(',')
		.map((hostname) => hostname.trim())
		.filter(Boolean)
);

type SiteverifyResponse = {
	success: boolean;
	action?: string;
	hostname?: string;
	'error-codes'?: string[];
};

async function verifyTurnstile(token: unknown, remoteip: string): Promise<boolean> {
	if (
		typeof token !== 'string' ||
		token.length === 0 ||
		token.length > 2048 ||
		expectedHostnames.size === 0
	) {
		return false;
	}

	let result: SiteverifyResponse;
	try {
		const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
			method: 'POST',
			headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
			signal: AbortSignal.timeout(10_000),
			body: new URLSearchParams({
				secret: TURNSTILE_SECRET_KEY,
				response: token,
				remoteip
			})
		});

		if (!response.ok) throw new Error(`siteverify ${response.status}`);
		result = (await response.json()) as SiteverifyResponse;
	} catch (error) {
		console.error('Turnstile verification failed:', error);
		return false;
	}

	return (
		result.success === true &&
		result.action === expectedAction &&
		typeof result.hostname === 'string' &&
		expectedHostnames.has(result.hostname)
	);
}

export const actions = {
	default: async ({ request, getClientAddress }) => {
		const data = await request.formData();

		const verified = await verifyTurnstile(data.get('cf-turnstile-response'), getClientAddress());
		if (!verified) {
			return fail(403, { error: 'We could not verify that you are human. Please try again.' });
		}

		const name = data.get('name');
		const email = data.get('email');
		const message = data.get('message');

		const url: string = BACKEND_URL + 'subscribe';
		const response = await fetch(url, {
			method: 'POST',
			body: JSON.stringify({ name, email, message: message ?? '' }),
			headers: { Authorization: 'Bearer ' + BACKEND_API_KEY }
		});

		return { status: response.status, text: response.statusText, ok: response.ok };
	}
} satisfies Actions;
