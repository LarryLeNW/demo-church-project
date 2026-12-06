import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { LibraryCategory, LibraryResourceType } from '../enums/library.enums.js';

/** Tài liệu thư viện bồi linh: sách PDF hoặc video bài giảng, song ngữ Anh - Việt. */
@Entity({ name: 'library_resources' })
export class LibraryResource {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'enum', enum: LibraryResourceType })
  type: LibraryResourceType;

  @Column({ name: 'title_vi', type: 'varchar', length: 200 })
  titleVi: string;

  @Column({ name: 'title_en', type: 'varchar', length: 200, nullable: true })
  titleEn: string | null;

  @Column({ name: 'description_vi', type: 'text', nullable: true })
  descriptionVi: string | null;

  @Column({ name: 'description_en', type: 'text', nullable: true })
  descriptionEn: string | null;

  @Column({ type: 'varchar', length: 150, comment: 'Tác giả (sách) hoặc diễn giả (video)' })
  author: string;

  @Column({ name: 'author_role_vi', type: 'varchar', length: 200, nullable: true })
  authorRoleVi: string | null;

  @Column({ name: 'author_role_en', type: 'varchar', length: 200, nullable: true })
  authorRoleEn: string | null;

  @Index()
  @Column({ type: 'enum', enum: LibraryCategory, default: LibraryCategory.Discipleship })
  category: LibraryCategory;

  @Column({ name: 'cover_url', type: 'varchar', length: 500, nullable: true })
  coverUrl: string | null;

  @Column({ name: 'file_url', type: 'varchar', length: 500, nullable: true, comment: 'Link tải sách PDF/EPUB' })
  fileUrl: string | null;

  @Column({ name: 'video_url', type: 'varchar', length: 500, nullable: true })
  videoUrl: string | null;

  @Column({ type: 'int', nullable: true, comment: 'Số trang (sách)' })
  pages: number | null;

  @Column({ name: 'file_size', type: 'varchar', length: 30, nullable: true, comment: 'VD: 3.4 MB' })
  fileSize: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true, comment: 'VD: PDF, EPUB' })
  format: string | null;

  @Column({ type: 'int', nullable: true, comment: 'Thời lượng video tính bằng giây' })
  duration: number | null;

  @Column({ name: 'is_published', type: 'boolean', default: true })
  isPublished: boolean;

  @Column({ name: 'order_index', type: 'int', default: 0 })
  orderIndex: number;

  @CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime' })
  updatedAt: Date;
}
