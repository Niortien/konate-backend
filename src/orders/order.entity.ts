import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

export enum OrderStatus {
  EN_ATTENTE = 'en_attente',
  VALIDE = 'valide',
  RECUPERE = 'recupere',
}

export enum CustomerType {
  DETAILLANT = 'detaillant',
  GROSSISTE = 'grossiste',
}

/** Ligne d'article dans une commande (stockée en JSON) */
export interface OrderItem {
  clothId: number;
  clothName: string;
  quantity: number;
  unitPrice: number;
  size?: string;
  color?: string;
}

@Entity('orders')
export class Order {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'enum', enum: OrderStatus, default: OrderStatus.EN_ATTENTE })
  status!: OrderStatus;

  @Column({ type: 'enum', enum: CustomerType, default: CustomerType.DETAILLANT })
  customerType!: CustomerType;

  @Column()
  customerName!: string;

  @Column({ nullable: true })
  customerPhone!: string;

  /** URL du fichier audio de la commande vocale */
  @Column({ nullable: true })
  audioUrl!: string;

  /** Articles de la commande (JSON dénormalisé pour l'historique) */
  @Column({ type: 'jsonb', nullable: true })
  items!: OrderItem[];

  /** Montant total calculé en FCFA */
  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  totalAmount!: number;

  /** Notes ou message libre du client */
  @Column({ type: 'text', nullable: true })
  notes!: string;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
