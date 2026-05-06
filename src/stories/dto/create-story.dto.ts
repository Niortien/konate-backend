import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { StoryType } from '../story.entity';

export class CreateStoryDto {
  @ApiPropertyOptional({ example: 'Nouvel arrivage de jeans 🔥' })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional({ example: 'Jean slim disponible taille 38 à 46, prix imbattable !' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ enum: StoryType, example: StoryType.IMAGE })
  @IsEnum(StoryType)
  type!: StoryType;

  @ApiProperty({ example: '/uploads/images/arrivage-jeans.jpg' })
  @IsUrl({ require_tld: false })
  mediaUrl!: string;

  @ApiPropertyOptional({
    description: 'Date/heure d\'expiration ISO 8601 (null = pas d\'expiration)',
    example: '2026-05-07T20:00:00.000Z',
  })
  @IsOptional()
  @IsString()
  expiresAt?: string;

  @ApiPropertyOptional({
    type: [Number],
    description: 'IDs des vêtements à associer à la story',
    example: [1, 3],
  })
  @IsOptional()
  @IsArray()
  @IsNumber({}, { each: true })
  clothIds?: number[];
}
