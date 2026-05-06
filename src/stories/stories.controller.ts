import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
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
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UploadService } from '../upload/upload.service';
import { imageInterceptorOptions } from '../upload/multer.config';
import { StoriesService } from './stories.service';
import { CreateStoryDto } from './dto/create-story.dto';
import { UpdateStoryDto } from './dto/update-story.dto';

@ApiTags('Stories')
@Controller('stories')
export class StoriesController {
  constructor(
    private readonly storiesService: StoriesService,
    private readonly uploadService: UploadService,
  ) {}

  /** Stories actives visibles sur la page d'accueil (public) */
  @Get()
  @ApiOperation({ summary: 'Lister les stories actives (vitrine)' })
  findActive() {
    return this.storiesService.findActive();
  }

  /** [Back-office] Toutes les stories */
  @Get('all')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: '[Back-office] Lister toutes les stories' })
  findAll() {
    return this.storiesService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Détails d\'une story' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.storiesService.findOne(id);
  }

  /** [Back-office] Publier une story via JSON (mediaUrl fournie) */
  @Post()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: '[Back-office] Publier une story (JSON)' })
  publish(@Body() dto: CreateStoryDto) {
    return this.storiesService.publish(dto);
  }

  /**
   * [Back-office] Publier une story avec upload direct de la photo/vidéo.
   * Envoie le média en multipart/form-data + les métadonnées en champs texte.
   */
  @Post('with-media')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: '[Back-office] Publier une story avec upload média' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['type'],
      properties: {
        media: { type: 'string', format: 'binary', description: 'Photo ou vidéo (JPEG/PNG/WebP)' },
        title: { type: 'string' },
        description: { type: 'string' },
        type: { type: 'string', enum: ['image', 'video'] },
        expiresAt: { type: 'string', format: 'date-time' },
        clothIds: { type: 'string', description: 'JSON array d\'IDs ex: [1,2,3]' },
      },
    },
  })
  @UseInterceptors(FileInterceptor('media', imageInterceptorOptions))
  async publishWithMedia(
    @Body() body: Record<string, string>,
    @UploadedFile() media: Express.Multer.File,
  ) {
    const dto: CreateStoryDto = {
      title: body.title,
      description: body.description,
      type: body.type as CreateStoryDto['type'],
      mediaUrl: this.uploadService.getFileUrl('images', media.filename),
      expiresAt: body.expiresAt,
      clothIds: body.clothIds ? (JSON.parse(body.clothIds) as number[]) : undefined,
    };
    return this.storiesService.publish(dto);
  }

  @Patch(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: '[Back-office] Modifier une story' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateStoryDto,
  ) {
    return this.storiesService.update(id, dto);
  }

  @Delete(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: '[Back-office] Désactiver une story' })
  deactivate(@Param('id', ParseIntPipe) id: number) {
    return this.storiesService.deactivate(id);
  }

  /** [Back-office] Forcer l'expiration des stories périmées */
  @Post('expire')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: '[Back-office] Expirer les stories périmées' })
  expire() {
    return this.storiesService.expireOldStories();
  }
}
