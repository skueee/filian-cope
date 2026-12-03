# Filian Cope

This repository should not be an example of what to do. The code quality is pretty frickin' bad.

## What does it do?

This is a "newsleter" that reports the changes in the FILIAN trademark.

It might, in the future, report other things as well if necessary.

## Could I contribute to it?

You can, but the code kinda runs on hopes and dreams, so good luck!

You can go read the [CONTRIBUTING.md](CONTRIBUTING.md)

## How does this work?

This is a worker running every 12 hours, retrieving the last update in the case. If it updated, it sends emails and updates the stored last update for the next check.

## Techs used

### Repo

**[npm](https://npmjs.org)**: deps management
**[prettier](https://prettier.io/)**: To format the repo
**[eslint](https://eslint.org/)**: To lint the repo

### Site

**[Vercel](https://vercel.com/)**: For hosting
**[Sveltekit](https://svelte.dev/)**: For the website

### Worker

**[Cloudflare Workers](https://www.cloudflare.com/products/workers/)**: The worker
**[USPTO API](https://data.uspto.gov/apis)**: The API that retrieves the case data
**[Hostinger Mail SDK]**: To send the mail with my personnal address
**[React Email](https://react.email)**: To create the mail
**[Nanoid](https://www.npmjs.com/package/nanoid)**: To create users id
**[vitest](https://vitest.dev/)**: To test the worker