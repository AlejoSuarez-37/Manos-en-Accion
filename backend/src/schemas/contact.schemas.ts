import { z } from 'zod';

const senderEmailSchema = z.email().max(254);
const subjectSchema = z.string().trim().min(1).max(200);
const messageSchema = z.string().trim().min(1).max(50_000);

export const corporateContactSchema = z.object({
    email: senderEmailSchema,
    title: subjectSchema,
    message: messageSchema,
});

export const volunteerApplicationSchema = z.object({
    email: senderEmailSchema,
    message: messageSchema,
});

export const donationConsultationSchema = z.object({
    email: senderEmailSchema,
    message: messageSchema,
});

export type CorporateContactDto = z.infer<typeof corporateContactSchema>;
export type VolunteerApplicationDto = z.infer<
    typeof volunteerApplicationSchema
>;
export type DonationConsultationDto = z.infer<
    typeof donationConsultationSchema
>;