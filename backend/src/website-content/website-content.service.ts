import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { PublishWebsiteContentDto } from './publish-website-content.dto.js';
import { WebsitePage, type WebsitePageKey } from './website-page.entity.js';

const fieldName = /^[a-z][a-zA-Z0-9]*(\.[a-zA-Z0-9]+)*$/;
const maxFieldLength = 4000;
const maxContentBytes = 80_000;

@Injectable()
export class WebsiteContentService {
  constructor(@InjectRepository(WebsitePage) private readonly pages: Repository<WebsitePage>) {}

  async getPublished(page: WebsitePageKey) {
    const saved = await this.pages.findOneBy({ page });
    return saved
      ? { revision: saved.revision, content: saved.content }
      : { revision: 0, content: { vi: {}, en: {} } };
  }

  async publish(page: WebsitePageKey, input: PublishWebsiteContentDto) {
    const { revision, content } = input;

    for (const fields of [content.vi, content.en]) {
      const entries = Object.entries(fields);
      if (entries.length > 150 || entries.some(([key, value]) =>
        key.length > 100 || !fieldName.test(key) || typeof value !== 'string' || value.length > maxFieldLength
      )) {
        throw new BadRequestException('Nội dung trang không hợp lệ. Mỗi đoạn chữ có tối đa 4.000 ký tự.');
      }
    }

    if (Buffer.byteLength(JSON.stringify(content), 'utf8') > maxContentBytes) {
      throw new BadRequestException('Tổng dung lượng nội dung trang quá lớn.');
    }

    const nextRevision = revision + 1;
    if (revision === 0) {
      // The unique page key prevents two first-time publishers from overwriting one another.
      await this.pages.insert({ page, revision: nextRevision, content });
    } else {
      const result = await this.pages.update({ page, revision }, { revision: nextRevision, content });
      if (result.affected !== 1) {
        throw new ConflictException('Trang đã có phiên bản mới. Vui lòng tải lại nội dung.');
      }
    }
    return { revision: nextRevision, content };
  }
}
