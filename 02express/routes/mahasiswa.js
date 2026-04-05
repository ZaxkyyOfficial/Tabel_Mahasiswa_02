var express = require("express");
const model_mahasiswa = require("../model/model_mahasiswa");
var router = express.Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");

// Konfigurasi Multer untuk upload file
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(__dirname, "../public/images/uploads");
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueName =
      Date.now() +
      "-" +
      Math.round(Math.random() * 1e9) +
      path.extname(file.originalname);
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: function (req, file, cb) {
    const allowedTypes = /jpeg|jpg|png|gif/;
    const mimetype = allowedTypes.test(file.mimetype);
    const extname = allowedTypes.test(
      path.extname(file.originalname).toLowerCase(),
    );
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error("File harus berupa gambar (jpeg, jpg, png, gif)"));
    }
  },
});

/* GET home page. */
router.get("/", async function (req, res, next) {
  try {
    let rows = await model_mahasiswa.getAll();

    let formattedData = rows.map(function (row) {
      return {
        no: row.id_mahasiswa,
        nama: row.nama_mahasiswa,
        email: row.email,
        nim: row.nim,
        tempat_lahir: row.tempat_lahir,
        tanggal_lahir: row.tanggal_lahir,
        alamat: row.alamat,
        foto: row.foto,
      };
    });

    const perPage = 10;
    const currentPage = parseInt(req.query.page) || 1;
    const totalPages = Math.ceil(formattedData.length / perPage);
    const startIndex = (currentPage - 1) * perPage;
    const paginatedData = formattedData.slice(startIndex, startIndex + perPage);

    res.render("mahasiswa/index", {
      title: "Mahasiswa",
      mahasiswa: paginatedData,
      allMahasiswa: formattedData,
      currentPage: currentPage,
      totalPages: totalPages,
      totalData: formattedData.length,
    });
  } catch (error) {
    console.error(error);
    res.status(500).send("Terjadi kesalahan pada database");
  }
});

// CREATE
router.get("/create", async function (req, res, next) {
  try {
    res.render("mahasiswa/create", {
      nama_mahasiswa: "",
      email: "",
      nim: "",
      tempat_lahir: "",
      tanggal_lahir: "",
      alamat: "",
      foto: null,
    });
  } catch (err) {
    console.error(err);
    res.redirect("/mahasiswa");
  }
});

// STORE
router.post("/store", upload.single("foto"), async function (req, res, next) {
  try {
    let { nama_mahasiswa, email, nim, tempat_lahir, tanggal_lahir, alamat } =
      req.body;

    // Validasi input
    if (
      !nama_mahasiswa ||
      !email ||
      !nim ||
      !tempat_lahir ||
      !tanggal_lahir ||
      !alamat
    ) {
      if (req.file) {
        fs.unlink(req.file.path, (err) => {
          if (err) console.log(err);
        });
      }
      req.flash("error", "Semua field harus diisi!");
      return res.redirect("/mahasiswa/create");
    }

    let Data = {
      nama_mahasiswa: nama_mahasiswa.trim(),
      email: email.trim(),
      nim: nim.trim(),
      tempat_lahir: tempat_lahir.trim(),
      tanggal_lahir: tanggal_lahir,
      alamat: alamat.trim(),
      foto: req.file ? req.file.filename : null,
    };

    console.log("Data yang akan disimpan:", Data);

    await model_mahasiswa.Store(Data);
    console.log("Data berhasil disimpan ke database");

    req.flash("success", "Berhasil menyimpan data mahasiswa!");
    res.redirect("/mahasiswa");
  } catch (err) {
    console.error("Error saat menyimpan:", err);
    // Hapus file jika ada error
    if (req.file) {
      fs.unlink(req.file.path, (err) => {
        if (err) console.log(err);
      });
    }
    req.flash("error", "Gagal menyimpan data! Error: " + err.message);
    res.redirect("/mahasiswa/create");
  }
});

// EDIT
router.get("/edit/:no", async function (req, res, next) {
  try {
    let no = req.params.no;
    let rows = await model_mahasiswa.getId(no);

    if (rows.length <= 0) {
      req.flash("error", "Data Mahasiswa tidak ditemukan");
      return res.redirect("/mahasiswa");
    }
    res.render("mahasiswa/edit", {
      id_mahasiswa: rows[0].id_mahasiswa,
      nama_mahasiswa: rows[0].nama_mahasiswa,
      email: rows[0].email,
      nim: rows[0].nim,
      tempat_lahir: rows[0].tempat_lahir,
      tanggal_lahir: rows[0].tanggal_lahir,
      alamat: rows[0].alamat,
      foto: rows[0].foto,
    });
  } catch (err) {
    console.error(err);
    req.flash("error", "Terjadi kesalahan saat mengambil data");
    res.redirect("/mahasiswa");
  }
});

// UPDATE
router.post(
  "/update/:no",
  upload.single("foto"),
  async function (req, res, next) {
    try {
      let id = req.params.no;
      let { nama_mahasiswa, email, nim, tempat_lahir, tanggal_lahir, alamat } =
        req.body;

      // Ambil data lama untuk mendapatkan foto lama
      let oldData = await model_mahasiswa.getId(id);
      let oldFoto = oldData[0].foto;

      let Data = {
        nama_mahasiswa,
        email,
        nim,
        tempat_lahir,
        tanggal_lahir,
        alamat,
      };

      // Jika ada file baru, update foto
      if (req.file) {
        Data.foto = req.file.filename;
        // Hapus file lama
        if (oldFoto) {
          const oldPath = path.join(
            __dirname,
            "../public/images/uploads",
            oldFoto,
          );
          if (fs.existsSync(oldPath)) {
            fs.unlink(oldPath, (err) => {
              if (err) console.log("Error menghapus file lama:", err);
            });
          }
        }
      }

      await model_mahasiswa.Update(id, Data);
      req.flash("success", "Berhasil mengupdate data mahasiswa!");
      res.redirect("/mahasiswa");
    } catch (err) {
      console.error(err);
      // Hapus file jika ada error
      if (req.file) {
        fs.unlink(req.file.path, (err) => {
          if (err) console.log(err);
        });
      }
      req.flash("error", "Gagal mengupdate data!");
      res.redirect("/mahasiswa");
    }
  },
);

// DELETE (Konfirmasi)
router.get("/delete/:no", async function (req, res, next) {
  try {
    let no = req.params.no;
    let rows = await model_mahasiswa.getId(no);
    if (rows.length <= 0) {
      req.flash("error", "Data Mahasiswa tidak ditemukan");
      return res.redirect("/mahasiswa");
    }
    res.render("mahasiswa/delete", {
      id_mahasiswa: rows[0].id_mahasiswa,
      nama_mahasiswa: rows[0].nama_mahasiswa,
      email: rows[0].email,
      nim: rows[0].nim,
      tempat_lahir: rows[0].tempat_lahir,
      tanggal_lahir: rows[0].tanggal_lahir,
      alamat: rows[0].alamat,
      foto: rows[0].foto,
    });
  } catch (err) {
    console.error(err);
    res.redirect("/mahasiswa");
  }
});

// DESTROY
router.post("/destroy/:no", async function (req, res, next) {
  try {
    let id = req.params.no;
    let rows = await model_mahasiswa.getId(id);

    // Hapus file foto jika ada
    if (rows[0].foto) {
      const photoPath = path.join(
        __dirname,
        "../public/images/uploads",
        rows[0].foto,
      );
      if (fs.existsSync(photoPath)) {
        fs.unlink(photoPath, (err) => {
          if (err) console.log("Error menghapus file foto:", err);
        });
      }
    }

    await model_mahasiswa.Delete(id);
    req.flash("success", "Berhasil menghapus data mahasiswa!");
    res.redirect("/mahasiswa");
  } catch (err) {
    console.error(err);
    req.flash("error", "Gagal menghapus data!");
    res.redirect("/mahasiswa");
  }
});

module.exports = router;
