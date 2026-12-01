import { Database } from "bun:sqlite";

// Membuka (atau membuat) file database bernama simlab.sqlite
export const db = new Database("simlab.sqlite", { create: true });

// Aktifkan pengecekan hubungan antar tabel
db.exec("PRAGMA foreign_keys = ON;");
