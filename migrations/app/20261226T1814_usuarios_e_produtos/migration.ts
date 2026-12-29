#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/6170d1d1bb6946c03810d8d4776245074d302d25bf54c645e7d1249e5add54fd/contract';
import startContract from '../../snapshots/6170d1d1bb6946c03810d8d4776245074d302d25bf54c645e7d1249e5add54fd/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/e5638bb57b431731a8535ed92e43e1cdeca5813c6ff45d40382f34af4c0e57d6/contract';
import endContract from '../../snapshots/e5638bb57b431731a8535ed92e43e1cdeca5813c6ff45d40382f34af4c0e57d6/contract.json' with { type: 'json' };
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
        table: 'produtos',
        columns: [
          col('criado_em', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('descricao_curta', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('descricao_longa', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('imagem', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('nome', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('preco_antigo_centavos', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('preco_centavos', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('tag', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('usuario_id', 'int8', { codecRef: { codecId: 'pg/int8number@1' } }),
        ],
        constraints: [
          primaryKey(['id'], { name: 'produtos_pkey' }),
          checkExpression(
            'produtos_preco_antigo_centavos_check',
            sql`(preco_antigo_centavos >= 0)`,
          ),
          checkExpression('produtos_preco_centavos_check', sql`(preco_centavos >= 0)`),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'usuarios',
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
          col('id', 'BIGSERIAL', { notNull: true, codecRef: { codecId: 'pg/int8number@1' } }),
          col('nome', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('numero_endereco', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('rua', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('telefone', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('uf', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id'], { name: 'usuarios_pkey' }),
          checkExpression('usuarios_uf_check', sql`(char_length(uf) = 2)`),
        ],
      }),
      this.addColumn({
        schema: 'public',
        table: 'pedidos',
        column: col('usuario_id', 'int8', { codecRef: { codecId: 'pg/int8number@1' } }),
      }),
      this.addUnique({
        schema: 'public',
        table: 'usuarios',
        constraint: 'usuarios_email_key',
        columns: ['email'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'pedidos',
        index: 'pedidos_usuario_id_idx',
        columns: ['usuario_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'produtos',
        index: 'produtos_usuario_id_idx',
        columns: ['usuario_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'usuarios',
        index: 'usuarios_criado_em_idx',
        columns: [{ name: 'criado_em', direction: 'desc' }],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'produtos',
        foreignKey: {
          name: 'produtos_usuario_id_fkey',
          columns: ['usuario_id'],
          references: { schema: 'public', table: 'usuarios', columns: ['id'] },
          onDelete: 'setNull',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'pedidos',
        foreignKey: {
          name: 'pedidos_usuario_id_fkey',
          columns: ['usuario_id'],
          references: { schema: 'public', table: 'usuarios', columns: ['id'] },
          onDelete: 'setNull',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
