const API_URL = "http://localhost:3001";

async function parseEnvelope(response) {
  const payload = await response.json();

  if (!payload.ok) {
    throw new Error(payload.error?.message || "API request failed");
  }

  return payload.data;
}

export async function listTrafficLights() {
  const response = await fetch(`${API_URL}?action=list`);
  const data = await parseEnvelope(response);
  return data.trafficLights;
}

export async function updateTrafficLightState(id, currentSignal) {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "text/plain;charset=utf-8",
    },
    body: JSON.stringify({
      action: "updateState",
      id,
      currentSignal,
    }),
  });

  const data = await parseEnvelope(response);
  return data.trafficLight;
}