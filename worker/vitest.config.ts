import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
	plugins: [
		cloudflareTest(async () => {
			const migrations = await readD1Migrations("./migrations");

			return {
				wrangler: { configPath: "./wrangler.jsonc" },
				miniflare: {
					bindings: {
						// Dummy values: no real secret is ever used in tests. MSW
						// intercepts every request to the Hostinger/USPTO hosts, so
						// nothing can be sent for real even by accident.
						USPTO_API_KEY: "test-uspto-key",
						hostinger_api_key: "test-hostinger-key",
						hostinger_mailbox_id: "test-mailbox-id",
						VERCEL_LOGIN_TOKEN: "test-backend-token",
						TEST_MIGRATIONS: migrations,
					},
				},
			};
		}),
	],
	test: {
		setupFiles: ["./test/setup.ts"],
	},
});
