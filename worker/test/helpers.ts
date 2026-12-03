import {
	applyD1Migrations,
	createExecutionContext,
	createScheduledController,
	waitOnExecutionContext,
} from "cloudflare:test";
import { env } from "cloudflare:workers";
import { http, HttpResponse } from "msw";
import { expect } from "vitest";
import worker from "../src/index.ts";
import { network } from "./server.ts";

// ---------------------------------------------------------------------------
// Constants (must match the test bindings in vitest.config.ts)
// ---------------------------------------------------------------------------

export const AUTH_HEADER = "Bearer test-backend-token";
export const HOSTINGER_AUTH = "Bearer test-hostinger-key";
export const MAILBOX_ID = "test-mailbox-id";
export const USPTO_API_KEY = "test-uspto-key";
export const USPTO_URL =
	"https://tsdrapi.uspto.gov/ts/cd/casestatus/sn99557803/info.json";
const HOSTINGER_SEND_URL =
	"https://api.mail.hostinger.com/api/v1/mailboxes/:mailboxId/send";

// ---------------------------------------------------------------------------
// D1 helpers
// ---------------------------------------------------------------------------

export type SubscriberRow = {
	id: string;
	name: string;
	email: string;
	message: string | null;
};

async function dropAllTables() {
	const { results } = await env.DB.prepare(
		`SELECT name
		 FROM sqlite_master
		 WHERE type = 'table'
		   AND name NOT LIKE 'sqlite_%'`,
	).all<{ name: string }>();

	if (results.length === 0) return;

	await env.DB.batch(
		results.map(({ name }) =>
			env.DB.prepare(`DROP TABLE IF EXISTS "${name.replaceAll('"', '""')}"`),
		),
	);
}

export async function applySchema() {
	// Start each test from the exact schema produced by worker/migrations.
	await dropAllTables();
	await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);
}

export async function seedSubscriber(
	overrides: Partial<SubscriberRow> = {},
): Promise<SubscriberRow> {
	const row: SubscriberRow = {
		id: `sub-${crypto.randomUUID().slice(0, 8)}`,
		name: "Test Subscriber",
		email: `user-${crypto.randomUUID().slice(0, 8)}@example.com`,
		message: null,
		...overrides,
	};
	await env.DB.prepare(
		"INSERT INTO subscribers (id, name, email, message) VALUES (?, ?, ?, ?)",
	)
		.bind(row.id, row.name, row.email, row.message)
		.run();
	return row;
}

export async function listSubscribers(): Promise<SubscriberRow[]> {
	const { results } = await env.DB.prepare(
		"SELECT * FROM subscribers",
	).all<SubscriberRow>();
	return results;
}

export async function seedCheckId(value: number) {
	await env.DB.prepare(
		"INSERT INTO worker_data (name, value) VALUES ('latest_check_id', ?)",
	)
		.bind(value)
		.run();
}

export async function getStoredCheckId(): Promise<number | null> {
	const row = await env.DB.prepare(
		"SELECT value FROM worker_data WHERE name = 'latest_check_id'",
	).first<{ value: string | number }>();
	return row ? Number(row.value) : null;
}

// ---------------------------------------------------------------------------
// USPTO fixtures & mock
// ---------------------------------------------------------------------------

export type StatusEntry = {
	entryNumber: number;
	entryCode: string;
	entryType: string;
	proceedingNum: number;
	entryDate: string;
	entryDesc: string;
};

export function statusEntry(
	entryNumber: number,
	overrides: Partial<StatusEntry> = {},
): StatusEntry {
	return {
		entryNumber,
		entryCode: `EC.${entryNumber}`,
		entryType: "Filing",
		proceedingNum: 0,
		entryDate: "2026-11-20",
		entryDesc: `ENTRY_DESC_${entryNumber}`,
		...overrides,
	};
}

export function usptoPayload(statuses: StatusEntry[]) {
	return { trademarks: [{ prosecutionHistory: statuses }] };
}

export const usptoRequests: { apiKey: string | null }[] = [];

export function mockUsptoJson(payload: unknown, status = 200) {
	network.use(
		http.get(USPTO_URL, ({ request }) => {
			usptoRequests.push({ apiKey: request.headers.get("USPTO-API-KEY") });
			return HttpResponse.json(payload as object, { status });
		}),
	);
}

export function mockUsptoText(body: string, status = 200) {
	network.use(
		http.get(USPTO_URL, ({ request }) => {
			usptoRequests.push({ apiKey: request.headers.get("USPTO-API-KEY") });
			return HttpResponse.text(body, { status });
		}),
	);
}

// ---------------------------------------------------------------------------
// Hostinger mail mock
// ---------------------------------------------------------------------------

export type SentMail = {
	mailboxId: string;
	authorization: string | null;
	body: {
		to?: string[];
		bcc?: string[];
		displayName?: string;
		subject?: string;
		html?: string;
		text?: string;
		[key: string]: unknown;
	};
};

export const sentMails: SentMail[] = [];

export function mockHostinger() {
	network.use(
		http.post(HOSTINGER_SEND_URL, async ({ request, params }) => {
			sentMails.push({
				mailboxId: String(params.mailboxId),
				authorization: request.headers.get("Authorization"),
				body: (await request.json()) as SentMail["body"],
			});
			return HttpResponse.json({ id: "mock-message-id" });
		}),
	);
}

export function mockHostingerError() {
	network.use(http.post(HOSTINGER_SEND_URL, () => HttpResponse.error()));
}

/** Assertions every mail sent from the worker must satisfy. */
export function expectValidMailBasics(mail: SentMail) {
	expect(mail.mailboxId).toBe(MAILBOX_ID);
	expect(mail.authorization).toBe(HOSTINGER_AUTH);
	expect(mail.body.displayName).toBe("Filian Cope");
	expect(typeof mail.body.html).toBe("string");
	expect(mail.body.html!.length).toBeGreaterThan(0);
	expect(typeof mail.body.text).toBe("string");
	expect(mail.body.text!.length).toBeGreaterThan(0);
}

// ---------------------------------------------------------------------------
// Worker invocation helpers
// ---------------------------------------------------------------------------

const IncomingRequest = Request<unknown, IncomingRequestCfProperties>;

export async function callFetch(path: string, init?: RequestInit) {
	const ctx = createExecutionContext();
	const response = await worker.fetch(
		new IncomingRequest(`https://worker.test${path}`, init),
		env,
		ctx,
	);
	await waitOnExecutionContext(ctx);
	return response;
}

export function postJson(
	path: string,
	body: unknown,
	headers: Record<string, string> = {},
) {
	return callFetch(path, {
		method: "POST",
		headers: { "Content-Type": "application/json", ...headers },
		body: JSON.stringify(body),
	});
}

export function postAuthed(path: string, body: unknown) {
	return postJson(path, body, { Authorization: AUTH_HEADER });
}

export async function runScheduled() {
	const ctx = createExecutionContext();
	await worker.scheduled(
		createScheduledController({
			scheduledTime: new Date(),
			cron: "0 */12 * * *",
		}),
		env,
		ctx,
	);
	await waitOnExecutionContext(ctx);
}
