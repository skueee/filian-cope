import { env } from "cloudflare:workers";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import {
	expectValidMailBasics,
	getStoredCheckId,
	mockHostinger,
	mockUsptoJson,
	mockUsptoText,
	runScheduled,
	seedCheckId,
	seedSubscriber,
	sentMails,
	statusEntry,
	usptoPayload,
	usptoRequests,
	USPTO_API_KEY,
	USPTO_URL,
} from "./helpers.ts";
import { network } from "./server.ts";

describe("scheduled() trademark check", () => {
	it("passes the configured USPTO API key", async () => {
		await seedCheckId(1);
		mockUsptoJson(usptoPayload([statusEntry(1)]));

		await runScheduled();

		expect(usptoRequests).toHaveLength(1);
		expect(usptoRequests[0].apiKey).toBe(USPTO_API_KEY);
	});

	it("sends one update email to all subscribers when the status advanced", async () => {
		const jane = await seedSubscriber({ email: "jane@example.com" });
		const john = await seedSubscriber({ email: "john@example.com" });
		await seedCheckId(37);
		mockHostinger();
		mockUsptoJson(
			usptoPayload([
				statusEntry(38, { entryDesc: "NEW_STATUS_DESC" }),
				statusEntry(37, { entryDesc: "OLD_STATUS_DESC" }),
			]),
		);

		await runScheduled();

		expect(sentMails).toHaveLength(1);
		const mail = sentMails[0];
		expectValidMailBasics(mail);
		expect(mail.body.to).toEqual(["me@skue.dev"]);
		expect(mail.body.bcc).toHaveLength(2);
		expect([...mail.body.bcc!].sort()).toEqual([jane.email, john.email].sort());
		expect(mail.body.subject).toBe("FILIAN trademark got updated!");
		expect(mail.body.html).toContain("NEW_STATUS_DESC");
		expect(mail.body.text).toContain("NEW_STATUS_DESC");

		expect(await getStoredCheckId()).toBe(38);
	});

	it("shows the previous status alongside the new one", async () => {
		await seedSubscriber();
		await seedCheckId(36);
		mockHostinger();
		mockUsptoJson(
			usptoPayload([
				statusEntry(38, { entryDesc: "NEWEST_DESC" }),
				statusEntry(37, { entryDesc: "MIDDLE_DESC" }),
				statusEntry(36, { entryDesc: "OLDEST_DESC" }),
			]),
		);

		await runScheduled();

		expect(sentMails).toHaveLength(1);
		expect(sentMails[0].body.html).toContain("NEWEST_DESC");
		expect(sentMails[0].body.html).toContain("MIDDLE_DESC");
		expect(await getStoredCheckId()).toBe(38);
	});

	it("sends nothing when the status has not changed", async () => {
		await seedSubscriber();
		await seedCheckId(38);
		mockHostinger();
		mockUsptoJson(usptoPayload([statusEntry(38), statusEntry(37)]));

		await runScheduled();

		expect(sentMails).toHaveLength(0);
		expect(await getStoredCheckId()).toBe(38);
	});

	it("sends nothing when the stored id is ahead of the API", async () => {
		await seedSubscriber();
		await seedCheckId(50);
		mockHostinger();
		mockUsptoJson(usptoPayload([statusEntry(38), statusEntry(37)]));

		await runScheduled();

		expect(sentMails).toHaveLength(0);
		expect(await getStoredCheckId()).toBe(50);
	});

	it("emails only the current subscribers", async () => {
		const staying = await seedSubscriber({ email: "staying@example.com" });
		const leaving = await seedSubscriber({ email: "leaving@example.com" });
		// "leaving" unsubscribed between the last check and this one
		await env.DB.prepare("DELETE FROM subscribers WHERE id = ?")
			.bind(leaving.id)
			.run();
		await seedCheckId(37);
		mockHostinger();
		mockUsptoJson(usptoPayload([statusEntry(38), statusEntry(37)]));

		await runScheduled();

		expect(sentMails).toHaveLength(1);
		expect(sentMails[0].body.bcc).toEqual([staying.email]);
	});

	it("skips the broadcast but still advances the clock with zero subscribers", async () => {
		await seedCheckId(37);
		mockHostinger();
		mockUsptoJson(usptoPayload([statusEntry(38), statusEntry(37)]));

		await runScheduled();

		// Design decision: broadcasting to nobody is pointless, so no email...
		expect(sentMails).toHaveLength(0);
		// ...but the check id must still advance, or the first real subscriber
		// would receive a stale-status email later.
		expect(await getStoredCheckId()).toBe(38);
	});

	it("seeds itself on a fresh database and sends exactly one email ever", async () => {
		await seedSubscriber();
		mockHostinger();
		mockUsptoJson(usptoPayload([statusEntry(38), statusEntry(37)]));

		// First run on an empty worker_data table.
		await runScheduled();
		expect(sentMails).toHaveLength(1);
		expect(await getStoredCheckId()).toBe(38);

		// Second run with the same API data must NOT email again.
		await runScheduled();
		expect(sentMails).toHaveLength(1);
		expect(await getStoredCheckId()).toBe(38);
	});

	it("handles an empty prosecution history gracefully", async () => {
		await seedSubscriber();
		await seedCheckId(37);
		mockHostinger();
		mockUsptoJson(usptoPayload([]));

		await runScheduled();

		expect(sentMails).toHaveLength(0);
		expect(await getStoredCheckId()).toBe(37);
	});

	it("handles an unexpected USPTO payload shape gracefully", async () => {
		await seedSubscriber();
		await seedCheckId(37);
		mockHostinger();
		mockUsptoJson({ hello: "world" });

		await runScheduled();

		expect(sentMails).toHaveLength(0);
		expect(await getStoredCheckId()).toBe(37);
	});

	it("survives a USPTO 500 without emailing or advancing", async () => {
		await seedSubscriber();
		await seedCheckId(37);
		mockHostinger();
		mockUsptoText("Internal Server Error", 500);

		await runScheduled();

		expect(sentMails).toHaveLength(0);
		expect(await getStoredCheckId()).toBe(37);
	});

	it("survives a USPTO network failure without emailing or advancing", async () => {
		await seedSubscriber();
		await seedCheckId(37);
		mockHostinger();
		network.use(http.get(USPTO_URL, () => HttpResponse.error()));

		await runScheduled();

		expect(sentMails).toHaveLength(0);
		expect(await getStoredCheckId()).toBe(37);
	});
});
