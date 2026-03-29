export type ErrorResponseDetails = {
	[key: string]: any;
};

export type ErrorResponseJson = {
	success: false;
	error: {
		message: string;
		details: ErrorResponseDetails;
	};
};

export class ApiError extends Error {
	public status: number;
	public details: ErrorResponseDetails;

	constructor(status: number, message: string);
	constructor(status: number, message: string, details: ErrorResponseDetails);
	constructor(
		status: number,
		message: string,
		details: ErrorResponseDetails = {},
	) {
		super(message);
		this.status = status;
		this.details = details;
	}

	static fromError(error: any, status: number = 500): ApiError {
		if (error instanceof ApiError) {
			return error;
		}
		return new ApiError(
			status,
			error.message || "An unexpected error occurred.",
			{
				originalError: {
					name: error.name,
					message: error.message,
					stack: error.stack,
					...error,
				},
			},
		);
	}
}

export function errorHandler(error: any): Response {
	const apiError = ApiError.fromError(error);
	const responseBody: ErrorResponseJson = {
		success: false,
		error: {
			message: apiError.message,
			details: apiError.details,
		},
	};

	return Response.json(responseBody, { status: apiError.status });
}
