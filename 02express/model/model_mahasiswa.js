const connection = require("../config/database");

class model_mahasiswa {
  static async getAll() {
    return new Promise((resolve, reject) => {
      connection.query(
        "SELECT * FROM mahasiswa ORDER BY id_mahasiswa ASC",
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        },
      );
    });
  }

  static async Store(data) {
    return new Promise((resolve, reject) => {
      connection.query("INSERT INTO mahasiswa SET ?", data, (err, result) => {
        if (err) reject(err);
        else resolve(result);
      });
    });
  }

  static async getId(id) {
    return new Promise((resolve, reject) => {
      connection.query(
        "SELECT * FROM mahasiswa WHERE id_mahasiswa=" + id,
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        },
      );
    });
  }

  static async Update(id, data) {
    return new Promise((resolve, reject) => {
      connection.query(
        "UPDATE mahasiswa SET ? WHERE id_mahasiswa=" + id,
        data,
        (err, result) => {
          if (err) reject(err);
          else resolve(result);
        },
      );
    });
  }

  static async Delete(id) {
    return new Promise((resolve, reject) => {
      connection.query(
        "DELETE FROM mahasiswa WHERE id_mahasiswa=" + id,
        (err, result) => {
          if (err) reject(err);
          else resolve(result);
        },
      );
    });
  }
}

module.exports = model_mahasiswa;
