import { api } from "./api";

export type SponsorCategory = "corporate_support" | "friend_organizations";

export interface PublicSponsor {
  id: string;
  name: string;
  category: SponsorCategory;
  websiteUrl: string | null;
  imageUrl: string;
}

export function getSponsors(
  category?: SponsorCategory,
): Promise<PublicSponsor[]> {
  const query = category
    ? `?category=${encodeURIComponent(category)}`
    : "";

  return api<PublicSponsor[]>(`/sponsors${query}`);
}
