import { env } from "cloudflare:workers";
import { nanoid } from "nanoid";
import { sendConfirmationEmail } from "../sendmail";

export async function subscribe(email: string, name: string, message?: string) {
	const id = nanoid()
	const { success } = await env.DB.prepare(
		"INSERT INTO subscribers (name, email, message, id) VALUES (?, ?, ?, ?)",
	)
		.bind(name, email, message, id)
		.run();

	if (!success) {
		return new Response("Something has gone wrong when putting into DB", {
			status: 500,
		});
	}

	sendConfirmationEmail(email, name, id);

	return new Response("OK", { status: 200 });
}

// For checking if the request is correctly formed
type SubscribeBody = { name: string; email: string; message?: string };

export function isSubscribeBody(body: unknown): body is SubscribeBody {
	if (typeof body !== "object" || body === null) return false;
	const b = body as Record<string, unknown>;

	if (typeof b.name !== "string" || typeof b.email !== "string") return false;
	if (b.message !== undefined && typeof b.message !== "string") return false;

	return true;
}
