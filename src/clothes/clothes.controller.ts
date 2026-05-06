import {
  BadRequestException,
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
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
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
import { ClothesService } from './clothes.service';
import { CreateClothDto } from './dto/create-cloth.dto';
import { UpdateClothDto } from './dto/update-cloth.dto';
import { CreateClothVariantDto, UpdateClothVariantDto } from './dto/create-cloth-variant.dto';

@ApiTags('Clothes')
@Controller('clothes')
export class ClothesController {
  constructor(
    private readonly clothesService: ClothesService,
    private readonly uploadService: UploadService,
  ) {}

  // ═══════════════════════════ Vitrine ═══════════════════════════════

  @Get()
  @ApiOperation({ summary: 'Lister les vêtements disponibles (vitrine)' })
  findAvailable() {
    return this.clothesService.findAvailable();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Détails d\'un vêtement avec toutes ses variantes' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.clothesService.findOne(id);
  }

  // ═══════════════════════ Back-office Clothes ═══════════════════════

  @Get('all')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: '[Back-office] Lister tous les vêtements' })
  findAll() {
    return this.clothesService.findAll();
  }

  @Post()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: '[Back-office] Créer un vêtement (JSON)' })
  create(@Body() dto: CreateClothDto) {
    return this.clothesService.create(dto);
  }

  /**
   * Créer un vêtement avec sa photo de couverture en une seule requête.
   * Les variantes (couleurs) peuvent être ajoutées ensuite via POST /:id/variants.
   */
  @Post('with-image')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: '[Back-office] Créer un vêtement avec photo de couverture' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['name', 'category', 'priceRetail', 'priceWholesale'],
      properties: {
        file: { type: 'string', format: 'binary', description: 'Photo de couverture' },
        name: { type: 'string' },
        category: { type: 'string' },
        priceRetail: { type: 'number' },
        priceWholesale: { type: 'number' },
        wholesaleMinQty: { type: 'number' },
        description: { type: 'string' },
      },
    },
  })
  @UseInterceptors(FileInterceptor('file', imageInterceptorOptions))
  async createWithImage(
    @Body() dto: CreateClothDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    if (file) {
      dto.imageUrl = this.uploadService.getFileUrl('images', file.filename);
    }
    return this.clothesService.create(dto);
  }

  @Patch(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: '[Back-office] Modifier les infos d\'un vêtement' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateClothDto,
  ) {
    return this.clothesService.update(id, dto);
  }

  @Delete(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: '[Back-office] Supprimer un vêtement' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.clothesService.remove(id);
  }

  // ═══════════════════════ Back-office Variants ══════════════════════

  @Get(':id/variants')
  @ApiOperation({ summary: 'Lister les variantes (couleurs/tailles) d\'un vêtement' })
  findVariants(@Param('id', ParseIntPipe) id: number) {
    return this.clothesService.findVariants(id);
  }

  /**
   * Ajouter une variante (couleur + taille + stock) avec sa photo.
   * Ex: Konaté publie une chemise bleue taille 42.
   */
  @Post(':id/variants')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: '[Back-office] Ajouter une variante avec sa photo' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        image: { type: 'string', format: 'binary', description: 'Photo de cette variante' },
        color: { type: 'string', example: 'Bleu indigo' },
        size: { type: 'string', example: '42' },
        stock: { type: 'number', example: 10 },
      },
    },
  })
  @UseInterceptors(FileInterceptor('image', imageInterceptorOptions))
  async createVariant(
    @Param('id', ParseIntPipe) clothId: number,
    @Body() dto: CreateClothVariantDto,
    @UploadedFile() image?: Express.Multer.File,
  ) {
    if (image) {
      dto.imageUrl = this.uploadService.getFileUrl('images', image.filename);
    }
    if (dto.stock !== undefined) {
      dto.stock = Number(dto.stock);
    }
    return this.clothesService.createVariant(clothId, dto);
  }

  /**
   * Ajouter plusieurs variantes d'un coup avec toutes leurs photos.
   *
   * Envoyer en multipart/form-data :
   *   - `images[]`  : les fichiers images (une par variante)
   *   - `variants`  : JSON array ex: [{"color":"Bleu","size":"42","stock":10}, ...]
   *
   * L'image[i] est associée à variants[i].
   * Si `variants` est absent, chaque image crée une variante vide (à compléter ensuite).
   */
  @Post(':id/variants/bulk')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: '[Back-office] Publier toutes les variantes d\'un vêtement en une fois',
    description:
      'Upload multiple photos d\'un même vêtement (ex: chemise bleue, rouge, verte). ' +
      'Chaque image correspond à une variante via son index dans le tableau.',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        images: {
          type: 'array',
          items: { type: 'string', format: 'binary' },
          description: 'Photos des variantes (une par couleur/taille)',
        },
        variants: {
          type: 'string',
          description:
            'JSON array des métadonnées : [{"color":"Bleu","size":"42","stock":10}, ...]',
          example: '[{"color":"Bleu indigo","size":"42","stock":10},{"color":"Rouge tomate","size":"42","stock":8}]',
        },
      },
    },
  })
  @UseInterceptors(FilesInterceptor('images', 20, imageInterceptorOptions))
  async createVariantsBulk(
    @Param('id', ParseIntPipe) clothId: number,
    @Body('variants') variantsJson: string,
    @UploadedFiles() images: Express.Multer.File[],
  ) {
    if (!images?.length) {
      throw new BadRequestException('Aucune image fournie');
    }

    let metas: CreateClothVariantDto[] = [];
    if (variantsJson) {
      try {
        metas = JSON.parse(variantsJson) as CreateClothVariantDto[];
      } catch {
        throw new BadRequestException('Le champ "variants" doit être un JSON valide');
      }
    }

    const created = await Promise.all(
      images.map((img, i) => {
        const meta: CreateClothVariantDto = metas[i] ?? {};
        meta.imageUrl = this.uploadService.getFileUrl('images', img.filename);
        if (meta.stock !== undefined) meta.stock = Number(meta.stock);
        return this.clothesService.createVariant(clothId, meta);
      }),
    );

    return created;
  }

  @Patch(':id/variants/:variantId')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: '[Back-office] Modifier une variante' })
  updateVariant(
    @Param('id', ParseIntPipe) clothId: number,
    @Param('variantId', ParseIntPipe) variantId: number,
    @Body() dto: UpdateClothVariantDto,
  ) {
    return this.clothesService.updateVariant(clothId, variantId, dto);
  }

  /**
   * Remplacer la photo d'une variante existante.
   */
  @Patch(':id/variants/:variantId/image')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: '[Back-office] Changer la photo d\'une variante' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { image: { type: 'string', format: 'binary' } },
    },
  })
  @UseInterceptors(FileInterceptor('image', imageInterceptorOptions))
  async updateVariantImage(
    @Param('id', ParseIntPipe) clothId: number,
    @Param('variantId', ParseIntPipe) variantId: number,
    @UploadedFile() image: Express.Multer.File,
  ) {
    const imageUrl = this.uploadService.getFileUrl('images', image.filename);
    return this.clothesService.updateVariant(clothId, variantId, { imageUrl });
  }

  @Delete(':id/variants/:variantId')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: '[Back-office] Supprimer une variante' })
  removeVariant(
    @Param('id', ParseIntPipe) clothId: number,
    @Param('variantId', ParseIntPipe) variantId: number,
  ) {
    return this.clothesService.removeVariant(clothId, variantId);
  }
}

