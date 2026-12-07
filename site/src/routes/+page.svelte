<script lang="ts">
	import { enhance } from '$app/forms';
	import { TURNSTILE_SITE_KEY } from '$app/env/public';

	const submitted_sentences = [
		'Submitted with success!',
		'Turned out nicely!',
		'Finished correctly!'
	];

	const name_placeholder_sentences = [
		'Jane Doe',
		'John Doe',
		'Filian Filian',
		'Filipino Boy',
		'Jean Dupont'
	];
	const email_placeholder_sentences = [
		'john.doe@filianislost.com',
		'mick.rosoft@slop.com',
		'powerhouse@vercel.com',
		'filian@filian.filian'
	];

	function getRandomFromArray<T>(content: T[]): T {
		return content[Math.floor(Math.random() * content.length)];
	}

	let submitted = $state(false);
	let loading = $state(false);
	let form_error = $state<string | null>(null);

	let widgetId: string | null = null;
	let turnstilePromise: Promise<TurnstileApi> | null = null;

	function loadTurnstile(): Promise<TurnstileApi> {
		if (window.turnstile) return Promise.resolve(window.turnstile);

		if (!turnstilePromise) {
			turnstilePromise = new Promise<TurnstileApi>((resolve, reject) => {
				const script = document.createElement('script');
				script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
				script.async = true;
				script.defer = true;
				script.onload = () => {
					if (window.turnstile) resolve(window.turnstile);
					else reject(new Error('Turnstile failed to load'));
				};
				script.onerror = () => reject(new Error('Turnstile failed to load'));
				document.head.appendChild(script);
			}).catch((error) => {
				turnstilePromise = null;
				throw error;
			});
		}

		return turnstilePromise;
	}

	function turnstile(node: HTMLElement) {
		let destroyed = false;
		let id: string | null = null;

		loadTurnstile()
			.then((api) => {
				if (destroyed) return;
				id = api.render(node, {
					sitekey: TURNSTILE_SITE_KEY,
					action: 'subscribe',
					theme: 'auto'
				});
				widgetId = id;
			})
			.catch((error) => {
				console.error(error);
				form_error = 'The human verification widget could not be loaded. Please reload the page.';
			});

		return {
			destroy() {
				destroyed = true;
				if (id && window.turnstile) window.turnstile.remove(id);
				if (widgetId === id) widgetId = null;
			}
		};
	}
</script>

<main class="flex flex-col items-center py-10">
	<div
		class="mx-auto my-8 flex w-full max-w-4xl flex-col gap-10 rounded-xl border-2 border-black p-8 sm:p-14"
	>
		{#if loading}
			<div>
				<h2>Loading...</h2>
				<p>I got no budget on animations, but I swear it is working very hard.</p>
			</div>
		{:else if form_error}
			<div>
				<h2>An error ocurred...</h2>
				<p>{form_error}</p>
				<p>Please report this error at me@skue.dev!</p>
			</div>
		{:else if submitted}
			<div>
				<h2>{getRandomFromArray(submitted_sentences)}</h2>
				<p>You are going to get a confirmation email in a couple of minutes</p>
			</div>
		{:else}
			<form
				method="POST"
				class="space-y-6 text-lg"
				use:enhance={() => {
					loading = true;
					return async ({ result, update }) => {
						loading = false;

						if (result.type === 'success') {
							submitted = true;
							await update();
						} else if (result.type === 'failure') {
							form_error = (result.data?.error as string) ?? 'Submission failed';
							await update();
						} else if (result.type === 'error') {
							form_error = result.error?.message ?? 'An unexpected error occurred';
						} else {
							await update();
						}
					};
				}}
			>
				<div>
					<label for="name" class="mb-3 block text-xl font-semibold">Name:</label>
					<input
						class="w-full rounded-full border-2 px-4 py-2"
						type="text"
						id="name"
						name="name"
						maxlength="100"
						placeholder={getRandomFromArray(name_placeholder_sentences)}
						required={true}
					/>
				</div>

				<div>
					<label for="email" class="mb-3 block text-xl font-semibold">Email:</label>
					<input
						class="w-full rounded-full border-2 px-4 py-2"
						type="email"
						id="email"
						name="email"
						maxlength="255"
						placeholder={getRandomFromArray(email_placeholder_sentences)}
						required={true}
					/>
				</div>

				<div>
					<label for="message" class="mb-3 block text-xl font-semibold">Message:</label>
					<textarea
						class="w-full rounded-2xl border-2 px-4 py-3"
						id="message"
						name="message"
						maxlength="1000"
						rows="4"
						placeholder="You want to leave me a message? Well here's your chance! I'll read it btw"
					></textarea>
				</div>

				<div class="flex w-full justify-center">
					<div use:turnstile></div>
				</div>

				<div class="flex w-full justify-center">
					<button
						class="rounded-full bg-black px-7 py-2 text-white hover:cursor-pointer hover:border-2 hover:border-black hover:bg-white hover:text-black"
						type="submit"
					>
						Submit!
					</button>
				</div>
			</form>
			<p class="text-center text-sm">
				By submitting this form, you confirm that the email provided is yours.<br />It is possible
				that I add more "newslesters" to this. If I ever do, you will be opt-out by default of it.
				The only "newslester" I will opt-in people by default if I add it is one to notify of the
				arrival of new "newslesters"
			</p>
		{/if}
	</div>
</main>
