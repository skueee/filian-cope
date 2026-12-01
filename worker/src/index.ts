import { isSubscribeBody, subscribe } from "./api/subscribe";
import { sendTrademarkMail } from "./sendmail";

/**
 * Welcome to Cloudflare Workers!
 *
 * This is a template for a Scheduled Worker: a Worker that can run on a
 * configurable interval:
 * https://developers.cloudflare.com/workers/platform/triggers/cron-triggers/
 *
 * - Run `npm run dev` in your terminal to start a development server
 * - Run `curl "http://localhost:8787/__scheduled?cron=*+*+*+*+*"` to see your Worker in action
 * - Run `npm run deploy` to publish your Worker
 *
 * Bind resources to your Worker in `wrangler.jsonc`. After adding bindings, a type definition for the
 * `Env` object can be regenerated with `npm run cf-typegen`.
 *
 * Learn more at https://developers.cloudflare.com/workers/
 */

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

// The TSDR API wraps the case in a "trademarks" array.
// Only the fields we consume are declared; the response contains many more.
type tsdrApiResponse = {
	trademarks: {
		prosecutionHistory?: caseStatus[];
	}[];
};

export default {
	async fetch(req, env) {
		const authHeader = req.headers.get("Authorization") || "";
		const token = authHeader.startsWith("Bearer ")
			? authHeader.slice(7).trim()
			: "";

		if (!token || token != env.VERCEL_LOGIN_TOKEN) {
			return new Response("Unauthorized", { status: 401 });
		}

		if (path === "/subscribe" && request.method === "POST") {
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

		const data: any = await response.json();

		const content: usptoCase = {
			statuses: data.trademarks[0]?.prosecutionHistory ?? [],
		};

		const latest = content.statuses[0];

		const latest_check_id = await env.DB.prepare(
			"SELECT value FROM worker_data WHERE name = ?",
		)
			.bind("latest_check_id")
			.first("value");

		if (latest.entryNumber > latest_check_id) {
			await sendTrademarkMail(content);

			await env.DB.prepare("UPDATE worker_data SET value = ? WHERE name = ?")
				.bind(latest.entryNumber, "latest_check_id")
				.run();
		}
	},
} satisfies ExportedHandler<Env>;
