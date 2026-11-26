// Подключается через node --require до старта сервера.
// Next подставляет адрес сокета в X-Forwarded-For только если заголовка ещё нет,
// поэтому присланный клиентом заголовок нужно снять заранее.
// TRUST_PROXY=1 — заголовок выставил свой прокси, последнее значение в нём и есть клиент.
const http = require("http");

const emit = http.Server.prototype.emit;

http.Server.prototype.emit = function (event, request, ...rest) {
  if (event === "request" && process.env.TRUST_PROXY !== "1" && request?.headers) {
    delete request.headers["x-forwarded-for"];
    delete request.headers["x-forwarded-proto"];
    delete request.headers["x-real-ip"];
  }
  return emit.call(this, event, request, ...rest);
};
