import { env } from "cloudflare:workers"
import { nanoid } from 'nanoid'

export function subscribe(email: string, name: string, message?: string) {
	const { success } = await env.DB.prepare(
    "INSERT INTO subscribers (name, email, message, id) VALUES (?, ?, ?, ?)"
  ).bind(name, email, message, nanoid()).run();

	if (!success) {
		return new Response("Something has gone wrong", { status: 500 })
	}

	return new Response("OK", { status: 200 })
}
