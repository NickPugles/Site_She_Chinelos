#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/6170d1d1bb6946c03810d8d4776245074d302d25bf54c645e7d1249e5add54fd/contract';
import endContract from '../../snapshots/6170d1d1bb6946c03810d8d4776245074d302d25bf54c645e7d1249e5add54fd/contract.json' with { type: 'json' };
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

export default class M extends Migration<never, End> {
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createSchema({ schema: 'public' }),
      this.createTable({
        schema: 'public',
        table: 'pedido_itens',
        columns: [
          col('id', 'BIGSERIAL', { notNull: true, codecRef: { codecId: 'pg/int8number@1' } }),
          col('nome', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('pedido_id', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8number@1' } }),
          col('preco_centavos', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('produto_id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('qtd', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('tamanho', 'int2', { codecRef: { codecId: 'pg/int2@1' } }),
        ],
        constraints: [
          primaryKey(['id'], { name: 'pedido_itens_pkey' }),
          checkExpression('pedido_itens_preco_centavos_check', sql`(preco_centavos >= 0)`),
          checkExpression('pedido_itens_qtd_check', sql`(qtd > 0)`),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'pedidos',
        columns: [
          col('bairro', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('cep', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('cidade', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('complemento', 'text', {
            notNull: true,
            default: lit(''),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('criado_em', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('email', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('frete_centavos', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'BIGSERIAL', { notNull: true, codecRef: { codecId: 'pg/int8number@1' } }),
          col('nome', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('numero', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('numero_endereco', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('pagamento', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('rua', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('subtotal_centavos', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('telefone', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('total_centavos', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('uf', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id'], { name: 'pedidos_pkey' }),
          checkExpression('pedidos_frete_centavos_check', sql`(frete_centavos >= 0)`),
          checkExpression('pedidos_subtotal_centavos_check', sql`(subtotal_centavos >= 0)`),
          checkExpression('pedidos_total_centavos_check', sql`(total_centavos >= 0)`),
          checkExpression('pedidos_uf_check', sql`(char_length(uf) = 2)`),
        ],
      }),
      this.addUnique({
        schema: 'public',
        table: 'pedidos',
        constraint: 'pedidos_numero_key',
        columns: ['numero'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'pedido_itens',
        index: 'pedido_itens_pedido_id_idx',
        columns: ['pedido_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'pedidos',
        index: 'pedidos_criado_em_idx',
        columns: [{ name: 'criado_em', direction: 'desc' }],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'pedido_itens',
        foreignKey: {
          name: 'pedido_itens_pedido_id_fkey',
          columns: ['pedido_id'],
          references: { schema: 'public', table: 'pedidos', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
