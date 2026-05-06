import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UploadService } from '../upload/upload.service';
import { audioInterceptorOptions } from '../upload/multer.config';
import { OrdersService } from './orders.service';
import { CreateOrderDto, UpdateOrderStatusDto } from './dto/create-order.dto';
import { OrderStatus } from './order.entity';

@ApiTags('Orders')
@Controller('orders')
export class OrdersController {
  constructor(
    private readonly ordersService: OrdersService,
    private readonly uploadService: UploadService,
  ) {}

  /** Passer une nouvelle commande (client) */
  @Post()
  @ApiOperation({ summary: 'Passer une commande' })
  create(@Body() dto: CreateOrderDto) {
    return this.ordersService.create(dto);
  }

  /**
   * Commande vocale : envoie l'audio en multipart puis crée la commande.
   * Le back-office recevra l'audio pour écouter la demande du client.
   */
  @Post('voice')
  @ApiOperation({ summary: 'Commande vocale (upload audio + données)' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['customerName', 'customerType'],
      properties: {
        audio: { type: 'string', format: 'binary', description: 'Fichier audio (mp3/wav/webm)' },
        customerName: { type: 'string' },
        customerType: { type: 'string', enum: ['detaillant', 'grossiste'] },
        customerPhone: { type: 'string' },
        notes: { type: 'string' },
      },
    },
  })
  @UseInterceptors(FileInterceptor('audio', audioInterceptorOptions))
  async createVoiceOrder(
    @Body() dto: CreateOrderDto,
    @UploadedFile() audio?: Express.Multer.File,
  ) {
    if (audio) {
      dto.audioUrl = this.uploadService.getFileUrl('voice', audio.filename);
    }
    // Items vides pour une commande vocale (à compléter par le back-office)
    if (!dto.items) {
      dto.items = [];
    }
    return this.ordersService.create(dto);
  }

  /** [Back-office] Lister toutes les commandes, filtrables par statut */
  @Get()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: '[Back-office] Lister les commandes' })
  @ApiQuery({ name: 'status', enum: OrderStatus, required: false })
  findAll(@Query('status') status?: OrderStatus) {
    if (status) {
      return this.ordersService.findByStatus(status);
    }
    return this.ordersService.findAll();
  }

  @Get(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: '[Back-office] Détails d\'une commande' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.ordersService.findOne(id);
  }

  /** [Back-office] Changer le statut (Rouge → Vert) */
  @Patch(':id/status')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: '[Back-office] Changer le statut d\'une commande' })
  updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateOrderStatusDto,
  ) {
    return this.ordersService.updateStatus(id, dto);
  }

  /** [Back-office] Attacher un fichier audio à une commande existante */
  @Patch(':id/audio')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: '[Back-office] Attacher un audio à une commande' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { audio: { type: 'string', format: 'binary' } },
    },
  })
  @UseInterceptors(FileInterceptor('audio', audioInterceptorOptions))
  async attachAudio(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() audio: Express.Multer.File,
  ) {
    const audioUrl = this.uploadService.getFileUrl('voice', audio.filename);
    return this.ordersService.attachAudio(id, audioUrl);
  }
}
