import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Cloth } from './clothes.entity';

@Entity('cloth_variants')
export class ClothVariant {
  @PrimaryGeneratedColumn()
  id!: number;

  /** Clé étrangère vers le vêtement parent */
  @Column()
  clothId!: number;

  @ManyToOne(() => Cloth, cloth => cloth.variants, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'clothId' })
  cloth!: Cloth;

  /** Coloris de cette variante (ex: "Bleu indigo", "Rouge tomate") */
  @Column({ nullable: true })
  color!: string;

  /** Taille de cette variante (ex: "38", "40", "XL", "S/M") */
  @Column({ nullable: true })
  size!: string;

  /** Stock disponible pour cette variante */
  @Column({ default: 0 })
  stock!: number;

  /** Photo spécifique à cette variante */
  @Column({ nullable: true })
  imageUrl!: string;

  /** False si stock = 0 */
  @Column({ default: true })
  isAvailable!: boolean;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
