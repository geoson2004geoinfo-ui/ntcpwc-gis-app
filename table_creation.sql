CREATE TABLE features (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100),
    feature_type VARCHAR(50),
    description TEXT,
    geom GEOMETRY(Geometry, 4326)
);