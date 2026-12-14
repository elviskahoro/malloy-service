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
import {
  LookupConnection,
  Connection,
  MalloyQueryData,
  SQLSchemaRequest,
  SQLSourceDef,
  TableSourceDef,
  QueryRunStats,
} from '@malloydata/malloy';
import {BaseConnection} from '@malloydata/malloy/connection';

// Import from auto-generated file
// eslint-disable-next-line n/no-unpublished-import
import {CompileRequest} from './compiler_pb';

export class CompilerRuntime
  extends BaseConnection
  implements LookupConnection<Connection>, Connection
{
  readonly name = 'compiler_runtime';

  private schemas: Record<string, TableSourceDef>;

  private log = debug('malloydata:compiler_runtime');

  constructor(private request: CompileRequest) {
    super();
    try {
      this.schemas = JSON.parse(this.request.getSchema())['schemas'] as Record<
        string,
        TableSourceDef
      >;
    } catch (ex) {
      this.schemas = {};
      console.warn('Error parsing schema');
      console.warn(ex);
    }
  }
  get dialectName(): string {
    // The unary request carries schemas that each name their dialect.
    for (const schema of Object.values(this.schemas)) {
      if (schema.dialect) return schema.dialect;
    }
    throw new Error('Method not implemented.');
  }

  getDigest(): string {
    return 'compiler_runtime';
  }

  async fetchTableSchema(
    tableKey: string,
    _tablePath: string
  ): Promise<TableSourceDef | string> {
    const schema = this.schemas[tableKey];
    return schema ?? `Requested table (${tableKey}) not found in schema data.`;
  }

  async fetchSelectSchema(
    _sqlSource: SQLSchemaRequest
  ): Promise<SQLSourceDef | string> {
    this.log('ERROR: fetchSelectSchema() called.');
    throw new Error('Method not implemented.');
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

  lookupConnection = async (
    _connectionName?: string | undefined
  ): Promise<Connection> => {
    this.log('lookupConnection() called.');
    return this;
  };

  async estimateQueryCost(_sqlCommand: string): Promise<QueryRunStats> {
    return {
      queryCostBytes: undefined,
    };
  }

  async close(): Promise<void> {}
}
