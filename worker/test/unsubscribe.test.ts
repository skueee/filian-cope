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
	seedSubscriber,
	sentMails,
} from "./helpers.ts";

describe("POST /unsubscribe", () => {
	it("deletes the subscriber and sends a goodbye email", async () => {
		mockHostinger();
		const sub = await seedSubscriber({
			name: "Jane",
			email: "jane@example.com",
		});

		const res = await postAuthed("/unsubscribe", { id: sub.id });
		expect(res.status).toBe(200);

		expect(await listSubscribers()).toHaveLength(0);

		expect(sentMails).toHaveLength(1);
		const mail = sentMails[0];
		expectValidMailBasics(mail);
		expect(mail.body.to).toEqual(["jane@example.com"]);
		expect(mail.body.subject).toBe("You just unsubscribed!");
		expect(mail.body.html).toContain("unsubscribed");
		expect(mail.body.text).toContain("unsubscribed");
	});

	it("only deletes the targeted subscriber", async () => {
		mockHostinger();
		const leaving = await seedSubscriber({ email: "leaving@example.com" });
		const staying = await seedSubscriber({ email: "staying@example.com" });

		const res = await postAuthed("/unsubscribe", { id: leaving.id });
		expect(res.status).toBe(200);

		const subs = await listSubscribers();
		expect(subs).toHaveLength(1);
		expect(subs[0].id).toBe(staying.id);
	});

	it("returns 400 for an unknown id and sends nothing", async () => {
		mockHostinger();

		const res = await postAuthed("/unsubscribe", { id: "does-not-exist" });
		expect(res.status).toBe(400);

		expect(sentMails).toHaveLength(0);
	});

	it("returns 400 when unsubscribing twice (second attempt finds nothing)", async () => {
		mockHostinger();
		const sub = await seedSubscriber();

		const first = await postAuthed("/unsubscribe", { id: sub.id });
		const second = await postAuthed("/unsubscribe", { id: sub.id });

		expect(first.status).toBe(200);
		expect(second.status).toBe(400);
		// One goodbye email, not two.
		expect(sentMails).toHaveLength(1);
	});

	it.each([
		["missing id", {}],
		["non-string id", { id: 42 }],
		["null body", null],
		["array body", []],
	])("rejects a malformed body: %s", async (_label, body) => {
		mockHostinger();
		const sub = await seedSubscriber();

		const res = await postAuthed("/unsubscribe", body);
		expect(res.status).toBe(400);

		// No deletion, no email.
		expect(await listSubscribers()).toHaveLength(1);
		expect(subsStillThere(sub.id, await listSubscribers())).toBe(true);
		expect(sentMails).toHaveLength(0);
	});

	it("rejects a body that is not valid JSON", async () => {
		mockHostinger();
		await seedSubscriber();

		const res = await callFetch("/unsubscribe", {
			method: "POST",
			headers: {
				Authorization: AUTH_HEADER,
				"Content-Type": "application/json",
			},
			body: "{nope",
		});
		expect(res.status).toBe(400);

		expect(await listSubscribers()).toHaveLength(1);
		expect(sentMails).toHaveLength(0);
	});

	it("requires POST (other methods get a 404)", async () => {
		const res = await callFetch("/unsubscribe", {
			method: "GET",
			headers: { Authorization: AUTH_HEADER },
		});
		expect(res.status).toBe(404);
	});

	it("does nothing at all when unauthenticated", async () => {
		mockHostinger();
		const sub = await seedSubscriber();

		const res = await postJson("/unsubscribe", { id: sub.id });
		expect(res.status).toBe(401);

		expect(await listSubscribers()).toHaveLength(1);
		expect(sentMails).toHaveLength(0);
	});

	it("reports the deletion even if the goodbye email fails", async () => {
		mockHostingerError();
		const sub = await seedSubscriber();

		const res = await postAuthed("/unsubscribe", { id: sub.id });
		expect(res.status).toBeLessThan(500);

		// The user asked to leave: the row must be gone regardless of email.
		expect(await listSubscribers()).toHaveLength(0);
	});
});

function subsStillThere(id: string, rows: { id: string }[]): boolean {
	return rows.some((row) => row.id === id);
}
