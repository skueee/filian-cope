import type { Actions } from './$types';
import { BACKEND_URL, BACKEND_API_KEY } from '$app/env/private';

export const actions = {
	default: async ({ request }) => {
		const data = await request.formData();
		const name = data.get('name');
		const email = data.get('email');
		const message = data.get('message');

		const url: string = BACKEND_URL + 'subscribe';
		const response = await fetch(url, {
			method: 'POST',
			body: JSON.stringify({ name, email, message: message ?? '' }),
			headers: { Authorization: 'Bearer ' + BACKEND_API_KEY }
    });

		return { status: response.status, text: response.statusText, ok: response.ok }
	}
} satisfies Actions;
