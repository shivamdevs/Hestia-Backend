import PocketBase from "pocketbase";
import { ENV } from "@/constants/env";
import type {
	GoogleTokenInfo,
	JsonRecord,
	NativeIdentity,
} from "@/types/auth.type";
import { logger } from "@/utils/logger.util";

// Initialize a shared PB instance for backend admin tasks
const pb = new PocketBase(ENV.POCKETBASE_URL);
pb.autoCancellation(false);

export function randomId() {
	return crypto.randomUUID();
}

export function makeRandomPassword() {
	return `${crypto.randomUUID()}_${Date.now()}_Hestia!`;
}

export async function verifyGoogleIdToken(
	idToken: string,
): Promise<NativeIdentity> {
	logger.info("Verifying Google ID token");
	const response = await fetch(
		`https://oauth2.googleapis.com/tokeninfo?id_token=${
			encodeURIComponent(
				idToken,
			)
		}`,
		{ method: "GET" },
	);

	const body = (await response.json()) as GoogleTokenInfo & JsonRecord;
	if (!response.ok) {
		logger.error("Google token verification failed", body);
		throw new Error(
			`Google token verification failed (${response.status}).`,
		);
	}

	if (!body.email) {
		throw new Error("Google token missing email.");
	}

	if (body.email_verified !== "true") {
		throw new Error("Google email is not verified.");
	}

	if (ENV.GOOGLE_CLIENT_IDS.length > 0) {
		if (!body.aud || !ENV.GOOGLE_CLIENT_IDS.includes(body.aud)) {
			throw new Error(
				"Google token audience does not match configured GOOGLE_CLIENT_IDS.",
			);
		}
	}

	logger.info(`Google token verified successfully for ${body.email}`);
	return {
		provider: "google",
		providerId: body.sub,
		emailVerified: Boolean(body.email_verified),
		email: body.email,
		name: body.name,
		avatarUrl: body.picture,
	};
}

export async function resolveNativeIdentity(
	provider: string,
	body: JsonRecord,
) {
	if (provider === "google") {
		const idToken = body.idToken;
		if (typeof idToken !== "string" || !idToken) {
			throw new Error("Missing idToken.");
		}
		return verifyGoogleIdToken(idToken);
	}

	throw new Error(`Native provider '${provider}' is not implemented.`);
}

export async function pbSuperuserAuth() {
	logger.info("Authenticating with PocketBase superuser");
	try {
		await pb.collection("_superusers").authWithPassword(
			ENV.POCKETBASE_SUPERUSER_EMAIL,
			ENV.POCKETBASE_SUPERUSER_PASSWORD,
		);
		return pb.authStore.token;
	} catch (err) {
		logger.error("Failed to authenticate as superuser", err);
		throw err;
	}
}

export async function findOrCreateUserByEmail(args: {
	email: string;
	name?: string;
	avatarUrl?: string;
	providerId?: string;
	providerUsername?: string;
}) {
	logger.info(`Finding or creating user by email: ${args.email}`);

	// Ensure pb is authenticated as admin
	await pbSuperuserAuth();

	try {
		const list = await pb.collection("users").getList(1, 1, {
			filter: pb.filter("email = {:email}", { email: args.email }),
		});

		const existing = list.items?.[0];
		if (existing?.id) {
			logger.info(`User found, ID: ${existing.id}`);
			const patch: Record<string, unknown> = {};

			if (args.name && existing.name !== args.name) {
				patch.name = args.name;
			}

			if (args.avatarUrl && existing.avatarUrl !== args.avatarUrl) {
				patch.avatarUrl = args.avatarUrl;
			}

			if (Object.keys(patch).length > 0) {
				logger.info(`Updating user fields`, Object.keys(patch));
				await pb.collection("users").update(existing.id, patch);
				return await pb.collection("users").getOne(existing.id);
			}
			return existing;
		}

		logger.info(`User not found, creating new user for ${args.email}`);
		const generatedPassword = makeRandomPassword();
		const createData: Record<string, unknown> = {
			email: args.email,
			password: generatedPassword,
			passwordConfirm: generatedPassword,
			name: args.name ?? args.email.split("@")[0],
			avatarUrl: args.avatarUrl,
			verified: true,
			emailVisibility: true,
		};

		const created = await pb.collection("users").create(createData);
		return created;
	} catch (err) {
		logger.error("Failed to find or create user", err);
		throw err;
	}
}

export async function registerExternalAuth(args: {
	userId: string;
	provider: string;
	providerId?: string;
}) {
	if (!args.providerId) return;

	logger.info(
		`Registering ${args.provider} as an external auth provider for ${args.userId}`,
	);
	await pbSuperuserAuth();

	const usersCollectionRef = "_pb_users_auth_";

	try {
		const existingAuths = await pb.collection("_externalAuths").getList(
			1,
			1,
			{
				filter: pb.filter(
					"provider = {:provider} && recordRef = {:recordRef} && collectionRef = {:collectionRef}",
					{
						provider: args.provider,
						recordRef: args.userId,
						collectionRef: usersCollectionRef,
					},
				),
			},
		);

		if (existingAuths.items.length === 0) {
			await pb.collection("_externalAuths").create({
				collectionRef: usersCollectionRef,
				recordRef: args.userId,
				provider: args.provider,
				providerId: args.providerId,
			});
			logger.info("Successfully linked external provider as Superuser");
		}
	} catch (err) {
		logger.warn("Failed to register external auth provider manually", err);
	}
}

export async function issuePocketBaseUserSession(args: { userId: string }) {
	logger.info(`Issuing session for userId: ${args.userId}`);
	await pbSuperuserAuth();

	try {
		// Use native SDK impersonate function instead of raw HTTP fetch API
		const impersonateClient = await pb.collection("users").impersonate(
			args.userId,
			604800,
		); // 7 days

		return {
			token: impersonateClient.authStore.token,
			record: impersonateClient.authStore.record as JsonRecord,
		};
	} catch (err) {
		logger.error("Failed to issue session via impersonate", err);
		throw err;
	}
}
