import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Cloth } from './clothes.entity';
import { ClothVariant } from './cloth-variant.entity';
import { ClothesService } from './clothes.service';
import { ClothesController } from './clothes.controller';
import { UploadModule } from '../upload/upload.module';

@Module({
  imports: [TypeOrmModule.forFeature([Cloth, ClothVariant]), UploadModule],
  controllers: [ClothesController],
  providers: [ClothesService],
  exports: [ClothesService],
})
export class ClothesModule {}
