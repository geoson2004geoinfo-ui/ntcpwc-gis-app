import { useEffect, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  Polygon,
  useMapEvents
} from "react-leaflet";

import "leaflet/dist/leaflet.css";

import {
  getFeatures,
  createFeature,
  deleteFeature,
  updateFeature,
  updateGeometry
} from "../services/api";

interface Feature {
  id: number;
  name: string;
  feature_type: string;
  description: string;
  geometry: string;
}

type FeatureType = "Point" | "Polyline" | "Polygon";

/* ================= MAP CLICK HANDLER ================= */
function MapClickHandler({
  featureType,
  onFeatureCreated,
  geometryEditFeature,
  onGeometryUpdated
}: any) {
  const [linePoints, setLinePoints] = useState<[number, number][]>([]);
  const [polygonPoints, setPolygonPoints] = useState<[number, number][]>([]);
  const [editLinePoints, setEditLinePoints] = useState<[number, number][]>([]);
  const [editPolygonPoints, setEditPolygonPoints] = useState<[number, number][]>([]);

  useMapEvents({
    async click(event) {
      const { lat, lng } = event.latlng;

      /* ================= EDIT MODE ================= */
      if (geometryEditFeature) {
        const geo = JSON.parse(geometryEditFeature.geometry);

        if (geo.type === "Point") {
          const geometry = JSON.stringify({
            type: "Point",
            coordinates: [lng, lat]
          });

          await updateGeometry(geometryEditFeature.id, geometry);
          alert("Point updated");
          onGeometryUpdated();
          return;
        }

        if (geo.type === "LineString") {
          setEditLinePoints((prev) => [...prev, [lat, lng]]);
          return;
        }

        if (geo.type === "Polygon") {
          setEditPolygonPoints((prev) => [...prev, [lat, lng]]);
          return;
        }

        return;
      }

      /* ================= CREATE MODE ================= */
      if (featureType === "Point") {
        const name = prompt("Enter Feature Name") || "";
        if (!name) return;

        const description = prompt("Enter Description") || "";

        const geometry = JSON.stringify({
          type: "Point",
          coordinates: [lng, lat]
        });

        await createFeature(name, description, "Point", geometry);
        onFeatureCreated();
      }

      if (featureType === "Polyline") {
        setLinePoints((prev) => [...prev, [lat, lng]]);
      }

      if (featureType === "Polygon") {
        setPolygonPoints((prev) => [...prev, [lat, lng]]);
      }
    },

    async dblclick() {
      /* ================= EDIT SAVE ================= */
      if (geometryEditFeature) {
        const geo = JSON.parse(geometryEditFeature.geometry);

        if (geo.type === "LineString" && editLinePoints.length >= 2) {
          const geometry = JSON.stringify({
            type: "LineString",
            coordinates: editLinePoints.map(p => [p[1], p[0]])
          });

          await updateGeometry(geometryEditFeature.id, geometry);

          setEditLinePoints([]);
          setEditPolygonPoints([]);

          alert("Line updated");
          onGeometryUpdated();
          return;
        }

        if (geo.type === "Polygon" && editPolygonPoints.length >= 3) {
          const coordinates = editPolygonPoints.map(p => [p[1], p[0]]);
          coordinates.push(coordinates[0]);

          const geometry = JSON.stringify({
            type: "Polygon",
            coordinates: [coordinates]
          });

          await updateGeometry(geometryEditFeature.id, geometry);

          setEditLinePoints([]);
          setEditPolygonPoints([]);

          alert("Polygon updated");
          onGeometryUpdated();
          return;
        }
      }

      /* ================= CREATE SAVE ================= */
      if (featureType === "Polyline" && linePoints.length >= 2) {
        const name = prompt("Enter Line Name") || "";
        if (!name) return;

        const description = prompt("Enter Description") || "";

        const geometry = JSON.stringify({
          type: "LineString",
          coordinates: linePoints.map(p => [p[1], p[0]])
        });

        await createFeature(name, description, "Polyline", geometry);

        setLinePoints([]);
        onFeatureCreated();
      }

      if (featureType === "Polygon" && polygonPoints.length >= 3) {
        const name = prompt("Enter Polygon Name") || "";
        if (!name) return;

        const description = prompt("Enter Description") || "";

        const coordinates = polygonPoints.map(p => [p[1], p[0]]);
        coordinates.push(coordinates[0]);

        const geometry = JSON.stringify({
          type: "Polygon",
          coordinates: [coordinates]
        });

        await createFeature(name, description, "Polygon", geometry);

        setPolygonPoints([]);
        onFeatureCreated();
      }
    }
  });

  return (
    <>
      {linePoints.length > 1 && <Polyline positions={linePoints} />}
      {polygonPoints.length > 2 && <Polygon positions={polygonPoints} />}
      {editLinePoints.length > 1 && <Polyline positions={editLinePoints} />}
      {editPolygonPoints.length > 2 && <Polygon positions={editPolygonPoints} />}
    </>
  );
}

/* ================= MAIN MAP ================= */
export default function MapView() {
  const [features, setFeatures] = useState<Feature[]>([]);
  const [featureType, setFeatureType] = useState<FeatureType>("Point");
  const [geometryEditFeature, setGeometryEditFeature] = useState<Feature | null>(null);

  const loadFeatures = async () => {
    const data = await getFeatures();
    setFeatures(data);
  };

  useEffect(() => {
    loadFeatures();
  }, []);

  const handleDelete = async (id: number) => {
    if (!window.confirm("Delete feature?")) return;
    await deleteFeature(id);
    loadFeatures();
  };

  const handleEdit = async (feature: Feature) => {
    const name = prompt("Edit Name", feature.name) || feature.name;
    const description = prompt("Edit Description", feature.description) || feature.description;

    await updateFeature(feature.id, name, description);
    loadFeatures();
  };

  const handleGeometryEdit = (feature: Feature) => {
    setGeometryEditFeature(feature);
  };

  const handleGeometryUpdated = () => {
    setGeometryEditFeature(null);
    loadFeatures();
  };

  return (
    <div>

      {/* TOOLBAR */}
      <div style={{ padding: 10, background: "#f0f0f0" }}>
        <b>Feature Type:</b>

        <select
          value={featureType}
          onChange={(e) => setFeatureType(e.target.value as FeatureType)}
        >
          <option value="Point">Point</option>
          <option value="Polyline">Polyline</option>
          <option value="Polygon">Polygon</option>
        </select>
      </div>

      {/* MAP */}
      <MapContainer
        center={[20.5937, 78.9629]}
        zoom={5}
        doubleClickZoom={false}
        style={{ height: "85vh", width: "100%" }}
      >
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

        <MapClickHandler
          featureType={featureType}
          onFeatureCreated={loadFeatures}
          geometryEditFeature={geometryEditFeature}
          onGeometryUpdated={handleGeometryUpdated}
        />

        {/* FEATURES */}
        {features.map((feature) => {
          const geo = JSON.parse(feature.geometry);

          /* ================= POINT ================= */
          if (geo.type === "Point") {
            return (
              <Marker
                key={feature.id}
                position={[geo.coordinates[1], geo.coordinates[0]]}
              >
                <Popup>
                  <b>{feature.name}</b>
                  <br />
                  {feature.description}
                  <br /><br />

                  <button onClick={() => handleEdit(feature)}>Edit</button>{" "}
                  <button onClick={() => handleGeometryEdit(feature)}>Edit Geometry</button>{" "}
                  <button onClick={() => handleDelete(feature.id)}>Delete</button>
                </Popup>
              </Marker>
            );
          }

          /* ================= LINE (CLICKABLE FIX) ================= */
          if (geo.type === "LineString") {
            return (
              <Polyline
                key={feature.id}
                positions={geo.coordinates.map((c: number[]) => [c[1], c[0]])}
                eventHandlers={{
                  click: () => handleGeometryEdit(feature)
                }}
              >
                <Popup>
                  <b>{feature.name}</b>
                  <br />
                  {feature.description}
                  <br /><br />

                  <button onClick={() => handleEdit(feature)}>Edit</button>{" "}
                  <button onClick={() => handleGeometryEdit(feature)}>Edit Geometry</button>{" "}
                  <button onClick={() => handleDelete(feature.id)}>Delete</button>
                </Popup>
              </Polyline>
            );
          }

          /* ================= POLYGON (CLICKABLE FIX) ================= */
          if (geo.type === "Polygon") {
            return (
              <Polygon
                key={feature.id}
                positions={geo.coordinates[0].map((c: number[]) => [c[1], c[0]])}
                eventHandlers={{
                  click: () => handleGeometryEdit(feature)
                }}
              >
                <Popup>
                  <b>{feature.name}</b>
                  <br />
                  {feature.description}
                  <br /><br />

                  <button onClick={() => handleEdit(feature)}>Edit</button>{" "}
                  <button onClick={() => handleGeometryEdit(feature)}>Edit Geometry</button>{" "}
                  <button onClick={() => handleDelete(feature.id)}>Delete</button>
                </Popup>
              </Polygon>
            );
          }

          return null;
        })}
      </MapContainer>
    </div>
  );
}