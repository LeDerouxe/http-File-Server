const expect = require("chai").expect;
const sinon = require("sinon");
const fs = require("fs");
const http = require("http");
const { downloadImage } = require("../handlers");

describe("Unit tests (simple)", function () {
  let sandbox, req, res;
  beforeEach(() => {
    sandbox = sinon.createSandbox();
    req = new http.IncomingMessage();
    res = new http.ServerResponse(req);
    sandbox.stub(res, "writeHead"); //from res, pick writeHead
    sandbox.stub(res, "end");
  });
  afterEach(() => sandbox.restore());

  it("downloadImage -> 404 when fs.stat errors", function (done) {
    sandbox.stub(fs, "stat").callsArgWithAsync(1, new Error("no"));
    /* sample of usin stub(fs, "stat")
    // code under test
fs.stat("myfile.txt", (err, stats) => {
  if (err) {
    console.log("File missing");
  } else if (stats.isFile()) {
    console.log("It's a file!");
  }
});

// test
sandbox.stub(fs, "stat").callsArgWithAsync(1, null, { isFile: () => true });
// → Simulates: no error, and the path is a file
    */
    downloadImage(req, res, "missing.png");
    setImmediate(() => {
      expect(res.writeHead.calledWith(404)).to.be.true;
      const j = JSON.parse(res.end.firstCall.args[0]);
      expect(j.ok).to.equal(false);
      done();
    });
  });

  it("downloadImage -> 404 when not a file (stats.isFile false)", function (done) {
    sandbox
      .stub(fs, "stat")
      .callsArgWithAsync(1, null, { isFile: () => false });
    downloadImage(req, res, "notafile.png");
    setImmediate(() => {
      expect(res.writeHead.calledWith(404)).to.be.true;
      done();
    });
  });

  it("downloadImage -> createReadStream and pipe when file exists", function (done) {
    sandbox.stub(fs, "stat").callsArgWithAsync(1, null, { isFile: () => true });
    const fakeStream = { pipe: sandbox.spy() };
    sandbox.stub(fs, "createReadStream").returns(fakeStream);

    downloadImage(req, res, "present.png");
    setImmediate(() => {
      expect(res.writeHead.calledWith(200)).to.be.true;
      expect(fakeStream.pipe.calledOnce).to.be.true;
      expect(fakeStream.pipe.calledWith(res)).to.be.true;
      done();
    });
  });
});
