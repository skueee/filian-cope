import { isSubscribeBody, subscribe } from "./api/subscribe";
import { isUnsubscribeBody, unsubscribe } from "./api/unsubscribe";
import { sendTrademarkMail } from "./sendmail";

// This does not map every field in the response, only the ones required
export type usptoCase = {
	statuses: caseStatus[];
};

// This maps every field in a field in the prosecutionHistory
type caseStatus = {
	entryNumber: number;
	entryCode: string;
	entryType: string;
	proceedingNum: number;
	entryDate: string;
	entryDesc: string;
};

export default {
	async fetch(req, env) {
		const url = new URL(req.url);

		const authHeader = req.headers.get("Authorization") || "";
		const token = authHeader.startsWith("Bearer ")
			? authHeader.slice(7).trim()
			: "";

		if (!token || token != env.VERCEL_LOGIN_TOKEN) {
			return new Response("Unauthorized", { status: 401 });
		}

		if (url.pathname === "/subscribe" && req.method === "POST") {
			const body = (await req.json()) as {
				name: string;
				email: string;
				message: string;
			};

			if (!isSubscribeBody(body)) {
				return new Response("Body is not formed correctly", { status: 400 });
			}

			return await subscribe(body.email, body.name);
		}

		if (url.pathname === "/unsubscribe" && req.method === "POST") {
			const body = (await req.json()) as {
				id: string;
			};

			if (!isUnsubscribeBody(body)) {
				return new Response("Body is not formed correctly", { status: 400 });
			}

			return await unsubscribe(body.id);
		}

		return new Response("Not found", { status: 404 });
	},

	// The scheduled handler is invoked at the interval set in our wrangler.jsonc's
	// [[triggers]] configuration.
	async scheduled(event, env): Promise<void> {
		const key = env.USPTO_API_KEY;

		const response = await fetch(
			"https://tsdrapi.uspto.gov/ts/cd/casestatus/sn99557803/info.json",
			{
				headers: { "USPTO-API-KEY": key },
			},
		);

		const data: any = await response.json(); // eslint-disable-line

		const content: usptoCase = {
			statuses: data.trademarks[0]?.prosecutionHistory ?? [],
		};

		const latest = content.statuses[0];

		let latest_check_id: number | null = await env.DB.prepare(
			"SELECT value FROM worker_data WHERE name = ?",
		)
			.bind("latest_check_id")
			.first("value");

		latest_check_id ??= 0

		if (latest.entryNumber > latest_check_id) {
			await sendTrademarkMail(content);

			await env.DB.prepare("UPDATE worker_data SET value = ? WHERE name = ?")
				.bind(latest.entryNumber, "latest_check_id")
				.run();
		}
	},
} satisfies ExportedHandler<Env>;
