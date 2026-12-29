#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/8e04543a8a21fb3d778ac8bcaed36fbefd80c38e9a333bdd8ae57b06cd6304f2/contract';
import endContract from '../../snapshots/8e04543a8a21fb3d778ac8bcaed36fbefd80c38e9a333bdd8ae57b06cd6304f2/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/e5638bb57b431731a8535ed92e43e1cdeca5813c6ff45d40382f34af4c0e57d6/contract';
import startContract from '../../snapshots/e5638bb57b431731a8535ed92e43e1cdeca5813c6ff45d40382f34af4c0e57d6/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'favoritos',
        columns: [
          col('criado_em', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('id', 'BIGSERIAL', { notNull: true, codecRef: { codecId: 'pg/int8number@1' } }),
          col('neon_user_id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('produto_id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'], { name: 'favoritos_pkey' })],
      }),
      this.createTable({
        schema: 'public',
        table: 'newsletter_inscricoes',
        columns: [
          col('criado_em', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('email', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'BIGSERIAL', { notNull: true, codecRef: { codecId: 'pg/int8number@1' } }),
        ],
        constraints: [primaryKey(['id'], { name: 'newsletter_inscricoes_pkey' })],
      }),
      this.createTable({
        schema: 'public',
        table: 'produto_variantes',
        columns: [
          col('codigo_cor', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('cor', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('estoque', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('id', 'BIGSERIAL', { notNull: true, codecRef: { codecId: 'pg/int8number@1' } }),
          col('preco_centavos', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('produto_id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('sku', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('tamanho', 'int2', { notNull: true, codecRef: { codecId: 'pg/int2@1' } }),
        ],
        constraints: [
          primaryKey(['id'], { name: 'produto_variantes_pkey' }),
          checkExpression('produto_variantes_estoque_check', sql`(estoque >= 0)`),
          checkExpression('produto_variantes_preco_centavos_check', sql`(preco_centavos >= 0)`),
        ],
      }),
      this.addColumn({
        schema: 'public',
        table: 'pedido_itens',
        column: col('cor', 'text', {
          notNull: true,
          default: lit(''),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'pedido_itens',
        column: col('sku', 'text', {
          notNull: true,
          default: lit(''),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'produtos',
        column: col('avaliacao_decimas', 'int4', {
          notNull: true,
          default: lit(48),
          codecRef: { codecId: 'pg/int4@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'produtos',
        column: col('categoria', 'text', {
          notNull: true,
          default: lit('Feminino'),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'produtos',
        column: col('colecao', 'text', {
          notNull: true,
          default: lit('Essenciais'),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'produtos',
        column: col('cores', 'jsonb', {
          notNull: true,
          default: lit([]),
          codecRef: { codecId: 'pg/jsonb@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'produtos',
        column: col('galeria', 'text[]', {
          notNull: true,
          default: lit([]),
          codecRef: { codecId: 'pg/text@1', many: true },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'produtos',
        column: col('lancamento', 'bool', {
          notNull: true,
          default: lit(false),
          codecRef: { codecId: 'pg/bool@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'produtos',
        column: col('mais_vendido', 'bool', {
          notNull: true,
          default: lit(false),
          codecRef: { codecId: 'pg/bool@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'produtos',
        column: col('materiais', 'text', {
          notNull: true,
          default: lit(''),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'produtos',
        column: col('oferta', 'bool', {
          notNull: true,
          default: lit(false),
          codecRef: { codecId: 'pg/bool@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'produtos',
        column: col('total_avaliacoes', 'int4', {
          notNull: true,
          default: lit(0),
          codecRef: { codecId: 'pg/int4@1' },
        }),
      }),
      this.addRequiredColumnToEmptyTable({
        schema: 'public',
        table: 'produtos',
        column: 'sku',
        type: 'text',
      }),
      this.addUnique({
        schema: 'public',
        table: 'favoritos',
        constraint: 'favoritos_neon_user_id_produto_id_key',
        columns: ['neon_user_id', 'produto_id'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'newsletter_inscricoes',
        constraint: 'newsletter_inscricoes_email_key',
        columns: ['email'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'produto_variantes',
        constraint: 'produto_variantes_produto_id_cor_tamanho_key',
        columns: ['produto_id', 'cor', 'tamanho'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'produto_variantes',
        constraint: 'produto_variantes_sku_key',
        columns: ['sku'],
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'produtos',
        constraint: 'produtos_avaliacao_decimas_check',
        expression: sql`((avaliacao_decimas >= 0) AND (avaliacao_decimas <= 50))`,
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'produtos',
        constraint: 'produtos_categoria_check',
        expression: sql`(categoria = ANY (ARRAY['Feminino'::text, 'Infantil'::text]))`,
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'produtos',
        constraint: 'produtos_galeria_elem_not_null_da72f7dd',
        expression: sql`array_position("galeria", NULL) IS NULL`,
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'produtos',
        constraint: 'produtos_total_avaliacoes_check',
        expression: sql`(total_avaliacoes >= 0)`,
      }),
      this.addUnique({
        schema: 'public',
        table: 'produtos',
        constraint: 'produtos_sku_key',
        columns: ['sku'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'favoritos',
        index: 'favoritos_neon_user_id_idx',
        columns: ['neon_user_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'produto_variantes',
        index: 'produto_variantes_produto_id_idx',
        columns: ['produto_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'produtos',
        index: 'produtos_categoria_idx',
        columns: ['categoria'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'favoritos',
        foreignKey: {
          name: 'favoritos_produto_id_fkey',
          columns: ['produto_id'],
          references: { schema: 'public', table: 'produtos', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'produto_variantes',
        foreignKey: {
          name: 'produto_variantes_produto_id_fkey',
          columns: ['produto_id'],
          references: { schema: 'public', table: 'produtos', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
