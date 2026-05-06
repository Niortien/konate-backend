import { Type } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPhoneNumber,
  IsString,
  IsUrl,
  Min,
  ValidateNested,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CustomerType, OrderStatus } from '../order.entity';

export class OrderItemDto {
  @ApiProperty({ example: 1 })
  @IsNumber()
  clothId!: number;

  @ApiPropertyOptional({
    example: 2,
    description: 'ID de la variante (couleur/taille) — obligatoire si le vêtement a des variantes',
  })
  @IsOptional()
  @IsNumber()
  variantId?: number;

  @ApiProperty({ example: 'Jean Slim Bleu' })
  @IsString()
  @IsNotEmpty()
  clothName!: string;

  @ApiProperty({ example: 2 })
  @IsNumber()
  @Min(1)
  quantity!: number;

  @ApiProperty({ example: 3500, description: 'Prix unitaire appliqué en FCFA' })
  @IsNumber()
  @Min(0)
  unitPrice!: number;

  @ApiPropertyOptional({ example: '42' })
  @IsOptional()
  @IsString()
  size?: string;

  @ApiPropertyOptional({ example: 'Bleu indigo' })
  @IsOptional()
  @IsString()
  color?: string;
}

export class CreateOrderDto {
  @ApiProperty({ example: 'Moussa Koné' })
  @IsString()
  @IsNotEmpty()
  customerName!: string;

  @ApiPropertyOptional({ example: '+2250700000000' })
  @IsOptional()
  @IsString()
  customerPhone?: string;

  @ApiProperty({ enum: CustomerType, example: CustomerType.DETAILLANT })
  @IsEnum(CustomerType)
  customerType!: CustomerType;

  @ApiProperty({ type: [OrderItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items!: OrderItemDto[];

  @ApiPropertyOptional({ example: 'Je passe récupérer ce soir à 18h à Adjamé' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({
    example: '/uploads/voice/abc123.webm',
    description: 'URL du fichier audio uploadé au préalable',
  })
  @IsOptional()
  @IsUrl({ require_tld: false })
  audioUrl?: string;
}

export class UpdateOrderStatusDto {
  @ApiProperty({ enum: OrderStatus, example: OrderStatus.VALIDE })
  @IsEnum(OrderStatus)
  status!: OrderStatus;
}
