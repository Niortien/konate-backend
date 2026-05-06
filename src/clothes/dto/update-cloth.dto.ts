import { PartialType } from '@nestjs/swagger';
import { CreateClothDto } from './create-cloth.dto';
import { IsBoolean, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateClothDto extends PartialType(CreateClothDto) {
  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean;
}
