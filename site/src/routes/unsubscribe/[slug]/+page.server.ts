import type { Actions } from './$types';
import { unsubscribe } from '#lib/unsubscribe.ts';

export const actions = {
	default: async ({ params }) => {
		const result = await unsubscribe(params.slug);

		if (result.code != 200) {
			return { error: result.status };
		}

		return { unsubscribed: true };
	}
} satisfies Actions;
