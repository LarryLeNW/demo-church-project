import { Body, Controller, Get, HttpCode, HttpStatus, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Public } from '../common/decorators/public.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { Role } from '../common/enums/role.enum.js';
import { RecordPageViewDto, TrafficQueryDto } from './dto/traffic.dto.js';
import { TrafficService } from './traffic.service.js';

@ApiTags('Website Traffic')
@Controller('analytics/traffic')
export class TrafficController {
  constructor(private readonly traffic: TrafficService) {}

  @Public()
  @Post('page-view')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Ghi lượt xem trang công khai' })
  recordPageView(@Body() view: RecordPageViewDto) {
    return this.traffic.recordPageView(view);
  }

  @Post('activity')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Ghi nhận hoạt động của tài khoản hiện tại' })
  recordActivity(@CurrentUser('id') userId: string) {
    return this.traffic.recordActivity(userId);
  }

  @Get()
  @Roles(Role.Admin)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Báo cáo lượt truy cập và thời gian hoạt động' })
  report(@Query() query: TrafficQueryDto) {
    return this.traffic.report(query);
  }
}
