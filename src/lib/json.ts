export function json(
	body: any,
	status: number = 200,
	init: ResponseInit = {},
): Response {
	return Response.json(body, {
		...init,
		status,
	});
}
