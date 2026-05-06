import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Order, OrderStatus } from './order.entity';
import { ClothesService } from '../clothes/clothes.service';
import { CreateOrderDto, UpdateOrderStatusDto } from './dto/create-order.dto';
import { CustomerType } from './order.entity';

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    private readonly clothesService: ClothesService,
  ) {}

  async create(dto: CreateOrderDto): Promise<Order> {
    let totalAmount = 0;

    for (const item of dto.items) {
      const cloth = await this.clothesService.findOne(item.clothId);

      if (item.variantId) {
        // Vérifie le stock de la variante spécifique
        const variant = cloth.variants?.find(v => v.id === item.variantId);
        if (!variant) {
          throw new BadRequestException(
            `Variante #${item.variantId} introuvable pour "${cloth.name}"`,
          );
        }
        if (variant.stock < item.quantity) {
          throw new BadRequestException(
            `Stock insuffisant pour "${cloth.name}" — ${variant.color ?? ''} ${variant.size ?? ''} (disponible : ${variant.stock})`,
          );
        }
        // Auto-remplir couleur/taille depuis la variante
        item.color = item.color ?? variant.color;
        item.size = item.size ?? variant.size;
      } else {
        // Pas de variante spécifiée : vérifie le stock total
        if (!cloth.isAvailable) {
          throw new BadRequestException(`"${cloth.name}" n'est plus disponible`);
        }
        const totalStock = (cloth.variants ?? []).reduce((s, v) => s + v.stock, 0);
        if (totalStock < item.quantity) {
          throw new BadRequestException(
            `Stock insuffisant pour "${cloth.name}" (disponible : ${totalStock})`,
          );
        }
      }

      const isWholesale =
        dto.customerType === CustomerType.GROSSISTE ||
        item.quantity >= cloth.wholesaleMinQty;

      item.unitPrice = isWholesale ? +cloth.priceWholesale : +cloth.priceRetail;
      totalAmount += item.unitPrice * item.quantity;
    }

    const order = this.orderRepository.create({ ...dto, totalAmount });
    const saved = await this.orderRepository.save(order);

    // Décrémenter les stocks après sauvegarde
    for (const item of dto.items) {
      await this.clothesService.updateStock(item.clothId, -item.quantity, item.variantId);
    }

    return saved;
  }

  findAll(): Promise<Order[]> {
    return this.orderRepository.find({ order: { createdAt: 'DESC' } });
  }

  findByStatus(status: OrderStatus): Promise<Order[]> {
    return this.orderRepository.find({
      where: { status },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: number): Promise<Order> {
    const order = await this.orderRepository.findOne({ where: { id } });
    if (!order) {
      throw new NotFoundException(`Commande #${id} introuvable`);
    }
    return order;
  }

  async updateStatus(id: number, dto: UpdateOrderStatusDto): Promise<Order> {
    const order = await this.findOne(id);
    order.status = dto.status;
    return this.orderRepository.save(order);
  }

  async attachAudio(id: number, audioUrl: string): Promise<Order> {
    const order = await this.findOne(id);
    order.audioUrl = audioUrl;
    return this.orderRepository.save(order);
  }
}
