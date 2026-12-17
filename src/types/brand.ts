// What you SEND to POST, PUT and PATCH /brands.
// Rules found by testing (not in the docs, see finding 17):
export interface Brand {
  name: string; // required, max 120 characters
  slug: string; // required, must be unique (409 on a duplicate, T2)
}

export interface BrandResponse extends Brand {
  id: string;
}

export interface UpdateResponse {
  success: boolean;
}
