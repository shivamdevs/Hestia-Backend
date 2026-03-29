export type JsonRecord = Record<string, unknown>;

export type GoogleTokenInfo = {
	aud?: string;
	email?: string;
	email_verified?: string;
	name?: string;
	picture?: string;
	sub?: string;
};

export type NativeIdentity = {
	provider: string;
	providerId?: string;
	providerUsername?: string;
	email: string;
	emailVerified: boolean;
	name?: string;
	avatarUrl?: string;
};

export type PocketBaseAuthResult = {
	token: string;
	record: JsonRecord;
};

export type PocketBaseListResult = {
	items?: JsonRecord[];
};
