export interface CreatedRecord {
	id: string;
	url: string;
	created_at: string;
	guest_name?: string | null;
	source_photo_url?: string | null;
}

export interface ListResult<T> {
	items: T[];
}

