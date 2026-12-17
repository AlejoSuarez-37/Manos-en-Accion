import { api } from "./api";

export interface PublicMissionVision {
  whoWeAre: string | null;
  mission: string | null;
  vision: string | null;
  updatedAt: string | null;
}

export interface MissionVisionInput {
  whoWeAre: string;
  mission: string;
  vision: string;
}

export type UpdateMissionVisionInput = Partial<MissionVisionInput>;

export function getMissionVision(): Promise<PublicMissionVision> {
  return api<PublicMissionVision>("/mission-vision");
}

export function createMissionVision(
  input: MissionVisionInput,
): Promise<PublicMissionVision> {
  return api<PublicMissionVision>("/mission-vision", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateMissionVision(
  input: UpdateMissionVisionInput,
): Promise<PublicMissionVision> {
  return api<PublicMissionVision>("/mission-vision", {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function deleteMissionVision(): Promise<void> {
  return api<void>("/mission-vision", { method: "DELETE" });
}
