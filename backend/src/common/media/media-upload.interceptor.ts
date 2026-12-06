import {
  BadRequestException,
  type CallHandler,
  type ExecutionContext,
  Logger,
  type NestInterceptor,
  PayloadTooLargeException,
  UseInterceptors,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { randomUUID } from 'node:crypto';
import { mkdir, open, rename, rm } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import type { Request } from 'express';
import { catchError } from 'rxjs';

const uploadsDirectory = resolve('uploads');
export const MEDIA_DIRECTORY = join(uploadsDirectory, 'media');
export const MEDIA_URL = '/uploads/media';
const stagingDirectory = join(uploadsDirectory, 'staging');
const logger = new Logger('MediaUpload');
const megabyte = 1024 * 1024;

type MediaType = 'image' | 'book' | 'pdf' | 'video';
type MediaFields = Readonly<Record<string, MediaType>>;
type UploadedFile = { fieldname: string; path: string; size: number };
type MediaRequest = Request & { files?: Record<string, UploadedFile[]> };

const maxSizeMb: Record<MediaType, number> = {
  image: 8,
  book: 30,
  pdf: 30,
  video: 120,
};

function mediaExtension(header: Buffer, type: MediaType): string | undefined {
  if (type === 'image') {
    if (header.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'jpg';
    if (header.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) return 'png';
    if (header.toString('latin1', 0, 4) === 'RIFF' && header.toString('latin1', 8, 12) === 'WEBP') {
      return 'webp';
    }
  }
  if (type === 'book' || type === 'pdf') {
    if (header.toString('latin1', 0, 5) === '%PDF-') return 'pdf';
    // EPUB starts with a ZIP local header and a stored mimetype entry.
    if (
      type === 'book' &&
      header.subarray(0, 4).equals(Buffer.from('504b0304', 'hex')) &&
      header.toString('latin1', 30, 58) === 'mimetypeapplication/epub+zip'
    ) {
      return 'epub';
    }
  }
  if (type === 'video') {
    if (header.toString('latin1', 4, 8) === 'ftyp') return 'mp4';
    if (
      header.subarray(0, 4).equals(Buffer.from('1a45dfa3', 'hex')) &&
      header.includes('webm')
    ) {
      return 'webm';
    }
  }
}

async function readMediaExtension(file: UploadedFile, type: MediaType): Promise<string> {
  const limit = maxSizeMb[type];
  if (file.size > limit * megabyte) {
    throw new PayloadTooLargeException(`File phải nhỏ hơn hoặc bằng ${limit} MB.`);
  }

  const handle = await open(file.path, 'r');
  try {
    const header = Buffer.alloc(64);
    const { bytesRead } = await handle.read(header, 0, header.length, 0);
    const extension = mediaExtension(header.subarray(0, bytesRead), type);
    if (!extension) {
      const formats = { image: 'JPEG, PNG, WebP', book: 'PDF, EPUB', pdf: 'PDF', video: 'MP4, WebM' };
      throw new BadRequestException(`Định dạng file không hợp lệ. Chấp nhận: ${formats[type]}.`);
    }
    return extension;
  } finally {
    await handle.close();
  }
}

function readPayload(value: unknown): Record<string, unknown> {
  if (typeof value === 'string') {
    try {
      const parsed: unknown = JSON.parse(value);
      if (parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      // Report malformed JSON with the other invalid payloads.
    }
  }
  throw new BadRequestException('Thông tin biểu mẫu không hợp lệ.');
}

async function removeFiles(paths: string[]) {
  const results = await Promise.allSettled(paths.map((path) => rm(path, { force: true })));
  for (const result of results) {
    if (result.status === 'rejected') logger.error('Không thể dọn file tải lên sau khi lưu thất bại.');
  }
}

class StoreMediaInterceptor implements NestInterceptor {
  constructor(private readonly fields: MediaFields) {}

  async intercept(context: ExecutionContext, next: CallHandler) {
    const request = context.switchToHttp().getRequest<MediaRequest>();
    if (!request.is('multipart/form-data')) return next.handle();

    const files = Object.values(request.files ?? {}).flat();
    const filesToRemove = files.map(({ path }) => path);
    try {
      const payload = readPayload((request.body as { payload?: unknown } | undefined)?.payload);
      if (files.length) await mkdir(MEDIA_DIRECTORY, { recursive: true });
      for (const file of files) {
        const extension = await readMediaExtension(file, this.fields[file.fieldname]);
        const name = `${randomUUID()}.${extension}`;
        const storedPath = join(MEDIA_DIRECTORY, name);
        await rename(file.path, storedPath);
        filesToRemove.push(storedPath);
        payload[file.fieldname] = `${MEDIA_URL}/${name}`;
      }
      request.body = payload;
      return next.handle().pipe(
        catchError(async (error: unknown) => {
          await removeFiles(filesToRemove);
          throw error;
        }),
      );
    } catch (error) {
      await removeFiles(filesToRemove);
      throw error;
    }
  }
}

export function UploadMedia(fields: MediaFields) {
  const fileFields = Object.keys(fields).map((name) => ({ name, maxCount: 1 }));
  const fileSize = Math.max(...Object.values(fields).map((type) => maxSizeMb[type])) * megabyte;
  return UseInterceptors(
    FileFieldsInterceptor(fileFields, {
      dest: stagingDirectory,
      limits: { fileSize, files: fileFields.length, fields: 1, fieldSize: 64 * 1024 },
    }),
    new StoreMediaInterceptor(fields),
  );
}
