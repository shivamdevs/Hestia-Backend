import type { HandlerFunction } from "./builder";

export type CorsOptions = {
	allowedOrigins: string[] | string | "*";
	allowedMethods: string[] | string | "*";
	allowedHeaders: string[] | string | "*";
};

function parseOption(
	option?: string[] | string | "*",
	defaultValue: string = "*",
): string {
	option = option || defaultValue;

	if (option === "*") {
		return "*";
	} else if (Array.isArray(option)) {
		return option.join(",");
	} else {
		return option || defaultValue;
	}
}

export function cors(
	options: Partial<CorsOptions> = {},
): HandlerFunction {
	return async (req: Request, res: Response, next: () => Promise<void>) => {
		res.headers.set(
			"access-control-allow-origin",
			parseOption(options.allowedOrigins),
		);
		res.headers.set(
			"access-control-allow-methods",
			parseOption(options.allowedMethods),
		);
		res.headers.set(
			"access-control-allow-headers",
			parseOption(options.allowedHeaders),
		);

		if (req.method === "OPTIONS") {
			return new Response(null, { status: 204, headers: res.headers });
		}

		await next();
		return res;
	};
}
