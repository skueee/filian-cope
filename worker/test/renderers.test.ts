/**
 * Direct tests for the React Email templates. These exercise the async
 * render functions end-to-end, verifying they produce both HTML and plain
 * text and that the data actually lands in the output.
 */
import { describe, expect, it } from "vitest";
import { renderSubscriptionConfirmationEmail } from "../src/emails/subscription-confirmation.tsx";
import { renderUnsubscriptionConfirmationEmail } from "../src/emails/unsubscription-confirmation.tsx";
import { renderUsptoUpdateEmail } from "../src/emails/uspto-update.tsx";
import type { usptoCase } from "../src/index.ts";
import { statusEntry } from "./helpers.ts";

const caseData: usptoCase = {
	statuses: [
		statusEntry(38, { entryDesc: "NEW_STATUS_DESC" }),
		statusEntry(37, { entryDesc: "OLD_STATUS_DESC" }),
	],
};

describe("renderUsptoUpdateEmail", () => {
	it("renders html and text", async () => {
		const email = await renderUsptoUpdateEmail(caseData);

		expect(typeof email.html).toBe("string");
		expect(email.html.length).toBeGreaterThan(0);
		expect(typeof email.text).toBe("string");
		expect(email.text.length).toBeGreaterThan(0);
	});

	it("contains the newest and previous statuses in both formats", async () => {
		const email = await renderUsptoUpdateEmail(caseData);

		expect(email.html).toContain("NEW_STATUS_DESC");
		expect(email.html).toContain("OLD_STATUS_DESC");
		expect(email.text).toContain("NEW_STATUS_DESC");
		expect(email.text).toContain("OLD_STATUS_DESC");
	});

	it("links to the trademark page", async () => {
		const email = await renderUsptoUpdateEmail(caseData);
		expect(email.html).toContain("tmsearch.uspto.gov");
		expect(email.text).toContain("tmsearch.uspto.gov");
	});
});

describe("renderSubscriptionConfirmationEmail", () => {
	it("renders html and text for a subscriber", async () => {
		const email = await renderSubscriptionConfirmationEmail("Jane", "some-id");

		expect(typeof email.html).toBe("string");
		expect(email.html.length).toBeGreaterThan(0);
		expect(typeof email.text).toBe("string");
		expect(email.text.length).toBeGreaterThan(0);
	});

	it("contains the per-recipient unsubscribe link in both formats", async () => {
		const email = await renderSubscriptionConfirmationEmail("Jane", "some-id");

		expect(email.html).toContain("https://cope.skue.dev/unsubscribe/some-id");
		expect(email.text).toContain("https://cope.skue.dev/unsubscribe/some-id");
	});
});

describe("renderUnsubscriptionConfirmationEmail", () => {
	it("renders html and text", async () => {
		const email = await renderUnsubscriptionConfirmationEmail();

		expect(typeof email.html).toBe("string");
		expect(email.html.length).toBeGreaterThan(0);
		expect(typeof email.text).toBe("string");
		expect(email.text.length).toBeGreaterThan(0);
	});

	it("confirms the unsubscription", async () => {
		const email = await renderUnsubscriptionConfirmationEmail();
		expect(email.text).toMatch(/unsubscribed/i);
	});
});
