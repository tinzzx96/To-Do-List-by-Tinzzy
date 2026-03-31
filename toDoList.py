import json
import os
# List kosong untuk menampung tugas
daftar_tugas = []

def simpan_data(daftar):
    with open("tugas.json", "w") as f:
        json.dump(daftar, f, indent=4) # indent=4 biar filenya rapi dibaca manusia

def muat_data():
    if os.path.exists("tugas.json"):
        with open("tugas.json", "r") as f:
            return json.load(f)
    return [] # Balikin list kosong kalau file belum ada

def tampilkan_menu():
    print("\n=== APLIKASI TO-DO LIST ===")
    print("1. Lihat Daftar Tugas")
    print("2. Tambah Tugas")
    print("3. Hapus Tugas")
    print("4. Selesaikan Tugas")
    print("5. Keluar")

def main():
    daftar_tugas = muat_data()
    
    while True:
        tampilkan_menu()
        pilihan = input("Pilih menu (1-5): ")
        
        print("=" *20)

        if pilihan == '1':
            print("\nDaftar Tugas Anda:")
            if not daftar_tugas:
                print("Masih kosong nih!")
            else:
                for i, tugas in enumerate(daftar_tugas, start=1):
                    if tugas["selesai"]:
                        status = "✅"
                    else:
                        status = "❌"
                    print(f"{i}. {tugas['nama']} [{status}]")
            pass    
                    
        elif pilihan == '2':
            tugas_baru = input("Ketik tugas baru: ")
            data_tugas = {"nama": tugas_baru, "selesai": False}
            daftar_tugas.append(data_tugas)
            
            simpan_data(daftar_tugas)
            print("Tugas berhasil ditambahkan!")
            pass
            

        elif pilihan == '3':
            nomor = input("Masukkan Angka Tugas yang ingin Dihapus : ")
            
            if nomor.isdigit():
                indeks = int(nomor) - 1
                
                if 0 <= indeks < len(daftar_tugas):
                    del daftar_tugas[indeks]
                    print("Berhasil Menghapus Tugas")
                else:
                    print("Nomor Tugas Tidak Ditemukan")
                
            else:
                print("INPUT SALAH! MASUKKAN ANGKA TUGASMU!")
            pass
                
        elif pilihan == '4':
            print("\n ==== Pilih Tugas yang Sudah di-Selesaikan ====")
            if not daftar_tugas:
                print("Masih Kosong, Apaan yg mau di kerjain?")
            
            else:
                for i, tugas in enumerate(daftar_tugas, start=1):
                    if tugas["selesai"]:
                        status = "✅"
                    else:
                        status = "❌"
                    print(f"{i}. {tugas['nama']} [{status}]")
                
                nomor = input("\n Nomor Tugas yang sudah Selesai : ")
                if nomor.isdigit():
                    indeks = int(nomor) - 1
                    
                    if 0 <= indeks < len(daftar_tugas):
                        daftar_tugas[indeks]["selesai"] = True
                        
                        simpan_data(daftar_tugas)
                        
                        print(f"✅ - Mantap! Tugas '{daftar_tugas[indeks]['nama']} sudah Selesai nih!!")
                    else:
                        print("❌ - Nomor Tugas tidak ditemukan")
                else:
                    print("⚠️ - Masukkan Angka yang benar!")
            
            pass
            
        elif pilihan == '5':
            print("Selamat Mengerjakan Tugas! Selesaikan ya!.")
            break
        else:
            print("Pilihan tidak valid!")

# Menjalankan fungsi utama
if __name__ == "__main__":
    main()