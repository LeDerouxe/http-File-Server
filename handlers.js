const { v4: uuidV4 } = require("uuid");
const fs = require("fs");
const path = require("path");
const Busboy = require("busboy");

const UPLOAD_DIR = path.join(__dirname, "uploads");

if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

function uploadImage(req, res) {
    const busboy = new Busboy({ headers: req.headers });
    let fileName = null;

    busboy.on("file", (_, file, originalName) => {
        const fileExtension = path.extname(originalName) || ".png";
        fileName = `${uuidV4()}${fileExtension}`;
        const savePath = path.join(UPLOAD_DIR, fileName);

        file.pipe(fs.createWriteStream(savePath));
    });

    busboy.on("finish", () => {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: true, fileName }));
    });

    busboy.on("error", (err) => {
        res.writeHead(500, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: false, error: err.message }));
    });

    req.pipe(busboy);
}


function downloadImage(req, res, fileName) {
    const filePath = path.join(UPLOAD_DIR, fileName);

    fs.stat(filePath, (err, stats) => {
        if (err || !stats.isFile()) {
            res.writeHead(404, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({ ok: false, error: "File not found" }));
        }

        const stream = fs.createReadStream(filePath);
        res.writeHead(200, { "Content-Type": "image/png" });
        stream.pipe(res);
    });
}

module.exports = {
    uploadImage,
    downloadImage,
};
