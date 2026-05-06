import { PartialType } from '@nestjs/swagger';
import { IsBoolean, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { CreateStoryDto } from './create-story.dto';

export class UpdateStoryDto extends PartialType(CreateStoryDto) {
  @ApiPropertyOptional({ example: false, description: 'Désactiver la story manuellement' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
