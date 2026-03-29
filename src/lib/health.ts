import { json } from "./json";
import { ENV } from "@/constants/env";

export async function checkHealth() {
	return json({
		ok: true,
		message: "Server is healthy",
		timestamp: new Date().toISOString(),
		port: ENV.PORT,
		pocketbaseUrl: ENV.POCKETBASE_URL,
		publicBaseUrl: ENV.PUBLIC_BASE_URL,
		nativeGoogleAuthUrl: `${ENV.PUBLIC_BASE_URL}/auth/native/google`,
		enabledNativeProviders: Array.from(ENV.ENABLED_NATIVE_PROVIDERS),
	});
}
