export type HTTPMethod =
	| "GET"
	| "POST"
	| "PUT"
	| "DELETE"
	| "PATCH"
	| "OPTIONS"
	| "HEAD";

export type NextFunction = () => Promise<void>;

export type HandlerFunction = (
	req: Request,
	res: Response,
	next: NextFunction,
) => Promise<Response> | Response | void;
export type Middleware = HandlerFunction;

export class Router {
	_handlers: {
		[pathname: string]: {
			[method in HTTPMethod]?: HandlerFunction;
		};
	} = {};
	_middlewares: Middleware[] = [];
	_prefix: string;
	_children: Router[] = [];
	private _methods: Set<HTTPMethod> = new Set([
		"GET",
		"POST",
		"PUT",
		"DELETE",
		"PATCH",
		"OPTIONS",
		"HEAD",
	]);

	constructor(prefix: string = "") {
		this._prefix = prefix;
	}

	use(middleware: Middleware) {
		this._middlewares.push(middleware);
	}

	_addRoute(
		method: HTTPMethod,
		pathname: string,
		handler: HandlerFunction,
	) {
		const fullPath = (`${this._prefix}${pathname}`).replace(/\/+/g, "/");
		if (!this._handlers[fullPath]) {
			this._handlers[fullPath] = {};
		}
		this._handlers[fullPath][method] = handler;
	}

	// to use in all methods
	all(pathname: string, handler: HandlerFunction) {
		for (const method of this._methods) {
			this._addRoute(method, pathname, handler);
		}
	}

	get(
		pathname: string,
		handler: HandlerFunction,
	) {
		this._addRoute("GET", pathname, handler);
	}

	post(
		pathname: string,
		handler: HandlerFunction,
	) {
		this._addRoute("POST", pathname, handler);
	}

	put(
		pathname: string,
		handler: HandlerFunction,
	) {
		this._addRoute("PUT", pathname, handler);
	}

	delete(
		pathname: string,
		handler: HandlerFunction,
	) {
		this._addRoute("DELETE", pathname, handler);
	}

	patch(
		pathname: string,
		handler: HandlerFunction,
	) {
		this._addRoute("PATCH", pathname, handler);
	}

	options(
		pathname: string,
		handler: HandlerFunction,
	) {
		this._addRoute("OPTIONS", pathname, handler);
	}

	head(
		pathname: string,
		handler: HandlerFunction,
	) {
		this._addRoute("HEAD", pathname, handler);
	}

	routes(childRouter: Router) {
		childRouter._prefix = `${this._prefix}${childRouter._prefix}`;
		this._children.push(childRouter);
	}
}

export function routeBuilder(
	...params: (Router | Middleware)[]
) {
	const routers = params.filter((p): p is Router => p instanceof Router);
	const globalMiddlewares = params.filter((p): p is Middleware =>
		typeof p === "function"
	);

	return async function fetchHandler(
		req: Request,
		_server: Bun.Server<{}>,
	): Promise<Response> {
		let handler: HandlerFunction | undefined;
		const middlewares: Middleware[] = [...globalMiddlewares];
		let res = new Response();

		function traverseRouters(
			availableRouters: Router[],
			pathname: string,
			method: HTTPMethod,
		) {
			for (const router of availableRouters) {
				if (!pathname.startsWith(router._prefix)) {
					continue;
				}

				middlewares.push(...router._middlewares);

				if (
					router._handlers[pathname] &&
					router._handlers[pathname][method]
				) {
					handler = router._handlers[pathname][method];
				}

				traverseRouters(router._children, pathname, method);
			}
		}

		const pathname = new URL(req.url).pathname;
		const method = req.method as HTTPMethod;
		traverseRouters(routers, pathname, method);

		if (!handler) {
			return new Response("Not Found", { status: 404 });
		}

		async function runMiddlewares(index: number): Promise<boolean> {
			if (index >= middlewares.length) {
				return true;
			}

			const middleware = middlewares[index];
			if (!middleware) {
				return true;
			}
			let nextCalled = false;
			const result = await middleware(req, res, async () => {
				nextCalled = true;
				await runMiddlewares(index + 1);
			});

			if (result instanceof Response) {
				res = result;
			}

			if (!nextCalled) {
				return false;
			}

			return true;
		}

		const shouldContinueToHandler = await runMiddlewares(0);
		if (!shouldContinueToHandler) {
			return res;
		}

		const result = await handler(req, res, async () => {
			return;
		});
		if (result instanceof Response) {
			return result;
		}

		return res;
	};
}
