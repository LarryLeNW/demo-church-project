import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import type { OptionalPaginationQueryDto } from '../common/dto/pagination-query.dto.js';
import { ExcelService } from '../common/excel/excel.service.js';
import {
  hasPaginationParams,
  normalizePagination,
  paginateQueryBuilder,
} from '../common/utils/pagination.util.js';
import { User } from '../users/entities/user.entity.js';
import { ActiveRosterQueryDto } from './dto/active-roster-query.dto.js';
import { CheckinChildrenDto } from './dto/checkin-children.dto.js';
import { RegisterChildDto } from './dto/register-child.dto.js';
import { ChildCheckin } from './entities/child-checkin.entity.js';
import { ChildProfile } from './entities/child-profile.entity.js';
import { CheckinStatus, Classroom } from './enums/children.enums.js';

@Injectable()
export class ChildrenService {
  private readonly logger = new Logger(ChildrenService.name);

  constructor(
    @InjectRepository(ChildProfile)
    private readonly profileRepo: Repository<ChildProfile>,
    @InjectRepository(ChildCheckin)
    private readonly checkinRepo: Repository<ChildCheckin>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @Optional()
    private readonly excelService?: ExcelService,
  ) {}

  private generateSecurityCode(): string {
    const letters = ['G', 'A', 'K', 'M', 'P', 'R', 'S', 'T'];
    const randomLetter = letters[Math.floor(Math.random() * letters.length)];
    const randomDigits = Math.floor(1000 + Math.random() * 9000);
    return `${randomLetter}-${randomDigits}`;
  }

  async registerChild(parentId: string, dto: RegisterChildDto) {
    const child = this.profileRepo.create({
      parentId,
      fullName: dto.fullName.trim(),
      birthDate: dto.birthDate,
      classroom: dto.classroom,
      allergies: dto.allergies?.trim() || null,
      specialNotes: dto.specialNotes?.trim() || null,
      emergencyContactName: dto.emergencyContactName.trim(),
      emergencyContactPhone: dto.emergencyContactPhone.trim(),
    });

    return this.profileRepo.save(child);
  }

  async getMyChildren(parentId: string, pagination?: OptionalPaginationQueryDto) {
    if (hasPaginationParams(pagination)) {
      const qb = this.profileRepo
        .createQueryBuilder('child')
        .where('child.parentId = :parentId', { parentId })
        .orderBy('child.fullName', 'ASC');
      return paginateQueryBuilder(qb, pagination, 20);
    }

    return this.profileRepo.find({
      where: { parentId },
      order: { fullName: 'ASC' },
    });
  }

  /**
   * Check-in hàng loạt các bé của gia đình: tải trước các phiên đã check-in hôm nay bằng 1 query IN(...)
   * và lưu batch để tránh N+1 query.
   */
  async checkinChildren(parentId: string, checkedInByUserId: string, dto: CheckinChildrenDto) {
    const todayStr = new Date().toISOString().slice(0, 10);

    const children = await this.profileRepo.find({
      where: { id: In(dto.childIds) },
      relations: { parent: true },
    });

    if (children.length === 0) {
      throw new NotFoundException('Không tìm thấy thông tin của các bé được chọn.');
    }

    const securityCode = this.generateSecurityCode();
    const [parent, existingCheckins] = await Promise.all([
      children[0]?.parent
        ? Promise.resolve(children[0].parent)
        : this.userRepo.findOne({ where: { id: parentId } }),
      this.checkinRepo.find({
        where: {
          childId: In(children.map((c) => c.id)),
          sessionDate: todayStr,
          status: CheckinStatus.CheckedIn,
        },
      }),
    ]);

    const existingByChildId = new Map(existingCheckins.map((c) => [c.childId, c]));
    const now = new Date();

    const entitiesToSave = children.map((child) => {
      const existing = existingByChildId.get(child.id);
      if (existing) {
        existing.securityCode = securityCode;
        return existing;
      }
      return this.checkinRepo.create({
        childId: child.id,
        parentId,
        sessionDate: todayStr,
        securityCode,
        classroom: child.classroom,
        checkinTime: now,
        checkedInByUserId,
        status: CheckinStatus.CheckedIn,
      });
    });

    const savedCheckins = await this.checkinRepo.save(entitiesToSave);
    const savedByChildId = new Map(
      (Array.isArray(savedCheckins) ? savedCheckins : [savedCheckins]).map((ck, idx) => [
        ck.childId ?? children[idx]?.id,
        ck,
      ]),
    );

    const childBadges = children.map((child) => {
      const checkin = savedByChildId.get(child.id);
      return {
        checkinId: checkin?.id,
        childId: child.id,
        fullName: child.fullName,
        classroom: child.classroom,
        allergies: child.allergies,
        specialNotes: child.specialNotes,
        emergencyContactName: child.emergencyContactName,
        emergencyContactPhone: child.emergencyContactPhone,
        securityCode,
        sessionDate: todayStr,
        checkinTime: checkin?.checkinTime ?? now,
      };
    });

    this.logger.log(
      `[Child Safety Check-in] Đã check-in ${children.length} bé cho phụ huynh ${parent?.fullName || parentId} với Mã An Toàn ${securityCode}`,
    );

    return {
      success: true,
      securityCode,
      sessionDate: todayStr,
      guardianClaimTicket: {
        parentName: parent?.fullName || 'Quý Phụ Huynh',
        securityCode,
        sessionDate: todayStr,
        timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        children: children.map((c) => ({
          name: c.fullName,
          classroom: c.classroom,
        })),
        legalNotice:
          'Xin xuất trình vé này cho giáo viên khi đón bé. Vì an toàn tuyệt đối của trẻ, giáo viên chỉ bàn giao khi mã bảo mật trùng khớp 100%.',
      },
      childBadges,
    };
  }

  async getActiveRoster(queryOrClassroom?: ActiveRosterQueryDto | Classroom) {
    const query: ActiveRosterQueryDto =
      typeof queryOrClassroom === 'string'
        ? { classroom: queryOrClassroom }
        : queryOrClassroom ?? {};

    const todayStr = new Date().toISOString().slice(0, 10);
    const qb = this.checkinRepo
      .createQueryBuilder('checkin')
      .leftJoinAndSelect('checkin.child', 'child')
      .leftJoinAndSelect('checkin.parent', 'parent')
      .where('checkin.sessionDate = :todayStr', { todayStr })
      .andWhere('checkin.status = :checkedIn', { checkedIn: CheckinStatus.CheckedIn })
      .orderBy('checkin.checkinTime', 'ASC');

    if (query.classroom) {
      qb.andWhere('checkin.classroom = :classroom', { classroom: query.classroom });
    }

    const checkins = await qb.getMany();

    const summary = {
      totalActive: checkins.length,
      byClassroom: {
        [Classroom.Nursery]: 0,
        [Classroom.Preschool]: 0,
        [Classroom.Elementary]: 0,
        [Classroom.Youth]: 0,
      },
      allergiesCount: 0,
    };

    for (const c of checkins) {
      if (summary.byClassroom[c.classroom] !== undefined) {
        summary.byClassroom[c.classroom]++;
      }
      if (c.child?.allergies) {
        summary.allergiesCount++;
      }
    }

    const total = checkins.length;
    const isPaginated = hasPaginationParams(query);
    const { page, limit, skip } = normalizePagination(query, 20);
    const items = isPaginated ? checkins.slice(skip, skip + limit) : checkins;

    return {
      summary,
      items,
      total,
      page,
      limit: isPaginated ? limit : total,
      totalPages: isPaginated ? (total > 0 ? Math.ceil(total / limit) : 0) : total > 0 ? 1 : 0,
    };
  }

  async exportActiveRosterExcel(classroom?: Classroom): Promise<Buffer> {
    if (!this.excelService) {
      throw new BadRequestException('Excel service chưa được khởi tạo.');
    }

    const roster = await this.getActiveRoster(classroom);

    return this.excelService.buildWorkbookBuffer({
      sheetName: 'Diem Danh Thieu Nhi',
      title: 'DANH SÁCH ĐIỂM DANH LỚP THIẾU NHI HÔM NAY (CHILD SAFETY ROSTER)',
      subtitle: `Ngày ${new Date().toISOString().slice(0, 10)} • Tổng số bé đang trong lớp: ${roster.summary.totalActive} • Cảnh báo dị ứng: ${roster.summary.allergiesCount}`,
      columns: [
        { header: 'Mã An Toàn', key: 'securityCode', width: 14, alignment: 'center' },
        { header: 'Tên Bé', key: 'childName', width: 24 },
        { header: 'Lớp Học', key: 'classroom', width: 16, alignment: 'center' },
        { header: 'Dị Ứng / Lưu Ý Y Tế', key: 'allergies', width: 28 },
        { header: 'Phụ Huynh', key: 'parentName', width: 24 },
        { header: 'Liên Hệ Khẩn Cấp', key: 'emergencyContact', width: 28 },
        { header: 'Giờ Check-in', key: 'checkinTime', width: 16, alignment: 'center' },
      ],
      rows: roster.items.map((ck) => ({
        securityCode: ck.securityCode,
        childName: ck.child?.fullName ?? '',
        classroom: ck.classroom,
        allergies: ck.child?.allergies || 'Không',
        parentName: ck.parent?.fullName ?? ck.child?.emergencyContactName ?? '',
        emergencyContact: `${ck.child?.emergencyContactName ?? ''} - ${ck.child?.emergencyContactPhone ?? ''}`,
        checkinTime: ck.checkinTime ? new Date(ck.checkinTime).toLocaleTimeString('vi-VN') : '',
      })),
    });
  }

  async checkoutChild(checkinId: string, securityCode: string, teacherUserId: string) {
    const checkin = await this.checkinRepo.findOne({
      where: { id: checkinId },
      relations: { child: true, parent: true },
    });

    if (!checkin) {
      throw new NotFoundException('Không tìm thấy phiên điểm danh của bé.');
    }

    if (checkin.status === CheckinStatus.CheckedOut) {
      throw new BadRequestException('Bé này đã được phụ huynh đón về trước đó.');
    }

    const normalizedInput = securityCode.trim().toUpperCase();
    const normalizedExpected = checkin.securityCode.trim().toUpperCase();

    if (normalizedInput !== normalizedExpected) {
      this.logger.warn(
        `[Child Safety Alert] Cảnh báo nhập sai mã đón bé ${checkin.child?.fullName}: nhập "${normalizedInput}" nhưng mã đúng là "${normalizedExpected}"`,
      );
      throw new BadRequestException(
        'Mã bảo mật không trùng khớp! Vì an toàn của bé, giáo viên không được bàn giao nếu mã không khớp.',
      );
    }

    checkin.status = CheckinStatus.CheckedOut;
    checkin.checkoutTime = new Date();
    checkin.checkedOutByUserId = teacherUserId;

    await this.checkinRepo.save(checkin);

    this.logger.log(
      `[Child Safety Checkout] Đã bàn giao bé ${checkin.child?.fullName} an toàn cho phụ huynh (Mã ${securityCode})`,
    );

    return {
      success: true,
      message: `Đã xác nhận trả bé ${checkin.child?.fullName} an toàn cho phụ huynh.`,
      checkoutTime: checkin.checkoutTime,
    };
  }
}
