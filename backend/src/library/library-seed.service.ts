import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { LibraryResource } from './entities/library-resource.entity.js';
import { LibraryCategory, LibraryResourceType } from './enums/library.enums.js';

@Injectable()
export class LibrarySeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(LibrarySeedService.name);

  constructor(
    @InjectRepository(LibraryResource)
    private readonly resourceRepo: Repository<LibraryResource>,
  ) {}

  async onApplicationBootstrap() {
    try {
      const count = await this.resourceRepo.count();
      if (count > 0) {
        return;
      }

      this.logger.log('Khởi tạo dữ liệu mẫu cho Thư Viện Sách & Video Bồi Linh...');

      const books: Partial<LibraryResource>[] = [
        {
          titleVi: 'Nguyên Tắc Môn Đồ Hóa Vững Vàng',
          titleEn: 'Foundations of Solid Discipleship',
          author: 'Chấp sự Tabitha Nguyen',
          authorRoleVi: 'Chủ tịch SAM • Giảng viên Môn đồ hóa',
          authorRoleEn: 'SAM President • Discipleship Faculty',
          category: LibraryCategory.Discipleship,
          pages: 148,
          coverUrl: '/covers/discipleship-101.svg',
          descriptionVi:
            'Cẩm nang hướng dẫn từng bước đồng hành cùng tân tín hữu từ khi tin Chúa đến khi trở thành người phục sự trung tín của Đấng Christ.',
          descriptionEn:
            'Step-by-step guidebook walking new believers from salvation to fruitful, lifelong Christian discipleship.',
          fileSize: '3.4 MB',
          format: 'PDF',
        },
        {
          titleVi: 'Giải Kinh Học Thực Hành Cho Tôi Tớ Chúa',
          titleEn: 'Practical Hermeneutics for Servants of God',
          author: 'Mục sư Jack Lee',
          authorRoleVi: 'Học giả Kinh Thánh • Dallas Fellowship',
          authorRoleEn: 'Biblical Scholar • Dallas Fellowship',
          category: LibraryCategory.Theology,
          pages: 210,
          coverUrl: '/covers/leadership-foundations.svg',
          descriptionVi:
            'Phương pháp đọc hiểu Kinh Thánh theo văn cảnh lịch sử - ngữ pháp và bố cục bài dạy Trường Chúa Nhật chuẩn mực.',
          descriptionEn:
            'Sound principles of biblical interpretation in grammatical-historical context with modern preaching application.',
          fileSize: '4.8 MB',
          format: 'PDF',
        },
        {
          titleVi: 'Kỷ Luật Tĩnh Nguyện & Lửa Thiêng Cầu Nguyện',
          titleEn: 'Spiritual Habits & Persistent Devotional Life',
          author: 'Ban Giảng Huấn SAM',
          authorRoleVi: 'Đội ngũ Mục vụ Đào tạo SAM',
          authorRoleEn: 'SAM Pastoral Equipping Team',
          category: LibraryCategory.Habits,
          pages: 120,
          coverUrl: '/covers/bible-habit.svg',
          descriptionVi:
            'Phương pháp SOAP đọc Kinh Thánh hằng ngày, kỹ thuật ngắt quãng ghi nhớ Lời Chúa và phá tan khô hạn thuộc linh.',
          descriptionEn:
            'SOAP Bible study method, spaced-repetition Scripture memory, and breaking spiritual dryness.',
          fileSize: '2.9 MB',
          format: 'PDF',
        },
        {
          titleVi: 'Lãnh Đạo Nhóm Nhỏ Với Trái Tim Người Đầy Tớ',
          titleEn: 'Small Group Leadership with a Servant Heart',
          author: 'Chấp sự Tabitha Nguyen & Zoya Hank',
          authorRoleVi: 'Cố vấn Trường Chúa Nhật & Chăm sóc',
          authorRoleEn: 'Sunday School & Pastoral Care',
          category: LibraryCategory.Leadership,
          pages: 180,
          coverUrl: '/covers/leadership-foundations.svg',
          descriptionVi:
            'Phẩm chất và kỹ năng cần có của người hướng dẫn nhóm tế bào, chấp sự và ban điều hành mục vụ Hội Thánh.',
          descriptionEn:
            'Essential character traits and practical skills for small group leaders, deacons, and ministry directors.',
          fileSize: '4.1 MB',
          format: 'PDF',
        },
      ];

      const videos: Partial<LibraryResource>[] = [
        {
          titleVi: 'Bí Quyết Giữ Lửa Tĩnh Nguyện & Tương Giao Với Chúa',
          titleEn: 'Keys to Maintaining a Persistent Devotional Fire',
          author: 'Chấp sự Tabitha Nguyen',
          authorRoleVi: 'Chủ tịch SAM',
          authorRoleEn: 'SAM President',
          category: LibraryCategory.Habits,
          duration: 42 * 60 + 15,
          coverUrl: '/covers/bible-habit.svg',
          descriptionVi:
            'Bài giảng bồi linh thực tế giúp tín hữu thiết lập thì giờ tĩnh nguyện buổi sáng và nuôi dưỡng đời sống cầu nguyện bền bỉ.',
          descriptionEn:
            'Practical sermon on breaking spiritual dryness and establishing an intimate daily communion with God.',
        },
        {
          titleVi: 'Giải Kinh Ma-thi-ơ: Bài Giảng Trên Núi & Tiêu Chuẩn Nước Trời',
          titleEn: 'Exposition of Matthew: Sermon on the Mount',
          author: 'Mục sư Jack Lee',
          authorRoleVi: 'Dallas Theological Fellowship',
          authorRoleEn: 'Dallas Theological Fellowship',
          category: LibraryCategory.Theology,
          duration: 58 * 60 + 30,
          coverUrl: '/covers/discipleship-101.svg',
          descriptionVi:
            'Khám phá các phước lành và tiêu chuẩn công chính của vương quốc Đấng Christ được áp dụng trong đời sống đương đại.',
          descriptionEn:
            'Exploring the Beatitudes and the kingdom righteousness of Christ lived out in our modern context.',
        },
        {
          titleVi: 'Kỹ Năng Thăm Viếng & Nâng Đỡ Tín Hữu Ngã Lòng',
          titleEn: 'Pastoral Visitation & Restoring Weary Souls',
          author: 'Ban Giảng Huấn SAM',
          authorRoleVi: 'Đội ngũ Chăm sóc Mục vụ',
          authorRoleEn: 'Pastoral Care Team',
          category: LibraryCategory.Leadership,
          duration: 45 * 60,
          coverUrl: '/covers/leadership-foundations.svg',
          descriptionVi:
            'Nguyên tắc lắng nghe mục vụ, giải quyết xung đột trong yêu thương và khích lệ các gia đình tín hữu vắng mặt dài ngày.',
          descriptionEn:
            'Principles for pastoral listening, conflict resolution in love, and comforting absentee families.',
        },
      ];

      await this.resourceRepo.save([
        ...books.map((b, i) =>
          this.resourceRepo.create({ ...b, type: LibraryResourceType.Book, orderIndex: i + 1, isPublished: true }),
        ),
        ...videos.map((v, i) =>
          this.resourceRepo.create({ ...v, type: LibraryResourceType.Video, orderIndex: i + 1, isPublished: true }),
        ),
      ]);

      this.logger.log(`Đã tạo ${books.length} sách và ${videos.length} video mẫu cho Thư Viện.`);
    } catch (error) {
      this.logger.error(`Lỗi khởi tạo dữ liệu mẫu Thư Viện: ${(error as Error).message}`);
    }
  }
}
