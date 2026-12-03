import { PrismaClient, FileSource } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Menjalankan seed data ARSIPKU SMPN 7 Jakarta...");

  const sampleRecords = [
    {
      employee: {
        nip: "198105142009031004",
        name: "Drs. Hendra Wijaya, M.Pd.",
        position: "Kepala Sekolah",
        division: "Kepala Sekolah",
      },
      archive: {
        category: "SK Pengangkatan",
        docNumber: "SK-DISDIK/DKI/2021/014",
        issueDate: new Date("2021-03-01"),
        expiryDate: null,
        isLifetime: true,
        status: "Terverifikasi",
        fileSource: FileSource.GOOGLE_DRIVE,
        driveFileId: "1SampleDriveFileIdHendra01",
        driveViewUrl: "https://drive.google.com/file/d/1SampleDriveFileIdHendra01/preview",
        fileName: "SK_Pengangkatan_Hendra_Wijaya.pdf",
        fileSize: 482304,
        notes: "SK Pengangkatan Kepala SMPN 7 Jakarta. Berkas fisik tersimpan di Lemari A Rak 01 Map Biru.",
      },
    },
    {
      employee: {
        nip: "198708222014032003",
        name: "Siti Rahmawati, S.Pd., M.M.",
        position: "Guru Matematika Madya",
        division: "Guru",
      },
      archive: {
        category: "Ijazah & Sertifikat",
        docNumber: "SERGUR/KEMDIKBUD/2023/88412",
        issueDate: new Date("2023-07-15"),
        expiryDate: new Date("2027-07-15"),
        isLifetime: false,
        status: "Terverifikasi",
        fileSource: FileSource.GOOGLE_DRIVE,
        driveFileId: "1SampleDriveFileIdSiti02",
        driveViewUrl: "https://drive.google.com/file/d/1SampleDriveFileIdSiti02/preview",
        fileName: "Sertifikat_Pendidik_Siti_Rahmawati.pdf",
        fileSize: 315200,
        notes: "Sertifikat Pendidik bidang studi Matematika. Sudah diverifikasi oleh tim Kurikulum.",
      },
    },
    {
      employee: {
        nip: "199211042022211009",
        name: "Dimas Aditya Saputra, S.Kom.",
        position: "Pranata Komputer / Operator Dapodik",
        division: "Tata Usaha",
      },
      archive: {
        category: "Kontrak Kerja / PKWT",
        docNumber: "PPPK/BKD-DKI/2024/112",
        issueDate: new Date("2024-01-10"),
        expiryDate: new Date("2025-01-10"),
        isLifetime: false,
        status: "Kedaluwarsa",
        fileSource: FileSource.GOOGLE_DRIVE,
        driveFileId: "1SampleDriveFileIdDimas03",
        driveViewUrl: "https://drive.google.com/file/d/1SampleDriveFileIdDimas03/preview",
        fileName: "SK_Kontrak_PPPK_Dimas_Aditya.pdf",
        fileSize: 540120,
        notes: "Perlu pembaruan perpanjangan kontrak kerja PPPK ke Dinas Pendidikan.",
      },
    },
    {
      employee: {
        nip: "198402192010012018",
        name: "Ni Luh Putu Ayu Wulandari, S.Pd.",
        position: "Waka Bidang Kurikulum",
        division: "Guru",
      },
      archive: {
        category: "Ijazah & Sertifikat",
        docNumber: "IJZ-UNJ/FPBS/2008/0492",
        issueDate: new Date("2008-09-20"),
        expiryDate: null,
        isLifetime: true,
        status: "Terverifikasi",
        fileSource: FileSource.GOOGLE_DRIVE,
        driveFileId: "1SampleDriveFileIdAyu04",
        driveViewUrl: "https://drive.google.com/file/d/1SampleDriveFileIdAyu04/preview",
        fileName: "Ijazah_Legalisir_Ayu_Wulandari.pdf",
        fileSize: 890432,
        notes: "Fotokopi legalisir basah tersimpan di Map Arsip Kurikulum.",
      },
    },
    {
      employee: {
        nip: "199507302024211011",
        name: "Muhammad Fajar Ramadhan, S.E.",
        position: "Kepala Subbagian Tata Usaha",
        division: "Kepala Tata Usaha",
      },
      archive: {
        category: "Dokumen Identitas / KTP & NPWP",
        docNumber: "BPJS-TK/00294817263",
        issueDate: new Date("2025-02-05"),
        expiryDate: null,
        isLifetime: true,
        status: "Menunggu Verifikasi",
        fileSource: FileSource.GOOGLE_DRIVE,
        driveFileId: "1SampleDriveFileIdFajar05",
        driveViewUrl: "https://drive.google.com/file/d/1SampleDriveFileIdFajar05/preview",
        fileName: "Kartu_BPJS_NPWP_Fajar_Ramadhan.pdf",
        fileSize: 210944,
        notes: "Menunggu verifikasi fisik berkas oleh Kepala Tata Usaha SMPN 7 Jakarta.",
      },
    },
  ];

  for (const item of sampleRecords) {
    const employee = await prisma.employee.upsert({
      where: { nip: item.employee.nip },
      update: {
        name: item.employee.name,
        position: item.employee.position,
        division: item.employee.division,
      },
      create: item.employee,
    });

    const existingArchive = await prisma.archive.findFirst({
      where: {
        employeeId: employee.id,
        docNumber: item.archive.docNumber,
      },
    });

    if (!existingArchive) {
      await prisma.archive.create({
        data: {
          employeeId: employee.id,
          ...item.archive,
        },
      });
    }
  }

  console.log("Seed selesai! 5 data arsip pegawai SMPN 7 Jakarta siap digunakan.");
}

main()
  .catch((error) => {
    console.error("Gagal menjalankan seed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
