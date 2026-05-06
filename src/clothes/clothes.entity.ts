import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ClothVariant } from './cloth-variant.entity';

export enum ClothCategory {
  JEAN = 'jean',
  POLO = 'polo',
  PANTALON = 'pantalon',
  CHEMISE = 'chemise',
  TSHIRT = 'tshirt',
  AUTRE = 'autre',
}

@Entity('clothes')
export class Cloth {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  name!: string;

  @Column({ type: 'text', nullable: true })
  description!: string;

  @Column({ type: 'enum', enum: ClothCategory, default: ClothCategory.AUTRE })
  category!: ClothCategory;

  /** Prix unitaire (détail) en FCFA */
  @Column({ type: 'decimal', precision: 10, scale: 2 })
  priceRetail!: number;

  /** Prix unitaire (gros) en FCFA */
  @Column({ type: 'decimal', precision: 10, scale: 2 })
  priceWholesale!: number;

  /** Quantité minimale pour bénéficier du prix gros */
  @Column({ default: 6 })
  wholesaleMinQty!: number;

  /**
   * Photo de couverture (première image affichée dans la vitrine).
   * Chaque variante possède sa propre photo en plus.
   */
  @Column({ nullable: true })
  imageUrl!: string;

  /**
   * True si au moins une variante est en stock.
   * Recalculé automatiquement à chaque changement de stock.
   */
  @Column({ default: true })
  isAvailable!: boolean;

  /** Variantes (couleurs × tailles) — chacune avec son propre stock et sa photo */
  @OneToMany(() => ClothVariant, variant => variant.cloth, {
    cascade: true,
    eager: true,
  })
  variants!: ClothVariant[];

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}

