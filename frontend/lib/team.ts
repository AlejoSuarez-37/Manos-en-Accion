import { api } from "./api";

export interface PublicTeamMember {
  id: string;
  name: string;
  role: string;
  bio: string | null;
  imageUrl: string;
}

export function getTeamMembers(): Promise<PublicTeamMember[]> {
  return api<PublicTeamMember[]>("/team-members");
}
