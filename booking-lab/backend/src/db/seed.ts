import seedLabJadwalBarang from "./seeders/lab_jadwal_barang";
import seedUsers from "./seeders/users";

// Seeder baru tinggal ditambahkan di sini
await seedLabJadwalBarang();
await seedUsers();

console.log("Seeding selesai");
