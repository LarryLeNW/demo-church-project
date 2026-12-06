import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import Stripe from 'stripe';
import { Between, DataSource, Repository, type SelectQueryBuilder } from 'typeorm';
import { ExcelService } from '../common/excel/excel.service.js';
import type { ExcelImportError, ExcelImportSummary } from '../common/excel/excel.types.js';
import { paginateQueryBuilder } from '../common/utils/pagination.util.js';
import { EnvironmentVariables } from '../config/env.validation.js';
import { CreatePaymentIntentDto } from './dto/create-intent.dto.js';
import { CreateSubscriptionDto } from './dto/create-subscription.dto.js';
import { DonationQueryDto } from './dto/donation-query.dto.js';
import { RecordManualDonationDto } from './dto/record-manual-donation.dto.js';
import { Donation } from './entities/donation.entity.js';
import {
  DonationFrequency,
  DonationStatus,
  FundType,
  PaymentMethodType,
} from './enums/donation.enums.js';
import {
  renderAnnualTaxStatementHtml,
  type AnnualTaxStatementView,
} from './templates/annual-tax-statement.template.js';

const MAX_DONATION_EXPORT_ROWS = 20000;

@Injectable()
export class DonationsService {
  private readonly logger = new Logger(DonationsService.name);
  private stripe: Stripe | null = null;
  private readonly webhookSecret: string | null = null;

  constructor(
    @InjectRepository(Donation)
    private readonly donationRepo: Repository<Donation>,
    private readonly config: ConfigService<EnvironmentVariables, true>,
    @Optional()
    private readonly dataSource?: DataSource,
    @Optional()
    private readonly excelService?: ExcelService,
  ) {
    const stripeKey = this.config.get<string>('STRIPE_SECRET_KEY');
    this.webhookSecret = this.config.get<string>('STRIPE_WEBHOOK_SECRET') || null;

    if (stripeKey && !stripeKey.startsWith('mock_')) {
      this.stripe = new Stripe(stripeKey);
      this.logger.log('Đã kích hoạt Stripe Payment Gateway trực tiếp.');
    } else {
      this.logger.log('Stripe đang hoạt động ở chế độ mô phỏng kiểm thử (Simulation Mode).');
    }
  }

  private generateReceiptNumber(year = new Date().getFullYear()): string {
    const randomSuffix = Math.floor(100000 + Math.random() * 900000);
    return `TAX-${year}-${randomSuffix}`;
  }

  private getYearBounds(year: number): { startDate: Date; endDate: Date } {
    return {
      startDate: new Date(year, 0, 1, 0, 0, 0),
      endDate: new Date(year, 11, 31, 23, 59, 59),
    };
  }

  private applyDonationFilters(qb: SelectQueryBuilder<Donation>, query: DonationQueryDto): void {
    if (query.fundType) {
      qb.andWhere('donation.fundType = :fundType', { fundType: query.fundType });
    }

    if (query.status) {
      qb.andWhere('donation.status = :status', { status: query.status });
    }

    if (query.year) {
      const { startDate, endDate } = this.getYearBounds(query.year);
      qb.andWhere('donation.createdAt BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      });
    }

    if (query.search?.trim()) {
      const term = `%${query.search.trim()}%`;
      qb.andWhere(
        '(donation.donorName LIKE :search OR donation.donorEmail LIKE :search OR donation.receiptNumber LIKE :search)',
        { search: term },
      );
    }
  }

  async createPaymentIntent(userId: string | null, dto: CreatePaymentIntentDto) {
    const receiptNumber = this.generateReceiptNumber();

    const donation = this.donationRepo.create({
      userId: userId || null,
      amount: dto.amount,
      currency: 'USD',
      fundType: dto.fundType,
      frequency: DonationFrequency.OneTime,
      status: DonationStatus.Pending,
      paymentMethodType: dto.paymentMethodType || PaymentMethodType.Card,
      donorName: dto.donorName.trim(),
      donorEmail: dto.donorEmail.trim().toLowerCase(),
      donorAddress: dto.donorAddress?.trim() || null,
      notes: dto.notes?.trim() || null,
      receiptNumber,
      taxDeductible: true,
    });

    const savedDonation = await this.donationRepo.save(donation);

    if (this.stripe) {
      try {
        const paymentIntent = await this.stripe.paymentIntents.create({
          amount: Math.round(dto.amount * 100),
          currency: 'usd',
          receipt_email: dto.donorEmail,
          metadata: {
            donationId: savedDonation.id,
            fundType: dto.fundType,
            userId: userId || 'anonymous',
            receiptNumber,
          },
        });

        savedDonation.stripePaymentIntentId = paymentIntent.id;
        await this.donationRepo.save(savedDonation);

        return {
          clientSecret: paymentIntent.client_secret,
          paymentIntentId: paymentIntent.id,
          donationId: savedDonation.id,
          receiptNumber,
          donation: savedDonation,
        };
      } catch (error) {
        this.logger.error(`Lỗi tạo Stripe Payment Intent: ${(error as Error).message}`);
        throw new BadRequestException('Không thể kết nối cổng thanh toán Stripe.');
      }
    }

    const mockIntentId = `pi_sim_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    savedDonation.stripePaymentIntentId = mockIntentId;
    savedDonation.status = DonationStatus.Succeeded;
    await this.donationRepo.save(savedDonation);

    return {
      clientSecret: `${mockIntentId}_secret_test`,
      paymentIntentId: mockIntentId,
      donationId: savedDonation.id,
      receiptNumber,
      donation: savedDonation,
    };
  }

  async createSubscription(userId: string | null, dto: CreateSubscriptionDto) {
    const receiptNumber = this.generateReceiptNumber();

    const donation = this.donationRepo.create({
      userId: userId || null,
      amount: dto.amount,
      currency: 'USD',
      fundType: dto.fundType,
      frequency: dto.frequency,
      status: DonationStatus.Pending,
      paymentMethodType: PaymentMethodType.Card,
      donorName: dto.donorName.trim(),
      donorEmail: dto.donorEmail.trim().toLowerCase(),
      donorAddress: dto.donorAddress?.trim() || null,
      receiptNumber,
      taxDeductible: true,
    });

    const savedDonation = await this.donationRepo.save(donation);

    if (this.stripe) {
      try {
        const customer = await this.stripe.customers.create({
          email: dto.donorEmail,
          name: dto.donorName,
          payment_method: dto.paymentMethodId,
          invoice_settings: { default_payment_method: dto.paymentMethodId },
        });

        const price = await this.stripe.prices.create({
          unit_amount: Math.round(dto.amount * 100),
          currency: 'usd',
          recurring: {
            interval: dto.frequency === DonationFrequency.Weekly ? 'week' : 'month',
          },
          product_data: {
            name: `Dâng hiến định kỳ - ${dto.fundType.toUpperCase()}`,
          },
        });

        const subscription = await this.stripe.subscriptions.create({
          customer: customer.id,
          items: [{ price: price.id }],
          metadata: {
            donationId: savedDonation.id,
            fundType: dto.fundType,
            userId: userId || 'anonymous',
          },
        });

        savedDonation.stripeCustomerId = customer.id;
        savedDonation.stripeSubscriptionId = subscription.id;
        savedDonation.status = DonationStatus.Succeeded;
        await this.donationRepo.save(savedDonation);

        return {
          subscriptionId: subscription.id,
          donationId: savedDonation.id,
          receiptNumber,
          donation: savedDonation,
        };
      } catch (error) {
        this.logger.error(`Lỗi tạo Stripe Subscription: ${(error as Error).message}`);
        throw new BadRequestException('Không thể thiết lập dâng hiến định kỳ qua Stripe.');
      }
    }

    const mockSubId = `sub_sim_${Date.now()}`;
    savedDonation.stripeSubscriptionId = mockSubId;
    savedDonation.status = DonationStatus.Succeeded;
    await this.donationRepo.save(savedDonation);

    return {
      subscriptionId: mockSubId,
      donationId: savedDonation.id,
      receiptNumber,
      donation: savedDonation,
    };
  }

  async handleStripeWebhook(
    eventPayload: { type?: string; data?: { object?: { id?: string } } } | string | Buffer,
    signature?: string,
  ) {
    let event = typeof eventPayload === 'object' && !Buffer.isBuffer(eventPayload)
      ? eventPayload
      : ({} as { type?: string; data?: { object?: { id?: string } } });

    if (this.stripe && this.webhookSecret && signature) {
      try {
        event = this.stripe.webhooks.constructEvent(
          eventPayload as string | Buffer,
          signature,
          this.webhookSecret,
        ) as unknown as { type?: string; data?: { object?: { id?: string } } };
      } catch (err) {
        this.logger.warn(`Stripe webhook signature validation failed: ${(err as Error).message}`);
        throw new BadRequestException('Chữ ký Webhook không hợp lệ.');
      }
    }

    const eventType = event.type;
    const intentId = event.data?.object?.id;

    if (!intentId) {
      return { received: true };
    }

    if (eventType === 'payment_intent.succeeded') {
      const donation = await this.donationRepo.findOne({
        where: { stripePaymentIntentId: intentId },
      });
      if (donation) {
        donation.status = DonationStatus.Succeeded;
        await this.donationRepo.save(donation);
        this.logger.log(`Khoản dâng hiến ${donation.receiptNumber} ($${donation.amount}) đã thành công.`);
      }
    } else if (eventType === 'payment_intent.payment_failed') {
      const donation = await this.donationRepo.findOne({
        where: { stripePaymentIntentId: intentId },
      });
      if (donation) {
        donation.status = DonationStatus.Failed;
        await this.donationRepo.save(donation);
        this.logger.warn(`Khoản dâng hiến ${donation.receiptNumber} đã thất bại.`);
      }
    }

    return { received: true };
  }

  async getMyHistory(userId: string, userEmail: string, query: DonationQueryDto) {
    const normalizedEmail = userEmail.toLowerCase();
    const qb = this.donationRepo
      .createQueryBuilder('donation')
      .where('(donation.userId = :userId OR donation.donorEmail = :userEmail)', {
        userId,
        userEmail: normalizedEmail,
      })
      .orderBy('donation.createdAt', 'DESC');

    this.applyDonationFilters(qb, query);

    const [paginated, totalSucceededSum] = await Promise.all([
      paginateQueryBuilder(qb, query, 20),
      this.donationRepo
        .createQueryBuilder('donation')
        .select('SUM(donation.amount)', 'sum')
        .where('(donation.userId = :userId OR donation.donorEmail = :userEmail)', {
          userId,
          userEmail: normalizedEmail,
        })
        .andWhere('donation.status = :succeeded', {
          succeeded: DonationStatus.Succeeded,
        })
        .getRawOne<{ sum: string | null }>(),
    ]);

    return {
      ...paginated,
      totalGiven: parseFloat(totalSucceededSum?.sum || '0'),
    };
  }

  /**
   * Danh sách toàn bộ giao dịch dâng hiến có phân trang & bộ lọc cho Ban Quản Trị.
   */
  async getAdminDonations(query: DonationQueryDto) {
    const qb = this.donationRepo
      .createQueryBuilder('donation')
      .orderBy('donation.createdAt', 'DESC');

    this.applyDonationFilters(qb, query);
    return paginateQueryBuilder(qb, query, 20);
  }

  /**
   * Tổng hợp tài chính dâng hiến theo năm bằng SQL aggregation (tránh tải toàn bảng vào RAM).
   */
  async getAdminSummary(year = new Date().getFullYear()) {
    const { startDate, endDate } = this.getYearBounds(year);

    const [totalsRow, fundRows, recentDonations] = await Promise.all([
      this.donationRepo
        .createQueryBuilder('donation')
        .select('COALESCE(SUM(donation.amount), 0)', 'totalAmount')
        .addSelect('COUNT(donation.id)', 'totalCount')
        .addSelect('COUNT(DISTINCT donation.donorEmail)', 'uniqueDonors')
        .where('donation.status = :status', { status: DonationStatus.Succeeded })
        .andWhere('donation.createdAt BETWEEN :startDate AND :endDate', { startDate, endDate })
        .getRawOne<{ totalAmount: string; totalCount: string; uniqueDonors: string }>(),
      this.donationRepo
        .createQueryBuilder('donation')
        .select('donation.fundType', 'fundType')
        .addSelect('COALESCE(SUM(donation.amount), 0)', 'total')
        .where('donation.status = :status', { status: DonationStatus.Succeeded })
        .andWhere('donation.createdAt BETWEEN :startDate AND :endDate', { startDate, endDate })
        .groupBy('donation.fundType')
        .getRawMany<{ fundType: FundType; total: string }>(),
      this.donationRepo.find({
        where: {
          createdAt: Between(startDate, endDate),
          status: DonationStatus.Succeeded,
        },
        order: { createdAt: 'DESC' },
        take: 15,
      }),
    ]);

    const fundBreakdown: Record<string, number> = {
      [FundType.Tithes]: 0,
      [FundType.Missions]: 0,
      [FundType.Building]: 0,
      [FundType.Benevolence]: 0,
      [FundType.General]: 0,
    };

    for (const row of fundRows) {
      fundBreakdown[row.fundType] = Number(row.total) || 0;
    }

    return {
      year,
      totalAmount: Number(totalsRow?.totalAmount) || 0,
      uniqueDonorsCount: Number(totalsRow?.uniqueDonors) || 0,
      totalDonationsCount: Number(totalsRow?.totalCount) || 0,
      fundBreakdown,
      recentDonations,
    };
  }

  async recordManualDonation(recordedByUserId: string, dto: RecordManualDonationDto) {
    const receiptNumber = this.generateReceiptNumber();

    const donation = this.donationRepo.create({
      userId: null,
      amount: dto.amount,
      currency: 'USD',
      fundType: dto.fundType,
      frequency: DonationFrequency.OneTime,
      status: DonationStatus.Succeeded,
      paymentMethodType: dto.paymentMethodType,
      donorName: dto.donorName.trim(),
      donorEmail: dto.donorEmail ? dto.donorEmail.trim().toLowerCase() : 'cash-giver@church.local',
      notes: dto.notes ? `${dto.notes} (Được ghi nhận bởi nhân sự ${recordedByUserId})` : null,
      receiptNumber,
      taxDeductible: true,
    });

    return this.donationRepo.save(donation);
  }

  async getTaxReceipt(donationId: string, requestingUserId: string, isAdmin: boolean) {
    const donation = await this.donationRepo.findOne({
      where: { id: donationId },
      relations: { user: true },
    });

    if (!donation) {
      throw new NotFoundException('Không tìm thấy biên nhận dâng hiến.');
    }

    if (!isAdmin && donation.userId !== requestingUserId) {
      throw new ForbiddenException('Bạn không có quyền xem chứng từ thuế này.');
    }

    return {
      churchName: 'Grace Church US (Hội Thánh Ân Điển Hoa Kỳ)',
      churchEin: '75-3928174',
      churchAddress: '1200 E Spring Creek Pkwy, Plano, TX 75074',
      taxExemptStatus: 'IRS 501(c)(3) Recognized Religious Organization',
      statementClause:
        'No goods or services were provided in exchange for this contribution, other than intangible religious benefits. All contributions are tax-deductible to the extent permitted by law.',
      receipt: donation,
    };
  }

  async getAnnualTaxStatement(
    userId: string | null,
    userEmail: string,
    year = new Date().getFullYear(),
  ): Promise<AnnualTaxStatementView> {
    const { startDate, endDate } = this.getYearBounds(year);

    const qb = this.donationRepo
      .createQueryBuilder('donation')
      .where('donation.status = :succeeded', { succeeded: DonationStatus.Succeeded })
      .andWhere('donation.createdAt BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      })
      .orderBy('donation.createdAt', 'ASC');

    if (userId) {
      qb.andWhere('(donation.userId = :userId OR donation.donorEmail = :userEmail)', {
        userId,
        userEmail: userEmail.toLowerCase(),
      });
    } else {
      qb.andWhere('donation.donorEmail = :userEmail', {
        userEmail: userEmail.toLowerCase(),
      });
    }

    const donations = await qb.getMany();

    let totalContributions = 0;
    const fundBreakdown: Record<string, number> = {
      [FundType.Tithes]: 0,
      [FundType.Missions]: 0,
      [FundType.Building]: 0,
      [FundType.Benevolence]: 0,
      [FundType.General]: 0,
    };

    let donorName = userEmail;
    let donorAddress: string | null = null;

    for (const d of donations) {
      const amt = Number(d.amount) || 0;
      totalContributions += amt;
      fundBreakdown[d.fundType] = (fundBreakdown[d.fundType] || 0) + amt;
      if (d.donorName) donorName = d.donorName;
      if (d.donorAddress) donorAddress = d.donorAddress;
    }

    const statementNumber = `STMT-${year}-${userEmail.slice(0, 4).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;

    return {
      taxYear: year,
      generatedDate: new Date().toISOString(),
      statementNumber,
      church: {
        name: 'Grace Church US',
        vietnameseName: 'Hội Thánh Tin Lành Ân Điển Hoa Kỳ',
        ein: '75-3928174',
        status: 'IRS 501(c)(3) Tax-Exempt Religious Organization',
        address: '1200 E Spring Creek Pkwy, Plano, TX 75074',
        phone: '(972) 555-0199',
        email: 'giving@gracechurch.us',
        website: 'https://gracechurch.us',
      },
      donor: {
        fullName: donorName,
        email: userEmail,
        address: donorAddress || 'Address on file with Church Administration',
      },
      summary: {
        totalContributions,
        currency: 'USD',
        fundBreakdown,
        contributionsCount: donations.length,
      },
      contributions: donations.map((d) => ({
        date: d.createdAt.toISOString().slice(0, 10),
        receiptNumber: d.receiptNumber,
        fundType: d.fundType,
        paymentMethodType: d.paymentMethodType,
        amount: Number(d.amount),
        notes: d.notes,
      })),
      legalDisclaimer:
        'In accordance with Internal Revenue Code Section 170(f)(8), no goods or services were provided in whole or partial exchange for these contributions, other than intangible religious benefits. All contributions listed on this statement are tax-deductible to the fullest extent permitted by law for federal and state income tax purposes (IRS Form 1040, Schedule A).',
      signatories: {
        seniorPastor: {
          name: 'Rev. Barnabas Nguyen',
          title: 'Senior Pastor / Mục Sư Quản Nhiệm',
        },
        treasurer: {
          name: 'Sarah Tran, CPA',
          title: 'Church Treasurer / Trưởng Ban Tài Chánh',
        },
      },
    };
  }

  renderAnnualTaxStatementHtml(statement: AnnualTaxStatementView): string {
    return renderAnnualTaxStatementHtml(statement);
  }

  async exportAdminDonationsExcel(query: DonationQueryDto): Promise<Buffer> {
    if (!this.excelService) {
      throw new BadRequestException('Excel service chưa được khởi tạo.');
    }

    const qb = this.donationRepo
      .createQueryBuilder('donation')
      .orderBy('donation.createdAt', 'DESC');
    this.applyDonationFilters(qb, query);

    const donations = await qb.take(MAX_DONATION_EXPORT_ROWS).getMany();
    const summaryByFund = new Map<string, { count: number; total: number }>();

    for (const d of donations) {
      if (d.status !== DonationStatus.Succeeded) continue;
      const entry = summaryByFund.get(d.fundType) ?? { count: 0, total: 0 };
      entry.count += 1;
      entry.total += Number(d.amount) || 0;
      summaryByFund.set(d.fundType, entry);
    }

    return this.excelService.buildMultiSheetWorkbookBuffer([
      {
        sheetName: 'So Quy Dang Hien',
        title: 'SỔ QUỸ DÂNG HIẾN & CHỨNG TỪ THUẾ IRS 501(c)(3)',
        subtitle: `Xuất ngày ${new Date().toLocaleDateString('vi-VN')} • Tổng số bản ghi: ${donations.length}`,
        columns: [
          { header: 'Ngày Giao Dịch', key: 'createdAt', width: 16, alignment: 'center' },
          { header: 'Mã Biên Nhận', key: 'receiptNumber', width: 20 },
          { header: 'Người Dâng', key: 'donorName', width: 26 },
          { header: 'Email', key: 'donorEmail', width: 28 },
          { header: 'Quỹ Mục Vụ', key: 'fundType', width: 16, alignment: 'center' },
          { header: 'Số Tiền (USD)', key: 'amount', width: 16, alignment: 'right', numFmt: '$#,##0.00' },
          { header: 'Hình Thức', key: 'paymentMethodType', width: 18, alignment: 'center' },
          { header: 'Tần Suất', key: 'frequency', width: 14, alignment: 'center' },
          { header: 'Trạng Thái', key: 'status', width: 14, alignment: 'center' },
          { header: 'Ghi Chú', key: 'notes', width: 32 },
        ],
        rows: donations.map((d) => ({
          createdAt: d.createdAt ? d.createdAt.toISOString().slice(0, 10) : '',
          receiptNumber: d.receiptNumber ?? '',
          donorName: d.donorName ?? '',
          donorEmail: d.donorEmail ?? '',
          fundType: d.fundType,
          amount: Number(d.amount) || 0,
          paymentMethodType: d.paymentMethodType,
          frequency: d.frequency,
          status: d.status,
          notes: d.notes ?? '',
        })),
      },
      {
        sheetName: 'Tong Hop Theo Quy',
        title: 'TỔNG HỢP DÂNG HIẾN THÀNH CÔNG THEO QUỸ',
        columns: [
          { header: 'Quỹ Mục Vụ', key: 'fundType', width: 24 },
          { header: 'Số Giao Dịch', key: 'count', width: 16, alignment: 'right', numFmt: '#,##0' },
          { header: 'Tổng Số Tiền (USD)', key: 'total', width: 22, alignment: 'right', numFmt: '$#,##0.00' },
        ],
        rows: Array.from(summaryByFund.entries()).map(([fundType, info]) => ({
          fundType,
          count: info.count,
          total: info.total,
        })),
      },
    ]);
  }

  async getImportTemplate(): Promise<Buffer> {
    if (!this.excelService) {
      throw new BadRequestException('Excel service chưa được khởi tạo.');
    }

    return this.excelService.buildMultiSheetWorkbookBuffer([
      {
        sheetName: 'Manual_Donations',
        title: 'MẪU IMPORT SỔ QUỸ DÂNG HIẾN TIỀN MẶT / SÉC (OFFERING)',
        subtitle: 'Dùng cho Thủ quỹ nhập hàng loạt phong bì dâng hiến Chúa Nhật.',
        columns: [
          { header: 'Người Dâng (*)', key: 'donorName', width: 26 },
          { header: 'Email', key: 'donorEmail', width: 28 },
          { header: 'Số Tiền USD (*)', key: 'amount', width: 16, alignment: 'right', numFmt: '#,##0.00' },
          { header: 'Quỹ Mục Vụ (*)', key: 'fundType', width: 18, alignment: 'center' },
          { header: 'Hình Thức (*)', key: 'paymentMethodType', width: 18, alignment: 'center' },
          { header: 'Địa Chỉ', key: 'donorAddress', width: 30 },
          { header: 'Ghi Chú', key: 'notes', width: 32 },
        ],
        rows: [
          {
            donorName: 'Gia đình Chấp sự Lê Minh',
            donorEmail: 'minh.le@example.com',
            amount: 350,
            fundType: FundType.Tithes,
            paymentMethodType: PaymentMethodType.Check,
            donorAddress: '1200 Plano Pkwy, Plano, TX',
            notes: 'Check #1042 - Chúa Nhật tuần 1',
          },
          {
            donorName: 'Tín hữu ẩn danh (Hòm dâng)',
            donorEmail: '',
            amount: 120,
            fundType: FundType.Missions,
            paymentMethodType: PaymentMethodType.Cash,
            donorAddress: '',
            notes: 'Dâng truyền giáo buổi thờ phượng sáng',
          },
        ],
      },
      {
        sheetName: 'Gia_Tri_Hop_Le',
        title: 'DANH SÁCH MÃ HỢP LỆ',
        columns: [
          { header: 'Cột', key: 'column', width: 22 },
          { header: 'Giá Trị Cho Phép', key: 'values', width: 55 },
        ],
        rows: [
          { column: 'Quỹ Mục Vụ (*)', values: Object.values(FundType).join(', ') },
          { column: 'Hình Thức (*)', values: Object.values(PaymentMethodType).join(', ') },
        ],
      },
    ]);
  }

  async importManualDonationsExcel(
    recordedByUserId: string,
    fileBuffer: Buffer,
  ): Promise<ExcelImportSummary> {
    if (!this.excelService) {
      throw new BadRequestException('Excel service chưa được khởi tạo.');
    }

    const parsedRows = await this.excelService.parseExcelBuffer(fileBuffer, {
      headerMap: {
        'Nguoi Dang': 'donorName',
        'Donor Name': 'donorName',
        'Email': 'donorEmail',
        'So Tien USD': 'amount',
        'So Tien': 'amount',
        'Amount': 'amount',
        'Quy Muc Vu': 'fundType',
        'Fund Type': 'fundType',
        'Hinh Thuc': 'paymentMethodType',
        'Payment Method': 'paymentMethodType',
        'Dia Chi': 'donorAddress',
        'Address': 'donorAddress',
        'Ghi Chu': 'notes',
        'Notes': 'notes',
      },
      requiredKeys: ['donorName', 'amount'],
    });

    const validFunds = new Set<string>(Object.values(FundType));
    const validMethods = new Set<string>(Object.values(PaymentMethodType));
    const errors: ExcelImportError[] = [];
    const entities: Donation[] = [];
    const currentYear = new Date().getFullYear();

    for (const row of parsedRows) {
      const donorName = row.values.donorName?.trim() ?? '';
      const rawAmount = (row.values.amount ?? '').replace(/[$,\s]/g, '');
      const amount = Number(rawAmount);
      const fundType = (row.values.fundType ?? FundType.Tithes).trim().toLowerCase();
      const paymentMethod = (row.values.paymentMethodType ?? PaymentMethodType.Cash).trim().toLowerCase();

      if (donorName.length < 2) {
        errors.push({ row: row.rowNumber, message: 'Tên người dâng không được để trống.' });
        continue;
      }
      if (!Number.isFinite(amount) || amount <= 0) {
        errors.push({ row: row.rowNumber, message: `Số tiền không hợp lệ: "${row.values.amount ?? ''}"` });
        continue;
      }
      if (!validFunds.has(fundType)) {
        errors.push({ row: row.rowNumber, message: `Quỹ mục vụ không hợp lệ: "${fundType}"` });
        continue;
      }
      if (!validMethods.has(paymentMethod)) {
        errors.push({ row: row.rowNumber, message: `Hình thức thanh toán không hợp lệ: "${paymentMethod}"` });
        continue;
      }

      const rawNotes = row.values.notes?.trim();
      entities.push(
        this.donationRepo.create({
          userId: null,
          amount,
          currency: 'USD',
          fundType: fundType as FundType,
          frequency: DonationFrequency.OneTime,
          status: DonationStatus.Succeeded,
          paymentMethodType: paymentMethod as PaymentMethodType,
          donorName,
          donorEmail: row.values.donorEmail?.trim().toLowerCase() || 'cash-giver@church.local',
          donorAddress: row.values.donorAddress?.trim() || null,
          notes: rawNotes
            ? `${rawNotes} (Import Excel bởi ${recordedByUserId})`
            : `Import Excel bởi ${recordedByUserId}`,
          receiptNumber: this.generateReceiptNumber(currentYear),
          taxDeductible: true,
        }),
      );
    }

    if (entities.length > 0) {
      if (this.dataSource) {
        await this.dataSource.transaction(async (manager) => {
          await manager.save(Donation, entities);
        });
      } else {
        await this.donationRepo.save(entities);
      }
    }

    return {
      totalRows: parsedRows.length,
      importedCount: entities.length,
      skippedCount: parsedRows.length - entities.length,
      errors,
    };
  }
}
