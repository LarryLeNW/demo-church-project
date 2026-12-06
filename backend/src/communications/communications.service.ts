import { BadRequestException, Injectable, Logger, NotFoundException, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { OptionalPaginationQueryDto } from '../common/dto/pagination-query.dto.js';
import { Role } from '../common/enums/role.enum.js';
import { ExcelService } from '../common/excel/excel.service.js';
import {
  buildPaginatedResult,
  hasPaginationParams,
  normalizePagination,
  paginateQueryBuilder,
} from '../common/utils/pagination.util.js';
import { User } from '../users/entities/user.entity.js';
import { CreateBulletinDto } from './dto/create-bulletin.dto.js';
import { SendBroadcastDto } from './dto/send-broadcast.dto.js';
import { ChurchBulletin } from './entities/church-bulletin.entity.js';
import { ChurchCommunication } from './entities/church-communication.entity.js';
import {
  CommunicationChannel,
  MessageStatus,
  TargetAudience,
} from './enums/communication.enums.js';

@Injectable()
export class CommunicationsService {
  private readonly logger = new Logger(CommunicationsService.name);

  constructor(
    @InjectRepository(ChurchCommunication)
    private readonly commRepo: Repository<ChurchCommunication>,
    @InjectRepository(ChurchBulletin)
    private readonly bulletinRepo: Repository<ChurchBulletin>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @Optional()
    private readonly excelService?: ExcelService,
  ) {}

  async sendBroadcast(senderId: string, dto: SendBroadcastDto) {
    const qb = this.userRepo.createQueryBuilder('user').where('user.isActive = true');

    if (dto.targetAudience === TargetAudience.LeadersOnly) {
      qb.andWhere('user.role IN (:...roles)', {
        roles: [Role.SeniorPastor, Role.Admin, Role.MinistryLeader],
      });
    } else if (dto.targetAudience === TargetAudience.ParentsOnly) {
      qb.andWhere('user.role = :role', { role: Role.Parent });
    }

    if (dto.channel === CommunicationChannel.SMS) {
      qb.andWhere('user.phone IS NOT NULL AND user.phone != ""');
    }

    const matchedUsers = await qb.getMany();
    const recipientsCount = Math.max(matchedUsers.length, 1);

    const providerMetadata: Record<string, unknown> = {
      simulated: true,
      timestamp: new Date().toISOString(),
      matchedUsersSample: matchedUsers.slice(0, 5).map((u) => ({
        id: u.id,
        name: u.fullName,
        phone: u.phone,
        email: u.email,
      })),
    };

    if (dto.channel === CommunicationChannel.SMS) {
      providerMetadata.smsSegmentCount = Math.ceil(dto.content.length / 160);
      providerMetadata.twilioMockBatchId = `TW-BATCH-${Date.now()}`;
      this.logger.log(
        `[Twilio SMS Broadcast] Gửi tin nhắn tới ${recipientsCount} người nhận (${dto.type}): "${dto.title}" - ${dto.content.slice(0, 60)}...`,
      );
    } else {
      providerMetadata.resendMockBatchId = `RESEND-BATCH-${Date.now()}`;
      this.logger.log(
        `[Email Broadcast] Gửi email mục vụ tới ${recipientsCount} hộp thư (${dto.type}): "${dto.title}"`,
      );
    }

    const communication = this.commRepo.create({
      senderId,
      channel: dto.channel,
      type: dto.type,
      targetAudience: dto.targetAudience,
      targetGroupId: dto.targetGroupId || null,
      title: dto.title.trim(),
      content: dto.content.trim(),
      recipientCount: recipientsCount,
      status: MessageStatus.Sent,
      sentAt: new Date(),
      metadata: providerMetadata,
    });

    const saved = await this.commRepo.save(communication);

    return {
      success: true,
      communication: saved,
      recipientsCount,
      message:
        dto.channel === CommunicationChannel.SMS
          ? `Đã phát tin nhắn SMS Twilio thành công tới ${recipientsCount} tín hữu.`
          : `Đã gửi email mục vụ thành công tới ${recipientsCount} địa chỉ.`,
    };
  }

  async getBroadcastHistory(rawPage = 1, rawLimit = 20) {
    const { page, limit, skip } = normalizePagination({ page: rawPage, limit: rawLimit }, 20);
    const [items, total] = await this.commRepo.findAndCount({
      relations: { sender: true },
      order: { sentAt: 'DESC' },
      skip,
      take: limit,
    });

    return buildPaginatedResult(items, total, page, limit);
  }

  async exportBroadcastsExcel(): Promise<Buffer> {
    if (!this.excelService) {
      throw new BadRequestException('Excel service chưa được khởi tạo.');
    }

    const items = await this.commRepo.find({
      relations: { sender: true },
      order: { sentAt: 'DESC' },
      take: 5000,
    });

    return this.excelService.buildWorkbookBuffer({
      sheetName: 'Lich Su Truyen Thong',
      title: 'LỊCH SỬ PHÁT SÓNG SMS & EMAIL MỤC VỤ (SAM)',
      subtitle: `Tổng số bản tin: ${items.length}`,
      columns: [
        { header: 'Thời Gian Gửi', key: 'sentAt', width: 20, alignment: 'center' },
        { header: 'Kênh', key: 'channel', width: 12, alignment: 'center' },
        { header: 'Loại Tin', key: 'type', width: 16, alignment: 'center' },
        { header: 'Đối Tượng Nhận', key: 'targetAudience', width: 18, alignment: 'center' },
        { header: 'Số Người Nhận', key: 'recipientCount', width: 14, alignment: 'right', numFmt: '#,##0' },
        { header: 'Người Gửi', key: 'senderName', width: 22 },
        { header: 'Tiêu Đề', key: 'title', width: 32 },
        { header: 'Nội Dung', key: 'content', width: 46 },
      ],
      rows: items.map((c) => ({
        sentAt: c.sentAt ? c.sentAt.toISOString().slice(0, 16).replace('T', ' ') : '',
        channel: c.channel,
        type: c.type,
        targetAudience: c.targetAudience,
        recipientCount: c.recipientCount,
        senderName: c.sender?.fullName ?? '',
        title: c.title,
        content: c.content,
      })),
    });
  }

  async getLatestBulletin() {
    const bulletin = await this.bulletinRepo.findOne({
      where: { isPublished: true },
      order: { bulletinDate: 'DESC', createdAt: 'DESC' },
    });

    if (!bulletin) {
      throw new NotFoundException('Chưa có bản tin Hội Thánh nào được phát hành.');
    }

    return bulletin;
  }

  async getAllBulletins(pagination?: OptionalPaginationQueryDto) {
    if (hasPaginationParams(pagination)) {
      const qb = this.bulletinRepo
        .createQueryBuilder('b')
        .orderBy('b.bulletinDate', 'DESC');
      return paginateQueryBuilder(qb, pagination, 20);
    }

    return this.bulletinRepo.find({
      order: { bulletinDate: 'DESC' },
    });
  }

  async createOrUpdateBulletin(dto: CreateBulletinDto) {
    const bulletin = this.bulletinRepo.create({
      title: dto.title.trim(),
      bulletinDate: dto.bulletinDate,
      themeScripture: dto.themeScripture.trim(),
      sermonTitle: dto.sermonTitle.trim(),
      preacherName: dto.preacherName.trim(),
      orderOfService: dto.orderOfService || [],
      announcements: dto.announcements || [],
      prayerFocus: dto.prayerFocus.trim(),
      financialUpdate: dto.financialUpdate?.trim() || null,
      isPublished: dto.isPublished ?? true,
    });

    return this.bulletinRepo.save(bulletin);
  }
}
