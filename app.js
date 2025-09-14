import { readFile, unlink, writeFile } from "fs/promises";
import { createServer } from "http";
import path from "path";
import crypto from "crypto";

const PORT = 3001;
const FILE_PATH = path.join("data", "links.json");

const getLinks = async () => {
  try {
    const data = await readFile(FILE_PATH, "utf-8");
    return data ? JSON.parse(data) : {};
  } catch (error) {
    if (error.code === "ENOENT") {
      await writeFile(FILE_PATH, JSON.stringify({}));
      return {};
    }
    throw error;
  }
};

const saveLinks = async (links) => {
  await writeFile(FILE_PATH, JSON.stringify(links));
};

const server = createServer(async (req, res) => {
  if (req.method === "GET") {
    if (req.url === "/") {
      try {
        const data = await readFile(path.join("public", "index.html"));
        res.writeHead(200, { "Content-Type": "text/html" });
        res.end(data);
      } catch (error) {
        res.writeHead(404, { "Content-Type": "text/plain" });
        res.end("404: Page Not Found");
      }
    } else if (req.url === "/styles.css") {
      try {
        const data = await readFile(path.join("public", "styles.css"));
        res.writeHead(200, { "Content-Type": "text/css" });
        res.end(data);
      } catch (error) {
        res.writeHead(404, { "Content-Type": "text/plain" });
        res.end("404: Page Not Found");
      }
    } else if (req.url === "/links") {
      try {
        const links = await getLinks();
        res.writeHead(200, { "Content-Type": "application/json" });
        return res.end(JSON.stringify(links));
      } catch (error) {
        res.writeHead(404, { "Content-Type": "text/plain" });
        return res.end("404: Page Not Found");
      }
    } else if (req.url === "/clear") {
      try {
        await unlink(FILE_PATH);
        res.writeHead(200, { "Content-Type": "text/plain" });
        return res.end("Links cleared");
      } catch (error) {
        res.writeHead(400, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({ message: `${error.message}` }));
      }
    } else {
      const links = await getLinks();
      const shortCode = req.url.slice(1);
      if (links[shortCode]) {
        res.writeHead("302", { location: links[shortCode] });
        return res.end();
      }
      res.writeHead("404", { "Content-Type": "text/plain" });
      return res.end("404: ShortCode Not Found");
    }
  }
  if (req.method === "POST" && req.url === "/shortenURL") {
    const links = await getLinks();
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
    });
    req.on("end", async () => {
      const { url, shortCode } = JSON.parse(body);

      if (!url) {
        res.writeHead(400, { "Content-Type": "text/plain" });
        return res.end("URL is required");
      }

      const finalShortCode = shortCode || crypto.randomBytes(4).toString("hex");
      if (links[finalShortCode]) {
        res.writeHead(400, { "Content-Type": "text/plain" });
        return res.end("ShortCode Exists, Please use a new ShortCode");
      }

      links[finalShortCode] = url;
      await saveLinks(links);

      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ success: true, "short-code": finalShortCode }));
    });
  }
});

server.listen(PORT, () => {
  console.log(`Server Running on http://localhost:${PORT}`);
});
