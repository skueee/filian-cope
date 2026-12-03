import { describe, expect, it } from "vitest";
import {
	AUTH_HEADER,
	callFetch,
	expectValidMailBasics,
	listSubscribers,
	mockHostinger,
	mockHostingerError,
	postAuthed,
	postJson,
	sentMails,
} from "./helpers.ts";

describe("POST /subscribe", () => {
	it("stores the subscriber and sends a confirmation email", async () => {
		mockHostinger();

		const res = await postAuthed("/subscribe", {
			name: "Jane Doe",
			email: "jane@example.com",
			message: "FILIAN IS LOST",
		});
		expect(res.status).toBe(200);

		const subs = await listSubscribers();
		expect(subs).toHaveLength(1);
		expect(subs[0]).toMatchObject({
			name: "Jane Doe",
			email: "jane@example.com",
			message: "FILIAN IS LOST",
		});
		expect(typeof subs[0].id).toBe("string");
		expect(subs[0].id.length).toBeGreaterThan(0);

		expect(sentMails).toHaveLength(1);
		const mail = sentMails[0];
		expectValidMailBasics(mail);
		expect(mail.body.to).toEqual(["jane@example.com"]);
		expect(mail.body.bcc).toBeUndefined();
		expect(mail.body.subject).toBe("Hey there, thanks for subscribing!");
		expect(mail.body.html).toContain("Thanks for subscribing");
		expect(mail.body.text).toContain("Thanks for subscribing");

		// The confirmation email must carry an unsubscribe link for THIS id
		expect(mail.body.html).toContain(`/unsubscribe/${subs[0].id}`);
		expect(mail.body.text).toContain(`/unsubscribe/${subs[0].id}`);
	});

	it("generates a unique id for each subscriber", async () => {
		mockHostinger();

		await postAuthed("/subscribe", {
			name: "Jane",
			email: "jane@example.com",
		});
		await postAuthed("/subscribe", {
			name: "John",
			email: "john@example.com",
		});

		const subs = await listSubscribers();
		expect(subs).toHaveLength(2);
		expect(subs[0].id).not.toBe(subs[1].id);
	});

	it("allows omitting the optional message", async () => {
		mockHostinger();

		const res = await postAuthed("/subscribe", {
			name: "Jane",
			email: "jane@example.com",
		});
		expect(res.status).toBe(200);

		const subs = await listSubscribers();
		expect(subs).toHaveLength(1);
		expect(subs[0].message ?? "").toBe("");
	});

	it("ignores unexpected extra fields", async () => {
		mockHostinger();

		const res = await postAuthed("/subscribe", {
			name: "Jane",
			email: "jane@example.com",
			honeypot: "",
			extra: 42,
		});
		expect(res.status).toBe(200);
		expect(await listSubscribers()).toHaveLength(1);
	});

	it.each([
		["missing name", { email: "jane@example.com" }],
		["missing email", { name: "Jane" }],
		["empty object", {}],
		["non-string name", { name: 42, email: "jane@example.com" }],
		["non-string email", { name: "Jane", email: null }],
		[
			"non-string message",
			{ name: "Jane", email: "jane@example.com", message: 5 },
		],
		["array body", []],
		["null body", null],
		["string body", "nope"],
	])("rejects a malformed body: %s", async (_label, body) => {
		mockHostinger();

		const res = await postAuthed("/subscribe", body);
		expect(res.status).toBe(400);

		expect(await listSubscribers()).toHaveLength(0);
		expect(sentMails).toHaveLength(0);
	});

	it("rejects a body that is not valid JSON", async () => {
		mockHostinger();

		const res = await callFetch("/subscribe", {
			method: "POST",
			headers: {
				Authorization: AUTH_HEADER,
				"Content-Type": "application/json",
			},
			body: "{this is not json",
		});
		expect(res.status).toBe(400);

		expect(await listSubscribers()).toHaveLength(0);
		expect(sentMails).toHaveLength(0);
	});

	it("requires POST (other methods get a 404)", async () => {
		for (const method of ["GET", "PUT", "DELETE"] as const) {
			const res = await callFetch("/subscribe", {
				method,
				headers: { Authorization: AUTH_HEADER },
			});
			expect(res.status).toBe(404);
		}
		expect(await listSubscribers()).toHaveLength(0);
	});

	it("does nothing at all when unauthenticated", async () => {
		mockHostinger();

		const res = await postJson("/subscribe", {
			name: "Jane",
			email: "jane@example.com",
		});
		expect(res.status).toBe(401);

		expect(await listSubscribers()).toHaveLength(0);
		expect(sentMails).toHaveLength(0);
	});

	it("rejects subscribing the same email twice (email is UNIQUE)", async () => {
		mockHostinger();

		const payload = { name: "Jane", email: "jane@example.com" };
		const first = await postAuthed("/subscribe", payload);

		expect(first.status).toBe(200);
		await expect(postAuthed("/subscribe", payload)).rejects.toThrow(
			/UNIQUE constraint failed: subscribers\.email/,
		);

		expect(await listSubscribers()).toHaveLength(1);
		expect(sentMails).toHaveLength(1);
	});

	it("still responds 200 even if the confirmation provider is down", async () => {
		// Hostinger fails; the subscription itself (the DB write) already
		// succeeded, so the user-facing result should not be a 5xx.
		mockHostingerError();
		const res = await postAuthed("/subscribe", {
			name: "Jane",
			email: "jane@example.com",
		});
		expect(res.status).toBeLessThan(500);

		// The subscriber must not be lost just because the email failed.
		expect(await listSubscribers()).toHaveLength(1);
	});
});
