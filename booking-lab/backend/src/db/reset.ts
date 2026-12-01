import { rmSync } from "node:fs";

// Menghapus file database supaya bisa dibuat ulang dari nol
for (const f of ["simlab.sqlite", "simlab.sqlite-shm", "simlab.sqlite-wal"]) {
  rmSync(f, { force: true });
}
console.log("File database dihapus");
