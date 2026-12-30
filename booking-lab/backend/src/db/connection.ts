import {
  createClient,
  type Client,
  type InValue,
  type Row,
  type Transaction,
} from "@libsql/client";
import { AsyncLocalStorage } from "node:async_hooks";
import { env } from "../config/env";

// Koneksi utama ke database cloud Turso
export const client: Client = createClient({
  url: env.TURSO_DATABASE_URL,
  authToken: env.TURSO_AUTH_TOKEN,
});

// Menyimpan transaksi aktif agar db.query() / db.exec() di dalam db.transaction()
// otomatis ikut ke transaksi yang sama.
const txStorage = new AsyncLocalStorage<Transaction>();

function getExecutor(): Client | Transaction {
  return txStorage.getStore() ?? client;
}

function normalizeArgs(params: unknown[]): InValue[] {
  return params.map((p) => {
    if (p === undefined || p === null) return null;
    if (typeof p === "boolean") return p ? 1 : 0;
    return p as InValue;
  });
}

// Ubah Row bawaan libsql (yang punya key "0", "1", "length") menjadi object biasa
// agar hasil JSON ke frontend tetap bersih.
function rowToObj(columns: string[], row: Row): Record<string, any> {
  const obj: Record<string, any> = {};
  for (let i = 0; i < columns.length; i++) {
    const col = columns[i];
    if (col !== undefined) {
      obj[col] = row[i];
    }
  }
  return obj;
}

export const db = {
  async exec(sql: string): Promise<void> {
    await getExecutor().executeMultiple(sql);
  },

  query(sql: string) {
    return {
      async get(...params: unknown[]): Promise<any> {
        const rs = await getExecutor().execute({ sql, args: normalizeArgs(params) });
        const first = rs.rows[0];
        if (!first) return null;
        return rowToObj(rs.columns, first);
      },

      async all(...params: unknown[]): Promise<any[]> {
        const rs = await getExecutor().execute({ sql, args: normalizeArgs(params) });
        return rs.rows.map((row) => rowToObj(rs.columns, row));
      },

      async run(...params: unknown[]): Promise<{ changes: number; lastInsertRowid: number }> {
        const rs = await getExecutor().execute({ sql, args: normalizeArgs(params) });
        return {
          changes: rs.rowsAffected,
          lastInsertRowid: rs.lastInsertRowid !== undefined ? Number(rs.lastInsertRowid) : 0,
        };
      },
    };
  },

  transaction<T>(fn: () => Promise<T>): () => Promise<T> {
    return async () => {
      const tx = await client.transaction("write");
      try {
        const hasil = await txStorage.run(tx, fn);
        await tx.commit();
        return hasil;
      } catch (err) {
        try {
          await tx.rollback();
        } catch {
          // Abaikan jika transaksi sudah dibatalkan oleh server
        }
        throw err;
      } finally {
        tx.close();
      }
    };
  },
};
