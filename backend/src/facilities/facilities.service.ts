import {
  BadRequestException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, type SelectQueryBuilder } from 'typeorm';
import type { OptionalPaginationQueryDto } from '../common/dto/pagination-query.dto.js';
import { ExcelService } from '../common/excel/excel.service.js';
import {
  hasPaginationParams,
  paginateQueryBuilder,
} from '../common/utils/pagination.util.js';
import { CampusListQueryDto } from './dto/campus-list-query.dto.js';
import { CreateReservationDto } from './dto/create-reservation.dto.js';
import { CreateRoomDto } from './dto/create-room.dto.js';
import { ReservationQueryDto } from './dto/reservation-query.dto.js';
import { ReviewReservationDto } from './dto/review-reservation.dto.js';
import { EquipmentItem } from './entities/equipment-item.entity.js';
import { FacilityReservation } from './entities/facility-reservation.entity.js';
import { FacilityRoom } from './entities/facility-room.entity.js';
import { ReservationStatus } from './enums/facility.enums.js';

const MAX_FACILITY_EXPORT_ROWS = 5000;

@Injectable()
export class FacilitiesService {
  constructor(
    @InjectRepository(FacilityRoom)
    private readonly roomRepo: Repository<FacilityRoom>,
    @InjectRepository(FacilityReservation)
    private readonly reservationRepo: Repository<FacilityReservation>,
    @InjectRepository(EquipmentItem)
    private readonly equipmentRepo: Repository<EquipmentItem>,
    @Optional()
    private readonly excelService?: ExcelService,
  ) {}

  async getRooms(queryOrCampus?: CampusListQueryDto | string) {
    const query: CampusListQueryDto =
      typeof queryOrCampus === 'string'
        ? { campusId: queryOrCampus }
        : queryOrCampus ?? {};

    const qb = this.roomRepo.createQueryBuilder('r');
    if (query.campusId && query.campusId !== 'all') {
      qb.andWhere('r.campus_id = :campusId', { campusId: query.campusId });
    }
    qb.orderBy('r.capacity', 'DESC');

    if (hasPaginationParams(query)) {
      return paginateQueryBuilder(qb, query, 20);
    }
    return qb.getMany();
  }

  async getRoomById(id: string): Promise<FacilityRoom> {
    const room = await this.roomRepo.findOne({ where: { id } });
    if (!room) {
      throw new NotFoundException('Không tìm thấy thông tin phòng nhóm này.');
    }
    return room;
  }

  async createRoom(dto: CreateRoomDto): Promise<FacilityRoom> {
    const room = this.roomRepo.create({
      name: dto.name,
      type: dto.type,
      campusId: dto.campusId || 'Dallas Main Campus',
      capacity: dto.capacity,
      amenities: dto.amenities || [],
      requiresApproval: dto.requiresApproval ?? true,
      notes: dto.notes || null,
      isAvailable: true,
    });
    return this.roomRepo.save(room);
  }

  async createReservation(
    userId: string,
    userName: string,
    dto: CreateReservationDto,
  ): Promise<FacilityReservation> {
    const room = await this.getRoomById(dto.roomId);
    if (!room.isAvailable) {
      throw new BadRequestException('Phòng nhóm này hiện đang tạm ngưng sử dụng.');
    }

    const start = new Date(dto.startTime);
    const end = new Date(dto.endTime);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      throw new BadRequestException('Thời gian bắt đầu hoặc kết thúc không hợp lệ.');
    }
    if (end <= start) {
      throw new BadRequestException('Thời gian kết thúc phải diễn ra sau thời gian bắt đầu.');
    }

    const conflicts = await this.reservationRepo
      .createQueryBuilder('res')
      .where('res.room_id = :roomId', { roomId: dto.roomId })
      .andWhere('res.status = :status', { status: ReservationStatus.APPROVED })
      .andWhere('res.start_time < :end AND res.end_time > :start', {
        start: dto.startTime,
        end: dto.endTime,
      })
      .getMany();

    if (conflicts.length > 0) {
      const c = conflicts[0];
      throw new BadRequestException(
        `Xung đột lịch đặt: Phòng ${room.name} đã được duyệt cho sự kiện "${c.eventName}" (${c.ministryName}) từ ${new Date(
          c.startTime,
        ).toLocaleTimeString('vi-VN')} đến ${new Date(c.endTime).toLocaleTimeString('vi-VN')}.`,
      );
    }

    const initialStatus = room.requiresApproval
      ? ReservationStatus.PENDING
      : ReservationStatus.APPROVED;

    const reservation = this.reservationRepo.create({
      roomId: dto.roomId,
      requestedByUserId: userId,
      requestedByUserName: userName,
      eventName: dto.eventName,
      ministryName: dto.ministryName,
      campusId: dto.campusId || room.campusId,
      startTime: dto.startTime,
      endTime: dto.endTime,
      setupNotes: dto.setupNotes || null,
      status: initialStatus,
    });

    return this.reservationRepo.save(reservation);
  }

  async getMyReservations(userId: string, pagination?: OptionalPaginationQueryDto) {
    if (hasPaginationParams(pagination)) {
      const qb = this.reservationRepo
        .createQueryBuilder('res')
        .leftJoinAndSelect('res.room', 'room')
        .where('res.requestedByUserId = :userId', { userId })
        .orderBy('res.startTime', 'DESC');
      return paginateQueryBuilder(qb, pagination, 20);
    }

    return this.reservationRepo.find({
      where: { requestedByUserId: userId },
      relations: { room: true },
      order: { startTime: 'DESC' },
    });
  }

  private buildReservationsQuery(query: ReservationQueryDto): SelectQueryBuilder<FacilityReservation> {
    const qb = this.reservationRepo
      .createQueryBuilder('res')
      .leftJoinAndSelect('res.room', 'room');

    if (query.campusId && query.campusId !== 'all') {
      qb.andWhere('res.campus_id = :campusId', { campusId: query.campusId });
    }
    if (query.roomId) {
      qb.andWhere('res.room_id = :roomId', { roomId: query.roomId });
    }
    if (query.status) {
      qb.andWhere('res.status = :status', { status: query.status });
    }
    if (query.date) {
      qb.andWhere('res.start_time LIKE :date', { date: `${query.date}%` });
    }

    return qb.orderBy('res.start_time', 'ASC');
  }

  async getAllReservations(query: ReservationQueryDto) {
    const qb = this.buildReservationsQuery(query);
    if (hasPaginationParams(query)) {
      return paginateQueryBuilder(qb, query, 20);
    }
    return qb.getMany();
  }

  async exportReservationsExcel(query: ReservationQueryDto): Promise<Buffer> {
    if (!this.excelService) {
      throw new BadRequestException('Excel service chưa được khởi tạo.');
    }

    const reservations = await this.buildReservationsQuery(query)
      .take(MAX_FACILITY_EXPORT_ROWS)
      .getMany();

    return this.excelService.buildWorkbookBuffer({
      sheetName: 'Lich Dat Phong',
      title: 'DANH SÁCH ĐẶT PHÒNG & CƠ SỞ VẬT CHẤT HỘI THÁNH (SAM)',
      subtitle: `Tổng số đơn đặt phòng: ${reservations.length}`,
      columns: [
        { header: 'Phòng / Hội Trường', key: 'roomName', width: 26 },
        { header: 'Cơ Sở', key: 'campusId', width: 20 },
        { header: 'Sự Kiện', key: 'eventName', width: 28 },
        { header: 'Ban Ngành', key: 'ministryName', width: 22 },
        { header: 'Người Đặt', key: 'requestedBy', width: 22 },
        { header: 'Bắt Đầu', key: 'startTime', width: 20, alignment: 'center' },
        { header: 'Kết Thúc', key: 'endTime', width: 20, alignment: 'center' },
        { header: 'Trạng Thái', key: 'status', width: 14, alignment: 'center' },
        { header: 'Ghi Chú Setup', key: 'setupNotes', width: 30 },
      ],
      rows: reservations.map((r) => ({
        roomName: r.room?.name ?? r.roomId,
        campusId: r.campusId,
        eventName: r.eventName,
        ministryName: r.ministryName,
        requestedBy: r.requestedByUserName,
        startTime: r.startTime,
        endTime: r.endTime,
        status: r.status,
        setupNotes: r.setupNotes ?? '',
      })),
    });
  }

  async reviewReservation(
    id: string,
    reviewerId: string,
    reviewerName: string,
    dto: ReviewReservationDto,
  ): Promise<FacilityReservation> {
    const res = await this.reservationRepo.findOne({
      where: { id },
      relations: { room: true },
    });
    if (!res) {
      throw new NotFoundException('Không tìm thấy đơn đặt phòng nhóm.');
    }

    if (dto.status === ReservationStatus.APPROVED) {
      const conflicts = await this.reservationRepo
        .createQueryBuilder('r')
        .where('r.room_id = :roomId', { roomId: res.roomId })
        .andWhere('r.id != :id', { id: res.id })
        .andWhere('r.status = :status', { status: ReservationStatus.APPROVED })
        .andWhere('r.start_time < :end AND r.end_time > :start', {
          start: res.startTime,
          end: res.endTime,
        })
        .getMany();

      if (conflicts.length > 0) {
        throw new BadRequestException('Đã có đơn đặt phòng khác được duyệt trong khoảng thời gian này.');
      }
    }

    res.status = dto.status;
    res.approvedByUserId = reviewerId;
    res.approvedByUserName = reviewerName;
    res.rejectionReason = dto.rejectionReason || null;

    return this.reservationRepo.save(res);
  }

  async getEquipment(queryOrCampus?: CampusListQueryDto | string) {
    const query: CampusListQueryDto =
      typeof queryOrCampus === 'string'
        ? { campusId: queryOrCampus }
        : queryOrCampus ?? {};

    const qb = this.equipmentRepo.createQueryBuilder('eq');
    if (query.campusId && query.campusId !== 'all') {
      qb.andWhere('eq.campus_id = :campusId', { campusId: query.campusId });
    }
    qb.orderBy('eq.name', 'ASC');

    if (hasPaginationParams(query)) {
      return paginateQueryBuilder(qb, query, 20);
    }
    return qb.getMany();
  }

  /**
   * Tổng quan cơ sở vật chất dùng SQL COUNT/SUM thay vì tải toàn bảng vào RAM.
   */
  async getFacilitiesOverview(campusId?: string) {
    const roomQb = this.roomRepo
      .createQueryBuilder('r')
      .select('COUNT(r.id)', 'totalRooms')
      .addSelect('SUM(CASE WHEN r.is_available = true THEN 1 ELSE 0 END)', 'availableRooms');

    const resQb = this.reservationRepo
      .createQueryBuilder('res')
      .select('SUM(CASE WHEN res.status = :pending THEN 1 ELSE 0 END)', 'pendingReservations')
      .addSelect('SUM(CASE WHEN res.status = :approved THEN 1 ELSE 0 END)', 'approvedReservations')
      .setParameters({
        pending: ReservationStatus.PENDING,
        approved: ReservationStatus.APPROVED,
      });

    const eqQb = this.equipmentRepo
      .createQueryBuilder('eq')
      .select('COALESCE(SUM(eq.quantity), 0)', 'totalEquipmentCount');

    if (campusId && campusId !== 'all') {
      roomQb.andWhere('r.campus_id = :campusId', { campusId });
      resQb.andWhere('res.campus_id = :campusId', { campusId });
      eqQb.andWhere('eq.campus_id = :campusId', { campusId });
    }

    const [roomStats, resStats, eqStats] = await Promise.all([
      roomQb.getRawOne<{ totalRooms: string; availableRooms: string }>(),
      resQb.getRawOne<{ pendingReservations: string; approvedReservations: string }>(),
      eqQb.getRawOne<{ totalEquipmentCount: string }>(),
    ]);

    return {
      totalRooms: Number(roomStats?.totalRooms) || 0,
      availableRooms: Number(roomStats?.availableRooms) || 0,
      pendingReservations: Number(resStats?.pendingReservations) || 0,
      approvedReservations: Number(resStats?.approvedReservations) || 0,
      totalEquipmentCount: Number(eqStats?.totalEquipmentCount) || 0,
    };
  }
}
