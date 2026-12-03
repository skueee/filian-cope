import { isSubscribeBody, subscribe } from "./api/subscribe";
import { isUnsubscribeBody, unsubscribe } from "./api/unsubscribe";
import { sendTrademarkMail } from "./sendmail";

async function readJson(req: Request): Promise<unknown | null> {
	try {
		return await req.json();
	} catch {
		return null;
	}
}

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
			const body = await readJson(req);
			if (body === null) {
				return new Response("Body is not formed correctly", { status: 400 });
			}

			if (!isSubscribeBody(body)) {
				return new Response("Body is not formed correctly", { status: 400 });
			}

			return await subscribe(body.email, body.name, body.message);
		}

		if (url.pathname === "/unsubscribe" && req.method === "POST") {
			const body = await readJson(req);
			if (body === null) {
				return new Response("Body is not formed correctly", { status: 400 });
			}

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
		let content: usptoCase;

		try {
			const response = await fetch(
				"https://tsdrapi.uspto.gov/ts/cd/casestatus/sn99557803/info.json",
				{
					headers: { "USPTO-API-KEY": env.USPTO_API_KEY },
				},
			);

			if (!response.ok) {
				console.error(
					`USPTO API returned ${response.status}, skipping this run`,
				);
				return;
			}

			const data: any = await response.json(); // eslint-disable-line

			content = {
				statuses: data?.trademarks?.[0]?.prosecutionHistory ?? [],
			};
		} catch (err) {
			console.error("Failed to fetch the USPTO status:", err);
			return;
		}

		const latest = content.statuses[0];
		if (!latest) {
			console.error("USPTO response contained no prosecution history");
			return;
		}

		const latest_check_id =
			(await env.DB.prepare("SELECT value FROM worker_data WHERE name = ?")
				.bind("latest_check_id")
				.first<number>("value")) ?? 0;

		if (latest.entryNumber <= latest_check_id) {
			return;
		}

		await sendTrademarkMail(content);

		await env.DB.prepare(
			`INSERT INTO worker_data (name, value) VALUES ('latest_check_id', ?)
			ON CONFLICT(name) DO UPDATE SET value = excluded.value`,
		)
			.bind(latest.entryNumber)
			.run();
	},
} satisfies ExportedHandler<Env>;
