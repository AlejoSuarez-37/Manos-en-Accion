import { api } from "./api";

export interface PublicTeamMember {
  id: string;
  position: number;
  name: string;
  role: string;
  bio: string | null;
  imageUrl: string;
}

export interface TeamMemberInput {
  name: string;
  role: string;
}

export type UpdateTeamMemberInput = Partial<TeamMemberInput> & {
  position?: number;
};

export function getTeamMembers(): Promise<PublicTeamMember[]> {
  return api<PublicTeamMember[]>("/team-members");
}

export function createTeamMember(
  input: TeamMemberInput,
  image: File,
): Promise<PublicTeamMember> {
  const body = new FormData();
  body.append("name", input.name);
  body.append("role", input.role);
  body.append("image", image);

  return api<PublicTeamMember>("/team-members", { method: "POST", body });
}

export function updateTeamMember(
  id: string,
  input: UpdateTeamMemberInput,
  image?: File | null,
): Promise<PublicTeamMember> {
  const body = new FormData();
  if (input.name !== undefined) body.append("name", input.name);
  if (input.role !== undefined) body.append("role", input.role);
  if (input.position !== undefined) {
    body.append("position", String(input.position));
  }
  if (image) body.append("image", image);

  return api<PublicTeamMember>(`/team-members/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body,
  });
}

export function deleteTeamMember(id: string): Promise<void> {
  return api<void>(`/team-members/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
