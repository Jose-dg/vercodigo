// Preload para pruebas que importan rutas de Next (next/server necesita el React
// normal, no la condición react-server). Resuelve "server-only" a su módulo vacío,
// igual que hace Next al compilar código de servidor.
const Module = require("node:module");
const empty = require("node:path").join(__dirname, "../../node_modules/server-only/empty.js");
const resolve = Module._resolveFilename;
Module._resolveFilename = function (request, ...rest) {
  return request === "server-only" ? empty : resolve.call(this, request, ...rest);
};
