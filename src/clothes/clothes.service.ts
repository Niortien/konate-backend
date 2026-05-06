import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Cloth } from './clothes.entity';
import { ClothVariant } from './cloth-variant.entity';
import { CreateClothDto } from './dto/create-cloth.dto';
import { UpdateClothDto } from './dto/update-cloth.dto';
import { CreateClothVariantDto, UpdateClothVariantDto } from './dto/create-cloth-variant.dto';

@Injectable()
export class ClothesService {
  constructor(
    @InjectRepository(Cloth)
    private readonly clothRepository: Repository<Cloth>,
    @InjectRepository(ClothVariant)
    private readonly variantRepository: Repository<ClothVariant>,
  ) {}

  // ─────────────────────────── Cloth CRUD ────────────────────────────

  create(dto: CreateClothDto): Promise<Cloth> {
    const cloth = this.clothRepository.create(dto);
    return this.clothRepository.save(cloth);
  }

  findAll(): Promise<Cloth[]> {
    return this.clothRepository.find({ order: { createdAt: 'DESC' } });
  }

  findAvailable(): Promise<Cloth[]> {
    return this.clothRepository.find({
      where: { isAvailable: true },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: number): Promise<Cloth> {
    const cloth = await this.clothRepository.findOne({ where: { id } });
    if (!cloth) {
      throw new NotFoundException(`Vêtement #${id} introuvable`);
    }
    return cloth;
  }

  async update(id: number, dto: UpdateClothDto): Promise<Cloth> {
    const cloth = await this.findOne(id);
    const { variants, ...rest } = dto as any;
    Object.assign(cloth, rest);
    return this.clothRepository.save(cloth);
  }

  async remove(id: number): Promise<void> {
    const cloth = await this.findOne(id);
    await this.clothRepository.remove(cloth);
  }

  // ─────────────────────────── Variant CRUD ──────────────────────────

  async createVariant(clothId: number, dto: CreateClothVariantDto): Promise<ClothVariant> {
    await this.findOne(clothId); // vérifie que le vêtement existe
    const variant = this.variantRepository.create({ ...dto, clothId });
    variant.isAvailable = (dto.stock ?? 0) > 0;
    const saved = await this.variantRepository.save(variant);
    await this.recomputeAvailability(clothId);
    return saved;
  }

  async findVariants(clothId: number): Promise<ClothVariant[]> {
    await this.findOne(clothId);
    return this.variantRepository.find({
      where: { clothId },
      order: { createdAt: 'ASC' },
    });
  }

  async findVariant(clothId: number, variantId: number): Promise<ClothVariant> {
    const variant = await this.variantRepository.findOne({
      where: { id: variantId, clothId },
    });
    if (!variant) {
      throw new NotFoundException(
        `Variante #${variantId} introuvable pour le vêtement #${clothId}`,
      );
    }
    return variant;
  }

  async updateVariant(
    clothId: number,
    variantId: number,
    dto: UpdateClothVariantDto,
  ): Promise<ClothVariant> {
    const variant = await this.findVariant(clothId, variantId);
    Object.assign(variant, dto);
    if (dto.stock !== undefined) {
      variant.isAvailable = dto.stock > 0;
    }
    const saved = await this.variantRepository.save(variant);
    await this.recomputeAvailability(clothId);
    return saved;
  }

  async removeVariant(clothId: number, variantId: number): Promise<void> {
    const variant = await this.findVariant(clothId, variantId);
    await this.variantRepository.remove(variant);
    await this.recomputeAvailability(clothId);
  }

  // ─────────────────── Stock management ──────────────────────────────

  /**
   * Décrémente/incrémente le stock.
   * Si `variantId` est fourni, met à jour cette variante uniquement.
   * Sinon, déduit du stock en partant des variantes avec le plus de stock.
   */
  async updateStock(clothId: number, delta: number, variantId?: number): Promise<void> {
    if (variantId) {
      const variant = await this.findVariant(clothId, variantId);
      variant.stock = Math.max(0, variant.stock + delta);
      variant.isAvailable = variant.stock > 0;
      await this.variantRepository.save(variant);
    } else {
      const variants = await this.variantRepository.find({
        where: { clothId },
        order: { stock: 'DESC' },
      });
      let remaining = Math.abs(delta);
      for (const v of variants) {
        if (remaining <= 0) break;
        if (delta < 0) {
          const take = Math.min(v.stock, remaining);
          v.stock -= take;
          remaining -= take;
        } else {
          v.stock += remaining;
          remaining = 0;
        }
        v.isAvailable = v.stock > 0;
        await this.variantRepository.save(v);
      }
    }
    await this.recomputeAvailability(clothId);
  }

  // ─────────────────── Helpers ───────────────────────────────────────

  private async recomputeAvailability(clothId: number): Promise<void> {
    const variants = await this.variantRepository.find({ where: { clothId } });
    const isAvailable = variants.length === 0 || variants.some(v => v.stock > 0);
    await this.clothRepository.update(clothId, { isAvailable });
  }
}
