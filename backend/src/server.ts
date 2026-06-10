import express from "express";
import cors from "cors";
import pool from "./config/db";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", async (_req, res) => {
  try {
    const result = await pool.query(
      "SELECT PostGIS_Version() AS postgis_version"
    );

    res.json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).send("Database Error");
  }
});

app.get("/features", async (_req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        id,
        name,
        feature_type,
        description,
        ST_AsGeoJSON(geom) AS geometry
      FROM features
    `);

    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).send("Error fetching features");
  }
});

app.post("/features", async (req, res) => {
  try {
    const {
      name,
      description,
      featureType,
      geometry
    } = req.body;

    const result = await pool.query(
      `
      INSERT INTO features
      (
        name,
        feature_type,
        description,
        geom
      )
      VALUES
      (
        $1,
        $2,
        $3,
        ST_SetSRID(
          ST_GeomFromGeoJSON($4),
          4326
        )
      )
      RETURNING *
      `,
      [
        name,
        featureType,
        description,
        geometry
      ]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).send("Error creating feature");
  }
});

app.put(
  "/features/:id",
  async (req, res) => {
    try {
      const { id } = req.params;

      const {
        name,
        description
      } = req.body;

      await pool.query(
        `
        UPDATE features
        SET
          name = $1,
          description = $2
        WHERE id = $3
        `,
        [
          name,
          description,
          id
        ]
      );

      res.json({
        message:
          "Feature updated successfully"
      });
    } catch (error) {
      console.error(error);
      res.status(500).send(
        "Error updating feature"
      );
    }
  }
);

app.put(
  "/features/:id/geometry",
  async (req, res) => {
    try {
      const { id } = req.params;

      const { geometry } = req.body;

      await pool.query(
        `
        UPDATE features
        SET geom =
          ST_SetSRID(
            ST_GeomFromGeoJSON($1),
            4326
          )
        WHERE id = $2
        `,
        [
          geometry,
          id
        ]
      );

      res.json({
        message:
          "Geometry updated successfully"
      });
    } catch (error) {
      console.error(error);
      res.status(500).send(
        "Error updating geometry"
      );
    }
  }
);

app.delete(
  "/features/:id",
  async (req, res) => {
    try {
      const { id } = req.params;

      await pool.query(
        `
        DELETE FROM features
        WHERE id = $1
        `,
        [id]
      );

      res.json({
        message:
          "Feature deleted successfully"
      });
    } catch (error) {
      console.error(error);
      res.status(500).send(
        "Error deleting feature"
      );
    }
  }
);

const PORT = 5000;

app.listen(PORT, () => {
  console.log(
    `Server running on port ${PORT}`
  );
});