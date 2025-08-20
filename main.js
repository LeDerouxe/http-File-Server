const http = require("http");
const { uploadImage, sendImage } = require("./handlers");

const PORT = 3001;

http
  .createServer((req, res) => {
    const { url: reqURL, method } = req;
    const url = new URL(reqURL, "http://localhost");

    if (url.pathname !== "/") {
      if (method === "GET") {
        sendImage(req, res, url.pathname.slice(1));
      } else {
        res.writeHead(405, { "Content-Type": "text/plain" });
        res.end("Method is not allowed.");
      }
      return;
    }

    if (method === "POST") {
      uploadImage(req, res);
    } else {
      res.writeHead(405, { "Content-Type": "text/plain" });
      res.end("Method is not allowed.");
    }
  })
  .listen(PORT, () => {
    console.log(`File server running on port ${PORT}`);
  });
