import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

export enum WebsitePageKey {
  Home = 'home',
  About = 'about',
  Isomvn = 'isomvn',
}

export interface WebsiteTranslations {
  vi: Record<string, string>;
  en: Record<string, string>;
}

@Entity('website_pages')
@Index('website_pages_page_unique', ['page'], { unique: true })
export class WebsitePage {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 16 })
  page!: WebsitePageKey;

  @Column({ type: 'json' })
  content!: WebsiteTranslations;

  @Column({ type: 'int', unsigned: true })
  revision!: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
