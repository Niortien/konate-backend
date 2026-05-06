import {
  IsBoolean,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  Min,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class CreateClothVariantDto {
  @ApiPropertyOptional({ example: 'Bleu indigo', description: 'Couleur de cette variante' })
  @IsOptional()
  @IsString()
  color?: string;

  @ApiPropertyOptional({ example: '42', description: 'Taille de cette variante' })
  @IsOptional()
  @IsString()
  size?: string;

  @ApiPropertyOptional({ example: 10, description: 'Quantité en stock' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  stock?: number;

  @ApiPropertyOptional({ example: '/uploads/images/chemise-bleu.jpg' })
  @IsOptional()
  @IsUrl({ require_tld: false })
  imageUrl?: string;
}

export class UpdateClothVariantDto {
  @ApiPropertyOptional({ example: 'Rouge tomate' })
  @IsOptional()
  @IsString()
  color?: string;

  @ApiPropertyOptional({ example: '44' })
  @IsOptional()
  @IsString()
  size?: string;

  @ApiPropertyOptional({ example: 5 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  stock?: number;

  @ApiPropertyOptional({ example: '/uploads/images/chemise-rouge.jpg' })
  @IsOptional()
  @IsUrl({ require_tld: false })
  imageUrl?: string;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean;
}
