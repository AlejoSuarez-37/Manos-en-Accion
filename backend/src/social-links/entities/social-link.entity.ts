import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export const socialLinkIcons = [
  'youtube',
  'instagram',
  'facebook',
  'x',
  'linkedin',
  'tiktok',
  'whatsapp',
  'web',
  'other',
] as const;

export type SocialLinkIcon = (typeof socialLinkIcons)[number];

@Entity('social_links')
export class SocialLink {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'int' })
  position: number;

  @Column({ length: 120 })
  name: string;

  @Column({ type: 'varchar', length: 2048 })
  url: string;

  @Column({
    type: 'enum',
    enum: [...socialLinkIcons],
    enumName: 'social_link_icon',
    default: 'other',
  })
  icon: SocialLinkIcon;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}

export interface PublicSocialLink {
  id: string;
  position: number;
  name: string;
  url: string;
  icon: SocialLinkIcon;
}
