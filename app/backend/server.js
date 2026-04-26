import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";

import productsRoutes from "./routes/products.routes.js";
import proposalsRoutes from "./routes/proposals.routes.js";
import dictionariesRoutes from "./routes/dictionaries.routes.js";

const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FRONTEND_DIR = path.join(__dirname, "..", "frontend");

app.use(express.static(FRONTEND_DIR));

app.get("/", (_req, res) => {
  res.sendFile(path.join(FRONTEND_DIR, "index.html"));
});

app.use("/products", productsRoutes);
app.use("/proposals", proposalsRoutes);
app.use("/dictionaries", dictionariesRoutes);

function startServer(basePort) {
  const maxTries = 25;
  let attempt = 0;

  function tryListen(port) {
    const server = app.listen(port, () => {
      console.log(`API running on http://localhost:${port}`);
    });

    server.on("error", (err) => {
      try {
        server.close();
      } catch {
        // ignore
      }

      if (err?.code === "EADDRINUSE") {
        attempt += 1;
        if (attempt >= maxTries) {
          console.error(`No free port found after ${maxTries} attempts (starting at ${basePort}).`);
          process.exit(1);
        }

        const nextPort = Number(port) + 1;
        console.warn(`Port ${port} in use, retrying on ${nextPort}...`);
        tryListen(nextPort);
        return;
      }

      console.error(err);
      process.exit(1);
    });
  }

  tryListen(Number(basePort));
}

const BASE_PORT = process.env.PORT ? Number(process.env.PORT) : 3000;
startServer(BASE_PORT);
