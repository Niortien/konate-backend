import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThan, Repository } from 'typeorm';
import { Story } from './story.entity';
import { Cloth } from '../clothes/clothes.entity';
import { CreateStoryDto } from './dto/create-story.dto';
import { UpdateStoryDto } from './dto/update-story.dto';

@Injectable()
export class StoriesService {
  constructor(
    @InjectRepository(Story)
    private readonly storyRepository: Repository<Story>,
    @InjectRepository(Cloth)
    private readonly clothRepository: Repository<Cloth>,
  ) {}

  /**
   * Publie une nouvelle story (nouvel arrivage, promo, etc.)
   * Le commerçant choisit les vêtements à mettre en avant.
   */
  async publish(dto: CreateStoryDto): Promise<Story> {
    const story = this.storyRepository.create({
      title: dto.title,
      description: dto.description,
      type: dto.type,
      mediaUrl: dto.mediaUrl,
      isActive: true,
      expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
    });

    if (dto.clothIds?.length) {
      story.clothes = await this.clothRepository.findByIds(dto.clothIds);
    }

    return this.storyRepository.save(story);
  }

  /** Stories actives (non expirées) — affichées sur la page d'accueil */
  findActive(): Promise<Story[]> {
    const now = new Date();
    return this.storyRepository
      .createQueryBuilder('story')
      .leftJoinAndSelect('story.clothes', 'cloth')
      .where('story.isActive = :active', { active: true })
      .andWhere(
        '(story.expiresAt IS NULL OR story.expiresAt > :now)',
        { now },
      )
      .orderBy('story.createdAt', 'DESC')
      .getMany();
  }

  /** Toutes les stories (back-office) */
  findAll(): Promise<Story[]> {
    return this.storyRepository.find({
      relations: ['clothes'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: number): Promise<Story> {
    const story = await this.storyRepository.findOne({
      where: { id },
      relations: ['clothes'],
    });
    if (!story) throw new NotFoundException(`Story #${id} introuvable`);
    return story;
  }

  async update(id: number, dto: UpdateStoryDto): Promise<Story> {
    const story = await this.findOne(id);

    if (dto.clothIds !== undefined) {
      story.clothes = dto.clothIds.length
        ? await this.clothRepository.findByIds(dto.clothIds)
        : [];
    }

    if (dto.expiresAt !== undefined) {
      story.expiresAt = dto.expiresAt ? new Date(dto.expiresAt) : null;
    }

    const { clothIds, expiresAt, ...rest } = dto;
    Object.assign(story, rest);

    return this.storyRepository.save(story);
  }

  /** Désactive manuellement une story */
  async deactivate(id: number): Promise<Story> {
    const story = await this.findOne(id);
    story.isActive = false;
    return this.storyRepository.save(story);
  }

  /**
   * Tâche de nettoyage : désactive toutes les stories expirées.
   * À appeler périodiquement (cron job ou appel manuel back-office).
   */
  async expireOldStories(): Promise<number> {
    const result = await this.storyRepository
      .createQueryBuilder()
      .update(Story)
      .set({ isActive: false })
      .where('expiresAt IS NOT NULL AND expiresAt < :now AND isActive = true', {
        now: new Date(),
      })
      .execute();

    return result.affected ?? 0;
  }
}
