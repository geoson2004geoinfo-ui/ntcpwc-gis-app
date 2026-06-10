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

type FeatureType =
  | "Point"
  | "Polyline"
  | "Polygon";

function MapClickHandler({
  featureType,
  onFeatureCreated,
  geometryEditFeature,
  onGeometryUpdated
}: {
  featureType: FeatureType;
  onFeatureCreated: () => void;
  geometryEditFeature: Feature | null;
  onGeometryUpdated: () => void;
}) {
  const [linePoints, setLinePoints] =
    useState<[number, number][]>([]);

  const [polygonPoints, setPolygonPoints] =
    useState<[number, number][]>([]);

  useMapEvents({
    async click(event) {
      const { lat, lng } = event.latlng;

      if (geometryEditFeature) {
        const geometry = JSON.stringify({
          type: "Point",
          coordinates: [lng, lat]
        });

        await updateGeometry(
          geometryEditFeature.id,
          geometry
        );

        alert(
          "Geometry updated successfully"
        );

        onGeometryUpdated();

        return;
      }

      if (featureType === "Point") {
        const name =
          prompt("Enter Feature Name") || "";

        if (!name) return;

        const description =
          prompt("Enter Description") || "";

        const geometry = JSON.stringify({
          type: "Point",
          coordinates: [lng, lat]
        });

        await createFeature(
          name,
          description,
          "Point",
          geometry
        );

        onFeatureCreated();
      }

      if (featureType === "Polyline") {
        setLinePoints((prev) => [
          ...prev,
          [lat, lng]
        ]);
      }

      if (featureType === "Polygon") {
        setPolygonPoints((prev) => [
          ...prev,
          [lat, lng]
        ]);
      }
    },

    async dblclick() {
      if (
        featureType === "Polyline" &&
        linePoints.length >= 2
      ) {
        const name =
          prompt("Enter Line Name") || "";

        if (!name) return;

        const description =
          prompt("Enter Description") || "";

        const coordinates =
          linePoints.map((point) => [
            point[1],
            point[0]
          ]);

        const geometry = JSON.stringify({
          type: "LineString",
          coordinates
        });

        await createFeature(
          name,
          description,
          "Polyline",
          geometry
        );

        setLinePoints([]);

        onFeatureCreated();
      }

      if (
        featureType === "Polygon" &&
        polygonPoints.length >= 3
      ) {
        const name =
          prompt("Enter Polygon Name") || "";

        if (!name) return;

        const description =
          prompt("Enter Description") || "";

        const coordinates =
          polygonPoints.map((point) => [
            point[1],
            point[0]
          ]);

        coordinates.push(
          coordinates[0]
        );

        const geometry = JSON.stringify({
          type: "Polygon",
          coordinates: [coordinates]
        });

        await createFeature(
          name,
          description,
          "Polygon",
          geometry
        );

        setPolygonPoints([]);

        onFeatureCreated();
      }
    }
  });

  return (
    <>
      {linePoints.length > 1 && (
        <Polyline positions={linePoints} />
      )}

      {polygonPoints.length > 2 && (
        <Polygon positions={polygonPoints} />
      )}
    </>
  );
}

function MapView() {
  const [features, setFeatures] =
    useState<Feature[]>([]);

  const [featureType, setFeatureType] =
    useState<FeatureType>("Point");

  const [geometryEditFeature, setGeometryEditFeature] =
    useState<Feature | null>(null);

  const loadFeatures = async () => {
    const data = await getFeatures();
    setFeatures(data);
  };

  const handleDelete = async (
    id: number
  ) => {
    const confirmed =
      window.confirm(
        "Delete this feature?"
      );

    if (!confirmed) return;

    await deleteFeature(id);

    loadFeatures();
  };

  const handleEdit = async (
    feature: Feature
  ) => {
    const newName =
      prompt(
        "Edit Name",
        feature.name
      ) || feature.name;

    const newDescription =
      prompt(
        "Edit Description",
        feature.description
      ) || feature.description;

    await updateFeature(
      feature.id,
      newName,
      newDescription
    );

    loadFeatures();
  };

  const handleGeometryEdit = (
    feature: Feature
  ) => {
    alert(
      "Click a new location on the map"
    );

    setGeometryEditFeature(feature);
  };

  const handleGeometryUpdated = () => {
    setGeometryEditFeature(null);
    loadFeatures();
  };

  useEffect(() => {
    loadFeatures();
  }, []);

  return (
    <div>
      <div
        style={{
          padding: "10px",
          background: "#f0f0f0",
          borderBottom:
            "1px solid #ccc"
        }}
      >
        <strong>
          Feature Type:
        </strong>

        <select
          value={featureType}
          onChange={(e) =>
            setFeatureType(
              e.target.value as FeatureType
            )
          }
          style={{
            marginLeft: "10px"
          }}
        >
          <option value="Point">
            Point
          </option>

          <option value="Polyline">
            Polyline
          </option>

          <option value="Polygon">
            Polygon
          </option>
        </select>
      </div>

      <MapContainer
        center={[20.5937, 78.9629]}
        zoom={5}
        doubleClickZoom={false}
        style={{
          height: "85vh",
          width: "100%"
        }}
      >
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapClickHandler
          featureType={featureType}
          onFeatureCreated={
            loadFeatures
          }
          geometryEditFeature={
            geometryEditFeature
          }
          onGeometryUpdated={
            handleGeometryUpdated
          }
        />

        {features.map((feature) => {
          const geo = JSON.parse(
            feature.geometry
          );

          if (
            geo.type === "Point"
          ) {
            return (
              <Marker
                key={feature.id}
                position={[
                  geo.coordinates[1],
                  geo.coordinates[0]
                ]}
              >
                <Popup>
                  <b>
                    {feature.name}
                  </b>

                  <br />

                  {
                    feature.description
                  }

                  <br />
                  <br />

                  <button
                    onClick={() =>
                      handleEdit(
                        feature
                      )
                    }
                  >
                    Edit
                  </button>

                  {" "}

                  <button
                    onClick={() =>
                      handleGeometryEdit(
                        feature
                      )
                    }
                  >
                    Edit Geometry
                  </button>

                  {" "}

                  <button
                    onClick={() =>
                      handleDelete(
                        feature.id
                      )
                    }
                  >
                    Delete
                  </button>
                </Popup>
              </Marker>
            );
          }

          if (
            geo.type ===
            "LineString"
          ) {
            return (
              <Polyline
                key={feature.id}
                positions={geo.coordinates.map(
                  (
                    coord: number[]
                  ) => [
                    coord[1],
                    coord[0]
                  ]
                )}
              />
            );
          }

          if (
            geo.type ===
            "Polygon"
          ) {
            return (
              <Polygon
                key={feature.id}
                positions={geo.coordinates[0].map(
                  (
                    coord: number[]
                  ) => [
                    coord[1],
                    coord[0]
                  ]
                )}
              />
            );
          }

          return null;
        })}
      </MapContainer>
    </div>
  );
}

export default MapView;