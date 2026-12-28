import { createServer } from "node:http";

type CapturedEmail = {
  to: string;
  subject: string;
  text: string;
  html: string;
  receivedAt: string;
};

const messages: CapturedEmail[] = [];
const port = Number(process.env.E2E_EMAIL_PORT ?? 4010);

const server = createServer((request, response) => {
  if (request.method === "GET" && request.url === "/messages") {
    response.writeHead(200, { "content-type": "application/json" });
    response.end(JSON.stringify(messages));
    return;
  }
  if (request.method === "DELETE" && request.url === "/messages") {
    messages.length = 0;
    response.writeHead(204);
    response.end();
    return;
  }
  if (request.method === "POST" && request.url === "/v3/smtp/email") {
    let body = "";
    request.on("data", (chunk) => {
      body += chunk;
    });
    request.on("end", () => {
      try {
        const data = JSON.parse(body) as {
          to?: { email?: string }[];
          subject?: string;
          textContent?: string;
          htmlContent?: string;
        };
        messages.push({
          to: data.to?.[0]?.email ?? "",
          subject: data.subject ?? "",
          text: data.textContent ?? "",
          html: data.htmlContent ?? "",
          receivedAt: new Date().toISOString(),
        });
        response.writeHead(201, { "content-type": "application/json" });
        response.end(JSON.stringify({ messageId: "e2e-captured" }));
      } catch {
        response.writeHead(400, { "content-type": "application/json" });
        response.end(JSON.stringify({ message: "JSON inválido" }));
      }
    });
    return;
  }
  response.writeHead(404);
  response.end();
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Servidor de email E2E em http://127.0.0.1:${port}`);
});
