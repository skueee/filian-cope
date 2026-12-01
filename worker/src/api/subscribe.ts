import { env } from "cloudflare:workers"
import { nanoid } from 'nanoid'
import { sendConfirmationEmail } from "../sendmail";

export async function subscribe(email: string, name: string, message?: string) {
	const { success } = await env.DB.prepare(
    "INSERT INTO subscribers (name, email, message, id) VALUES (?, ?, ?, ?)"
	).bind(name, email, message, nanoid()).run();

	if (!success) {
		return new Response("Something has gone wrong when putting into DB", { status: 500 })
	}

	sendConfirmationEmail(email, name)

	return new Response("OK", { status: 200 })
}
