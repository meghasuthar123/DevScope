// index.js
"use strict";
const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");

const execTime = require("./routes/execution-time");
const exceptionThrow = require("./routes/exception-throw");
const pathCount = require("./routes/path-counter");
const functionCycle = require("./routes/funcn-cycle");
const applicationRoutes = require("./routes/application");

const app = express();

// --- CORS: enable for local dev (allow your frontend origin)
// You can set origin to a specific origin for tighter security.
app.use(cors({ origin: "http://localhost:5173" }));
// allow preflight for everything:
app.options("*", cors({ origin: "http://localhost:5173" }));

// --- JSON parser with raw body capture (safe — doesn't consume stream)
app.use(
  express.json({
    verify: (req, res, buf) => {
      try {
        req.rawBody = buf.toString("utf8");
      } catch (e) {
        req.rawBody = "";
      }
    },
    limit: "5mb",
  })
);

// If you still need bodyParser.json for any reason (not necessary usually)
app.use(bodyParser.json());

// --- Routes
app.use("/exec-time", execTime.routes);
app.use("/exception-throw", exceptionThrow.routes);
app.use("/path-counter", pathCount.routes);
app.use("/funcn-cycle", functionCycle.routes);
app.use("/application", applicationRoutes);

app.get("/", (req, res) => {
  res.send("Welcome to the Source M App");
});

// Debug: list routes (optional)
function listRoutes() {
  const routes = [];
  app._router.stack.forEach((mw) => {
    if (mw.route) {
      routes.push(
        `${Object.keys(mw.route.methods).join(",").toUpperCase()} ${
          mw.route.path
        }`
      );
    } else if (mw.name === "router" && mw.handle.stack) {
      mw.handle.stack.forEach((handler) => {
        if (handler.route) {
          routes.push(
            `${Object.keys(handler.route.methods).join(",").toUpperCase()} ${
              handler.route.path
            }`
          );
        }
      });
    }
  });
  console.log("Registered routes:\n" + routes.join("\n"));
}
listRoutes();

// --- Friendly JSON parse error handler that also logs rawBody
app.use((err, req, res, next) => {
  if (err && err.type === "entity.parse.failed") {
    console.error("Bad JSON received. Raw body:", req.rawBody);
    return res.status(400).send("Invalid JSON in request body");
  }

  // fallback for SyntaxError thrown by express.json
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    console.error("SyntaxError JSON parse. Raw body:", req.rawBody);
    return res.status(400).send("Invalid JSON in request body");
  }
  next(err);
});

const PORT = 8080;
app.listen(PORT, () =>
  console.log(`App is listening on url http://localhost:${PORT}`)
);

module.exports = app;
