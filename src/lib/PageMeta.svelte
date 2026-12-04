<!--
	Head tags of a page: title, description, canonical URL and the Open Graph / Twitter card tags used
	for link previews. Every page uses the one social image, static/og.png (scripts/make-og.ts): breed
	photos are not used there, because a preview would show them without their Commons credit.
	Absolute URLs use SITE_URL, so previews work once the site is served from that domain.
-->
<script lang="ts">
	import { page } from '$app/state';
	import { SITE_URL } from '$lib/site';

	let { title, description }: { title: string; description: string } = $props();

	const url = $derived(SITE_URL + page.url.pathname);
	const image = `${SITE_URL}/og.png`;
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<link rel="canonical" href={url} />
	<meta property="og:site_name" content="Dogtrails" />
	<meta property="og:type" content="website" />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:url" content={url} />
	<meta property="og:image" content={image} />
	<meta property="og:image:type" content="image/png" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:alt" content="Dogtrails: a night map of the world with one star per dog breed origin." />
	<meta name="twitter:card" content="summary_large_image" />
</svelte:head>
