const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = 3001;
const DB_PATH = path.join(__dirname, "db.json");
const ALLOWED_SIGNALS = ["red", "yellow", "green"];

function readDb() {
  if (!fs.existsSync(DB_PATH)) {
    const initial = { trafficLights: [{ id: "main", currentSignal: "red" }] };
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2));
  }
  return JSON.parse(fs.readFileSync(DB_PATH, "utf8"));
}

function writeDb(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

function send(res, payload) {
  res.writeHead(200, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  });
  res.end(JSON.stringify(payload));
}

const ok = (data) => ({ ok: true, data, error: null });
const fail = (code, message) => ({
  ok: false,
  data: null,
  error: { code, message },
});

function handlePost(body) {
  let command;
  try {
    command = JSON.parse(body || "{}");
  } catch {
    return fail("bad_request", "Request body is not valid JSON");
  }

  if (command.action !== "updateState") {
    return fail("unknown_action", "Unsupported action");
  }
  if (typeof command.id !== "string" || command.id === "") {
    return fail("invalid_id", "id is required");
  }
  if (!ALLOWED_SIGNALS.includes(command.currentSignal)) {
    return fail("invalid_signal", "Unsupported traffic-light signal");
  }

  const db = readDb();
  const record = db.trafficLights.find((item) => item.id === command.id);
  if (!record) {
    return fail("not_found", "Traffic light not found");
  }

  record.currentSignal = command.currentSignal;
  writeDb(db);

  return ok({ trafficLight: { ...record } });
}

const server = http.createServer((req, res) => {
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    });
    res.end();
    return;
  }

  const url = new URL(req.url, `http://localhost:${PORT}`);

  if (req.method === "GET") {
    if (url.searchParams.get("action") !== "list") {
      send(res, fail("unknown_action", "Unsupported action"));
      return;
    }
    try {
      send(res, ok({ trafficLights: readDb().trafficLights }));
    } catch (error) {
      send(res, fail("storage_error", error.message));
    }
    return;
  }

  if (req.method === "POST") {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      try {
        send(res, handlePost(body));
      } catch (error) {
        send(res, fail("storage_error", error.message));
      }
    });
    return;
  }

  send(res, fail("unknown_action", "Unsupported method"));
});

server.listen(PORT, () => {
  console.log(`API: http://localhost:${PORT}`);
});