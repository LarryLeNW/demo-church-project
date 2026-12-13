import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { PublishWebsiteContentDto } from './publish-website-content.dto.js';
import { WebsitePage, WebsitePageKey } from './website-page.entity.js';

const fieldName = /^[a-z][a-zA-Z0-9]*(\.[a-zA-Z0-9]+)*$/;
const maxFieldLength = 4000;
const maxContentBytes = 80_000;
const sharedMediaFields = [
  ['heroVideoUrl', 'hero.video'],
  ['heroPosterUrl', 'hero.poster'],
] as const;

function isSafeMediaUrl(value: string) {
  if (value.startsWith('/')) return !value.startsWith('//') && !value.includes('\\') && !/\s/.test(value);
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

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
    const nextContent = { vi: { ...content.vi }, en: { ...content.en } };

    for (const [inputField, contentField] of sharedMediaFields) {
      const value = input[inputField];
      if (value === undefined) continue;
      if (page !== WebsitePageKey.Home) {
        throw new BadRequestException('Video trang chá»§ chá»‰ cÃ³ thá»ƒ cáº¥u hÃ¬nh trong ná»™i dung trang chá»§.');
      }

      if (value !== null && value !== undefined && !isSafeMediaUrl(value)) {
        throw new BadRequestException('LiÃªn káº¿t media pháº£i lÃ  Ä‘Æ°á»ng dáº«n ná»™i bá»™ hoáº·c HTTP/HTTPS há»£p lá»‡.');
      }

      for (const fields of [nextContent.vi, nextContent.en]) {
        if (value === null || value === undefined || value === '') delete fields[contentField];
        else fields[contentField] = value;
      }
    }

    for (const fields of [nextContent.vi, nextContent.en]) {
      const entries = Object.entries(fields);
      if (entries.length > 150 || entries.some(([key, value]) =>
        key.length > 100 || !fieldName.test(key) || typeof value !== 'string' || value.length > maxFieldLength
      )) {
        throw new BadRequestException('Nội dung trang không hợp lệ. Mỗi đoạn chữ có tối đa 4.000 ký tự.');
      }
    }

    if (Buffer.byteLength(JSON.stringify(nextContent), 'utf8') > maxContentBytes) {
      throw new BadRequestException('Tổng dung lượng nội dung trang quá lớn.');
    }

    const nextRevision = revision + 1;
    if (revision === 0) {
      // The unique page key prevents two first-time publishers from overwriting one another.
      await this.pages.insert({ page, revision: nextRevision, content: nextContent });
    } else {
      const result = await this.pages.update({ page, revision }, { revision: nextRevision, content: nextContent });
      if (result.affected !== 1) {
        throw new ConflictException('Trang đã có phiên bản mới. Vui lòng tải lại nội dung.');
      }
    }
    return { revision: nextRevision, content: nextContent };
  }
}
