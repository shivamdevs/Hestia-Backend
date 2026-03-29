import { Router } from "@/lib/builder";
import * as authController from "@/controllers/auth.controller";
import { ENV } from "@/constants/env";

export const authRouter = new Router("/auth");

// Map exact paths for known native providers
for (const provider of ENV.ENABLED_NATIVE_PROVIDERS) {
	authRouter.post(`/native/${provider}`, authController.nativeAuthHandler);
}
