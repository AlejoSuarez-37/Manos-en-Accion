import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity.js';

export const newsCategories = [
  'Actividades Río Luján',
  'Actividades Luchetti',
  'Voluntariado',
  'Gastronomía con Propósito',
  'Eventos',
  'Donaciones',
  'Peluquería Social',
] as const;

export type NewsCategory = (typeof newsCategories)[number];

export const newsTtls = ['6_months', '12_months', 'indefinite'] as const;

export type NewsTtl = (typeof newsTtls)[number];

@Entity('news')
export class News {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 200 })
  title: string;

  @Column({ type: 'varchar', length: 300, nullable: true })
  subtitle?: string | null;

  @Column({ name: 'body_html', type: 'text' })
  bodyHtml: string;

  @Column({ name: 'published_at', type: 'timestamp' })
  publishedAt: Date;

  @Column({
    type: 'enum',
    enum: [...newsCategories],
    enumName: 'news_category',
  })
  category: NewsCategory;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'author_id' })
  author?: User | null;

  @Column({ name: 'image_key' })
  imageKey: string;

  @Column({
    type: 'enum',
    enum: [...newsTtls],
    enumName: 'news_ttl',
    default: '6_months',
  })
  ttl: NewsTtl;

  @Column({ name: 'expires_at', type: 'timestamp', nullable: true })
  expiresAt: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}

export interface PublicNews {
  id: string;
  title: string;
  subtitle: string | null;
  bodyHtml: string;
  publishedAt: string;
  category: NewsCategory;
  authorId: string | null;
  imageUrl: string;
  ttl: NewsTtl;
  expiresAt: string | null;
}

export interface PublicNewsListItem {
  id: string;
  title: string;
  subtitle: string | null;
  excerpt: string;
  publishedAt: string;
  category: NewsCategory;
  authorId: string | null;
  imageUrl: string;
  expiresAt: string | null;
}

export interface PaginatedNews {
  items: PublicNewsListItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}