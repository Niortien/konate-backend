import {
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ClothCategory } from '../clothes.entity';
import { CreateClothVariantDto } from './create-cloth-variant.dto';

export class CreateClothDto {
  @ApiProperty({ example: 'Chemise Oxford' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiPropertyOptional({ example: 'Chemise élégante disponible en plusieurs coloris' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ enum: ClothCategory, example: ClothCategory.CHEMISE })
  @IsEnum(ClothCategory)
  category!: ClothCategory;

  @ApiProperty({ example: 5000, description: 'Prix détail en FCFA' })
  @IsNumber()
  @Min(0)
  priceRetail!: number;

  @ApiProperty({ example: 3500, description: 'Prix gros en FCFA' })
  @IsNumber()
  @Min(0)
  priceWholesale!: number;

  @ApiPropertyOptional({ example: 6, description: 'Quantité min pour prix gros' })
  @IsOptional()
  @IsNumber()
  @Min(1)
  wholesaleMinQty?: number;

  @ApiPropertyOptional({
    example: '/uploads/images/chemise-oxford.jpg',
    description: 'Photo de couverture (affichée dans la vitrine)',
  })
  @IsOptional()
  @IsUrl({ require_tld: false })
  imageUrl?: string;

  @ApiPropertyOptional({
    type: [CreateClothVariantDto],
    description: 'Variantes (couleurs/tailles) à créer avec le vêtement',
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateClothVariantDto)
  variants?: CreateClothVariantDto[];
}
