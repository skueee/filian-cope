import { env } from "cloudflare:workers";
import { sendUnsubscriptionEmail } from "../sendmail";

export async function unsubscribe(id: string) {
	const results = await env.DB.batch([
		env.DB.prepare("SELECT * FROM subscribers WHERE id = ?").bind(id),
		env.DB.prepare("DELETE FROM subscribers WHERE id = ?").bind(id),
	]);

	const record = results[0].results[0] as { email: string } | undefined;

	if (!record) {
		return new Response("Subscriber did not exist", { status: 400 });
	}

	try {
		await sendUnsubscriptionEmail(record.email);
	} catch (err) {
		console.error("Unsubscription email failed:", err);
	}

	return new Response("OK", { status: 200 });
}

// For checking if the request is correctly formed
type UnsubscribeBody = { id: string };

export function isUnsubscribeBody(body: unknown): body is UnsubscribeBody {
	if (typeof body !== "object" || body === null) return false;
	const b = body as Record<string, unknown>;

	if (typeof b.id !== "string") return false;

	return true;
}
