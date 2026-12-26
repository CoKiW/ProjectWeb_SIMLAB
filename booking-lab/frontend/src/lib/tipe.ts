// Bentuk data yang dikirim backend. Dipakai di seluruh frontend.
export type Peran = "mahasiswa" | "laboran";

export type Pengguna = {
  id: number;
  username: string;
  nama: string;
  peran: Peran;
};
