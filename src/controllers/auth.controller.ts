import { ENV } from "@/constants/env";
import { json } from "@/utils/response.util";
import { logger } from "@/utils/logger.util";
import type { JsonRecord } from "@/types/auth.type";
import * as authService from "@/services/auth.service";

export async function nativeAuthHandler(req: Request) {
	try {
		const url = new URL(req.url);
		const pathname = url.pathname;
		const provider = pathname.replace("/auth/native/", "").trim()
			.toLowerCase();

		if (!provider) {
			logger.warn("Native auth request missing provider");
			return json({ error: "Missing provider in route." }, {
				status: 400,
			});
		}

		if (!ENV.ENABLED_NATIVE_PROVIDERS.has(provider)) {
			logger.warn(`Native provider '${provider}' is not enabled.`);
			return json(
				{
					error:
						`Provider '${provider}' is not enabled. Add it to ENABLED_NATIVE_PROVIDERS.`,
				},
				{ status: 400 },
			);
		}

		logger.info(`Starting native auth for provider: ${provider}`);
		const body = (await req.json()) as JsonRecord;
		const identity = await authService.resolveNativeIdentity(
			provider,
			body,
		);

		const user = await authService.findOrCreateUserByEmail({
			email: identity.email,
			name: identity.name,
			avatarUrl: identity.avatarUrl,
			providerId: identity.providerId,
			providerUsername: identity.name
				? identity.name.toLowerCase().replace(/\s+/g, "")
				: undefined,
		});

		if (!user.id || typeof user.id !== "string") {
			logger.error("Failed to resolve PocketBase user id", user);
			return json({ error: "Failed to resolve PocketBase user id." }, {
				status: 500,
			});
		}

		// Register external OAuth provider
		await authService.registerExternalAuth({
			userId: user.id,
			provider: identity.provider,
			providerId: identity.providerId,
		});

		const auth = await authService.issuePocketBaseUserSession({
			userId: user.id,
		});

		logger.info(`Native auth successful for user ID: ${user.id}`);

		return json({
			provider,
			token: auth.token,
			record: auth.record,
		});
	} catch (error) {
		logger.error("Native auth handler failed", String(error));
		return json({ error: String(error) }, { status: 500 });
	}
}
