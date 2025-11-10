export interface CreatedRecord {
	id: string;
	url: string;
	created_at: string;
	guest_name?: string | null;
	source_photo_url?: string | null;
	status?: string | null;
	claimed_by?: string | null;
	claimed_at?: string | null;
	signed_at?: string | null;
}

export interface ListResult<T> {
	items: T[];
}
