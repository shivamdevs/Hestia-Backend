function readEnv<T extends string | number | boolean>(
	key: string,
	defaultValue?: T,
): T {
	const value = process.env[key];
	const required = typeof defaultValue === "undefined" ||
		defaultValue === null;

	if (typeof value === "undefined") {
		if (required) {
			throw new Error(`Environment variable ${key} is not defined.`);
		}
		return defaultValue;
	}

	if (typeof defaultValue === "number") {
		const parsed = Number(value);
		if (isNaN(parsed)) {
			throw new Error(
				`Environment variable ${key} should be a number, but got: ${value}`,
			);
		}
		return parsed as T;
	}

	if (typeof defaultValue === "boolean") {
		if (["true", "1"].includes(value.toLowerCase())) {
			return true as T;
		}
		if (["false", "0"].includes(value.toLowerCase())) {
			return false as T;
		}
		throw new Error(
			`Environment variable ${key} should be a boolean (true/false), but got: ${value}`,
		);
	}
	return value as T;
}

function mapToArray(value: string): string[] {
	return value.split(",").map((item) => item.trim()).filter((item) =>
		item.length > 0
	);
}

function validate<T>(value: T, validSet: Set<T> | T[], fallback: T): T {
	if (Array.isArray(validSet)) {
		validSet = new Set(validSet);
	}
	if (validSet.has(value)) {
		return value;
	}
	console.warn(
		`Invalid value for environment variable: ${value}. Using fallback: ${fallback}`,
	);
	return fallback;
}

const port = readEnv("PORT", 8787);

export const ENV = {
	PORT: port,
	ENVIRONMENT: validate<"development" | "staging" | "production">(
		readEnv("ENVIRONMENT", "development"),
		["development", "staging", "production"],
		"development",
	),
	POCKETBASE_URL: readEnv<string>("POCKETBASE_URL"),
	PUBLIC_BASE_URL: readEnv<string>(
		"PUBLIC_BASE_URL",
		`http://localhost:${port}`,
	),
	GOOGLE_CLIENT_IDS: mapToArray(readEnv("GOOGLE_CLIENT_IDS", "")),
	POCKETBASE_SUPERUSER_EMAIL: readEnv("POCKETBASE_SUPERUSER_EMAIL", ""),
	POCKETBASE_SUPERUSER_PASSWORD: readEnv("POCKETBASE_SUPERUSER_PASSWORD", ""),
	ENABLED_NATIVE_PROVIDERS: new Set(
		mapToArray(readEnv("ENABLED_NATIVE_PROVIDERS", "google")).map((value) =>
			value.toLowerCase()
		),
	),
};
