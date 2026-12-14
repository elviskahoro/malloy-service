/*
 * Copyright 2023 Google LLC
 *
 * Permission is hereby granted, free of charge, to any person obtaining
 * a copy of this software and associated documentation files
 * (the "Software"), to deal in the Software without restriction,
 * including without limitation the rights to use, copy, modify, merge,
 * publish, distribute, sublicense, and/or sell copies of the Software,
 * and to permit persons to whom the Software is furnished to do so,
 * subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be
 * included in all copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
 * EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
 * MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.
 * IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY
 * CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT,
 * TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE
 * SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
 */

import debug from 'debug';
import {createHash} from 'crypto';
import {
  Connection,
  MalloyQueryData,
  QueryRunStats,
  SQLSchemaRequest,
  SQLSourceDef,
  TableSourceDef,
} from '@malloydata/malloy';
import {BaseConnection} from '@malloydata/malloy/connection';

/** Stable name used to round-trip a SELECT through the client. */
export function sqlBlockName(selectStr: string): string {
  return (
    'sql_' + createHash('sha1').update(selectStr).digest('hex').slice(0, 12)
  );
}

export class StreamingCompileConnection
  extends BaseConnection
  implements Connection
{
  private table_schema_cache = new Map<string, TableSourceDef>();
  // Keyed by the SELECT text, since the compiler no longer names SQL blocks.
  private sql_block_cache = new Map<string, SQLSourceDef>();

  private log = debug('malloydata:streamimg_compile_connection');

  constructor(public readonly name: string) {
    super();
  }

  private dialect: string | undefined;
  /** True once the compiler asked for a dialect we did not have. */
  dialectWasRequested = false;

  hasDialect(): boolean {
    return this.dialect !== undefined;
  }

  setDialectName(dialect: string): void {
    this.dialect = dialect;
  }

  // The compiler asks for the dialect before it asks for any schema. The
  // handler turns the request into a CONNECTION_DIALECTS request to the client.
  get dialectName(): string {
    if (this.dialect === undefined) {
      this.dialectWasRequested = true;
      throw new Error(`No dialect available for {${this.name}}`);
    }
    return this.dialect;
  }

  getDigest(): string {
    return createHash('md5').update(`streaming:${this.name}`).digest('hex');
  }

  async fetchTableSchema(
    tableKey: string,
    tablePath: string
  ): Promise<TableSourceDef | string> {
    const schema = this.table_schema_cache.get(tableKey);
    if (schema === undefined) {
      return `No schema data available for {${tableKey}} {${this.name}} {${tablePath}}`;
    }
    return schema;
  }

  async fetchSelectSchema(
    sqlSource: SQLSchemaRequest
  ): Promise<SQLSourceDef | string> {
    const schema = this.sql_block_cache.get(sqlSource.selectStr);
    if (schema === undefined) {
      return `SQL Block schema missing: [[${sqlBlockName(sqlSource.selectStr)}]]{${this.name}}{${sqlSource.selectStr}}`;
    }
    return schema;
  }

  runSQL = async (
    _sql: string,
    _options?: unknown
  ): Promise<MalloyQueryData> => {
    this.log('ERROR: runSQL() called.');
    throw new Error('Method not implemented.');
  };

  canFetchSchemaAndRunSimultaneously = async (): Promise<Boolean> => false;

  canFetchSchemaAndRunStreamSimultaneously = async (): Promise<Boolean> =>
    false;

  addTableSchema = (tableKey: string, schema: TableSourceDef): void => {
    this.table_schema_cache.set(tableKey, schema);
  };

  addSqlBlockSchema = (selectStr: string, schema: SQLSourceDef): void => {
    this.sql_block_cache.set(selectStr, schema);
  };

  async estimateQueryCost(_sqlCommand: string): Promise<QueryRunStats> {
    return {
      queryCostBytes: undefined,
    };
  }

  async close(): Promise<void> {}
}
