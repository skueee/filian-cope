<script lang="ts">
	import { enhance } from '$app/forms';
	import type { ActionData } from './$types';

	let { form }: { form: ActionData } = $props();
</script>

<main class="flex flex-col items-center py-10">
	<div
		class="mx-auto flex w-full max-w-4xl flex-col gap-2 rounded-xl border-2 border-black p-8 sm:p-14"
	>
		{#if form?.error}
			<h2 class="text-xl font-bold">An error occured :(</h2>
			<br />
			<p>{form.error}</p>
			<p>If this does not look normal (which is probably the case), contact me at me@skue.dev</p>
		{:else if form?.unsubscribed}
			<h2 class="text-xl font-bold">Goodbye :)</h2>
			<br />
			<p>
				You should be unsubscribed by now, but if you ever get any new email, contact me and I'll
				make sure it does not happen again!
			</p>
			<p>
				Also, you should get a unsubscribtion confirmation email, contact me too if you don't get
				it.
			</p>
		{:else}
			<h2 class="text-xl font-bold">Unsubscribe</h2>
			<br />
			<p>Click the button below to stop receiving emails from this.</p>
			<div class="h-10 w-full"></div>
			<form method="POST" use:enhance class="flex w-full justify-center">
				<button
					class="rounded-full bg-black px-7 py-2 text-white hover:cursor-pointer hover:border-2 hover:border-black hover:bg-white hover:text-black"
					type="submit"
				>
					Unsubscribe
				</button>
			</form>
		{/if}
	</div>
</main>
