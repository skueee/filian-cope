import { env } from "cloudflare:workers";
import { http, HttpResponse } from "msw";
import { afterAll, afterEach, beforeAll, beforeEach, expect } from "vitest";
import { applySchema, sentMails, usptoRequests } from "./helpers.ts";
import { network } from "./server.ts";

/**
 * Outbound requests that hit a host the current test did NOT explicitly mock.
 * The safety net handlers below record them and answer with a network error,
 * so nothing real ever leaves the test environment (no emails, no USPTO calls).
 */
export const unexpectedRequests: string[] = [];

beforeAll(() => {
	network.enable();
});

beforeEach(async () => {
	unexpectedRequests.length = 0;
	sentMails.length = 0;
	usptoRequests.length = 0;

	// Safety net: registered BEFORE the tests' own handlers, so any explicitly
	// mocked route matches first. Anything else to these hosts is a bug in the
	// test setup and is caught by the afterEach assertion below.
	network.use(
		http.all("https://api.mail.hostinger.com/*", ({ request }) => {
			unexpectedRequests.push(`${request.method} ${request.url}`);
			return HttpResponse.error();
		}),
		http.all("https://tsdrapi.uspto.gov/*", ({ request }) => {
			unexpectedRequests.push(`${request.method} ${request.url}`);
			return HttpResponse.error();
		}),
	);

	// Fresh, deterministic D1 schema for every test.
	await applySchema();
});

afterEach(() => {
	network.resetHandlers();
	expect(unexpectedRequests).toEqual([]);
});

afterAll(() => {
	network.disable();
});
