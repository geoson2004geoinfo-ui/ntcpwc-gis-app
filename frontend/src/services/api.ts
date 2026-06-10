const API_URL = "http://localhost:5000";

export async function getFeatures() {
  const response = await fetch(
    `${API_URL}/features`
  );

  return response.json();
}

export async function createFeature(
  name: string,
  description: string,
  featureType: string,
  geometry: string
) {
  const response = await fetch(
    `${API_URL}/features`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        name,
        description,
        featureType,
        geometry
      })
    }
  );

  return response.json();
}

export async function updateFeature(
  id: number,
  name: string,
  description: string
) {
  const response = await fetch(
    `${API_URL}/features/${id}`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        name,
        description
      })
    }
  );

  return response.json();
}

export async function updateGeometry(
  id: number,
  geometry: string
) {
  const response = await fetch(
    `${API_URL}/features/${id}/geometry`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        geometry
      })
    }
  );

  return response.json();
}

export async function deleteFeature(
  id: number
) {
  const response = await fetch(
    `${API_URL}/features/${id}`,
    {
      method: "DELETE"
    }
  );

  return response.json();
}