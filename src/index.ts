import { ENV } from "@/constants/env";
import { errorHandler } from "@/lib/error";
import { routeBuilder, Router } from "@/lib/builder";
import { checkHealth } from "@/lib/health";
import { cors } from "./lib/cors";
import { authRouter } from "@/routes/auth.route";
import { logger } from "@/utils/logger.util";

const app = new Router();
app.get("/health", checkHealth);

app.routes(authRouter);

const server = Bun.serve({
	port: ENV.PORT,
	development: ENV.ENVIRONMENT !== "production",
	error: errorHandler,
	fetch: routeBuilder(cors(), app),
});

const port = server.port;

logger.info("Hestia backend started");
logger.info(`- Port: ${port}`);
logger.info(`- Health: http://localhost:${port}/health`);
logger.info(`- Configured for: Native OAuth with PocketBase`);
