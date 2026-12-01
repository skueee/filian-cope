import { describe, expect, it } from "vitest";
import {
	AUTH_HEADER,
	callFetch,
	listSubscribers,
	mockHostinger,
	postAuthed,
	postJson,
	usptoRequests,
} from "./helpers.ts";

describe("Authorization & routing", () => {
	it("rejects requests without an Authorization header", async () => {
		const res = await callFetch("/subscribe", { method: "POST" });
		expect(res.status).toBe(401);
	});

	it("rejects requests with a wrong token", async () => {
		const res = await postJson(
			"/subscribe",
			{ name: "Jane", email: "jane@example.com" },
			{ Authorization: "Bearer wrong-token" },
		);
		expect(res.status).toBe(401);
	});

	it("rejects a Bearer scheme without a token", async () => {
		const res = await callFetch("/subscribe", {
			method: "POST",
			headers: { Authorization: "Bearer" },
		});
		expect(res.status).toBe(401);
	});

	it("rejects a non-Bearer scheme even with the right token", async () => {
		const res = await callFetch("/subscribe", {
			method: "POST",
			headers: { Authorization: `Basic ${AUTH_HEADER.slice(7)}` },
		});
		expect(res.status).toBe(401);
	});

	it("rejects every route when unauthenticated (auth before routing)", async () => {
		for (const [method, path] of [
			["GET", "/"],
			["GET", "/nope"],
			["POST", "/subscribe"],
			["POST", "/unsubscribe"],
		] as const) {
			const res = await callFetch(path, { method });
			expect(res.status).toBe(401);
		}
		expect(await listSubscribers()).toHaveLength(0);
	});

	it("returns 404 for unknown paths with valid auth", async () => {
		const res = await callFetch("/definitely-not-a-route", {
			method: "POST",
			headers: { Authorization: AUTH_HEADER },
		});
		expect(res.status).toBe(404);
	});

	it("accepts the configured token", async () => {
		mockHostinger();
		const res = await postAuthed("/subscribe", {
			name: "Jane",
			email: "jane@example.com",
		});
		expect(res.status).not.toBe(401);
	});

	it("does not hit external APIs on rejected requests", async () => {
		// Any outbound call here would be caught by the global safety net in
		// setup.ts and fail the test via `unexpectedRequests`.
		const res = await callFetch("/subscribe", { method: "POST" });
		expect(res.status).toBe(401);
		expect(usptoRequests).toHaveLength(0);
	});
});
