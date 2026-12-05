// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		// interface Error {}
		// interface Locals {}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}

	interface TurnstileRenderOptions {
		sitekey: string;
		action?: string;
		theme?: 'light' | 'dark' | 'auto';
	}

	interface TurnstileApi {
		render(container: HTMLElement, options: TurnstileRenderOptions): string;
		reset(widgetId?: string): void;
		remove(widgetId: string): void;
	}

	interface Window {
		turnstile?: TurnstileApi;
	}
}

export {};
