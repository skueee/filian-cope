import { Configuration, SendApi, V1SendRequest } from "hostinger-mail-api-sdk";
import type { usptoCase } from "./index";
import { renderUsptoUpdateEmail } from "./emails/uspto-update";
import { env } from "cloudflare:workers";

const send: SendApi = null;

export async function sendTrademarkMail(data: usptoCase) {
	send ??= new SendApi({ accessToken: env.hostinger_api_key });

	const email = renderUsptoUpdateEmail(data);
	const dest: string[] = (
		await env.DB.prepare("SELECT email FROM messages").all()
	).results.map((row) => row.email);

	const request = {
		to: ["me@skue.dev"],
		bcc: dest,
		displayName: "Filian Cope",
		subject: "FILIAN trademark got updated!",
		html: email.html,
		text: email.text,
	} as V1SendRequest;

	await send.sendEmail(env.hostinger_mailbox_id, request);
}
