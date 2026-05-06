import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToMany,
  JoinTable,
} from 'typeorm';
import { Cloth } from '../clothes/clothes.entity';

export enum StoryType {
  IMAGE = 'image',
  VIDEO = 'video',
}

@Entity('stories')
export class Story {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ nullable: true })
  title!: string;

  @Column({ type: 'text', nullable: true })
  description!: string;

  @Column({ type: 'enum', enum: StoryType, default: StoryType.IMAGE })
  type!: StoryType;

  /** URL de l'image ou de la vidéo (uploadée via /upload) */
  @Column()
  mediaUrl!: string;

  /** La story est-elle encore visible ? */
  @Column({ default: true })
  isActive!: boolean;

  /** Date d'expiration automatique (null = pas d'expiration) */
  @Column({ type: 'timestamptz', nullable: true })
  expiresAt!: Date | null;

  /** Vêtements mis en avant dans cette story */
  @ManyToMany(() => Cloth, { eager: true })
  @JoinTable({ name: 'story_clothes' })
  clothes!: Cloth[];

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
