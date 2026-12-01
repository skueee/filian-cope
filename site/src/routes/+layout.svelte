<script lang="ts">
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

{@render children()}
<footer>
	<div class="flex flex-row justify-center gap-5 text-xl">
		<a class="hover:underline" href="mailto:me@skue.dev" rel="noopener noreferrer" target="_blank">
			Contact
		</a>
		•
		<a
			class="hover:underline"
			href="https://github.com/skueee/filian-cope"
			rel="noopener noreferrer"
			target="_blank"
		>
			Source
		</a>
	</div>
</footer>
