import { Configuration, SendApi, V1SendRequest } from "hostinger-mail-api-sdk";
import type { usptoCase } from "./index";
import { renderUsptoUpdateEmail } from "./emails/uspto-update";
import { renderSubscriptionConfirmationEmail } from "./emails/subscription-confirmation";
import { env } from "cloudflare:workers";
import { renderUnsubscriptionConfirmationEmail } from "./emails/unsubscription-confirmation";

let send: SendApi | undefined = undefined;

export async function sendTrademarkMail(data: usptoCase) {
	send ??= new SendApi(
		new Configuration({ accessToken: env.hostinger_api_key }),
	);

	const email = await renderUsptoUpdateEmail(data);
	const dest = (
		await env.DB.prepare("SELECT email FROM subscribers").all()
	).results.map((row) => row.email) as string[];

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

export async function sendConfirmationEmail(
	address: string,
	name: string,
	id: string,
) {
	send ??= new SendApi(
		new Configuration({ accessToken: env.hostinger_api_key }),
	);

	const email = await renderSubscriptionConfirmationEmail(name, id);

	const request = {
		to: [address],
		displayName: "Filian Cope",
		subject: "Hey there, thanks for subscribing!",
		html: email.html,
		text: email.text,
	} as V1SendRequest;

	await send.sendEmail(env.hostinger_mailbox_id, request);
}

export async function sendUnsubscriptionEmail(address: string) {
	send ??= new SendApi(
		new Configuration({ accessToken: env.hostinger_api_key }),
	);

	const email = await renderUnsubscriptionConfirmationEmail();

	const request = {
		to: [address],
		displayName: "Filian Cope",
		subject: "You just unsubscribed!",
		html: email.html,
		text: email.text,
	} as V1SendRequest;

	await send.sendEmail(env.hostinger_mailbox_id, request);
}
