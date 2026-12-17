import { api } from "./api";

export const SOCIAL_LINK_ICON_OPTIONS = [
  { value: "youtube", label: "YouTube" },
  { value: "instagram", label: "Instagram" },
  { value: "facebook", label: "Facebook" },
  { value: "x", label: "X" },
  { value: "linkedin", label: "LinkedIn" },
  { value: "tiktok", label: "TikTok" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "web", label: "Sitio web" },
  { value: "other", label: "Otro" },
] as const;

export type SocialLinkIcon = (typeof SOCIAL_LINK_ICON_OPTIONS)[number]["value"];

export interface PublicSocialLink {
  id: string;
  position: number;
  name: string;
  url: string;
  icon: SocialLinkIcon;
}

export interface SocialLinkInput {
  name: string;
  url: string;
  icon: SocialLinkIcon;
}

export type UpdateSocialLinkInput = Partial<SocialLinkInput> & {
  position?: number;
};

export function getSocialLinks(): Promise<PublicSocialLink[]> {
  return api<PublicSocialLink[]>("/social-links");
}

export function createSocialLink(
  input: SocialLinkInput,
): Promise<PublicSocialLink> {
  return api<PublicSocialLink>("/social-links", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateSocialLink(
  id: string,
  input: UpdateSocialLinkInput,
): Promise<PublicSocialLink> {
  return api<PublicSocialLink>(
    `/social-links/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify(input),
    },
  );
}

export function deleteSocialLink(id: string): Promise<void> {
  return api<void>(`/social-links/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
