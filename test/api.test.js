const expect = require("chai").expect;
const sinon = require("sinon");
const fs = require("fs");

const busboyPath = require.resolve("busboy");
require.cache[busboyPath] = {
  id: busboyPath,
  filename: busboyPath,
  loaded: true,
  exports: function FakeBusboy() {
    this._events = {};
  },
};



require.cache[busboyPath].exports.prototype.on = function (ev, cb) {
  this._events[ev] = cb;
  return this;
};
require.cache[busboyPath].exports.prototype.pipe = function () {
  return this;
};

const handlers = require("../handlers");

describe("API tests (simple)", function () {
  let sandbox;
  beforeEach(() => (sandbox = sinon.createSandbox()));
  afterEach(() => sandbox.restore());

  it("uploadImage -> returns ok and filename", function (done) {
    const req = {
      headers: { "content-type": "multipart/form-data" },
      pipe: null,
    };
    const res = { writeHead: sandbox.spy(), end: sandbox.spy() };

    req.pipe = function (bb) {
      if (bb._events.file) bb._events.file("f", { pipe() {} }, "pic.png");
      if (bb._events.finish) setImmediate(bb._events.finish);
    };

    handlers.uploadImage(req, res);

    setImmediate(() => {
      expect(res.writeHead.called).to.be.true;
      const out = JSON.parse(res.end.firstCall.args[0]);
      expect(out.ok).to.equal(true);
      expect(out.fileName).to.be.a("string");
      done();
    });
  });

  it("uploadImage -> busboy error => 500", function (done) {
    const req = {
      headers: { "content-type": "multipart/form-data" },
      pipe: null,
    };
    const res = { writeHead: sandbox.spy(), end: sandbox.spy() };

    req.pipe = function (bb) {
      if (bb._events.error)
        setImmediate(() => bb._events.error(new Error("boom")));
    };

    handlers.uploadImage(req, res);

    setImmediate(() => {
      expect(res.writeHead.calledWith(500)).to.be.true;
      const out = JSON.parse(res.end.firstCall.args[0]);
      expect(out.ok).to.equal(false);
      expect(out.error).to.match(/boom/);
      done();
    });
  });

  it("uploadImage -> no extension in original name -> .png default", function (done) {
    const req = {
      headers: { "content-type": "multipart/form-data" },
      pipe: null,
    };
    const res = { writeHead: sandbox.spy(), end: sandbox.spy() };

    req.pipe = function (bb) {
      if (bb._events.file) bb._events.file("f", { pipe() {} }, "noext"); 
      if (bb._events.finish) setImmediate(bb._events.finish);
    };

    handlers.uploadImage(req, res);

    setImmediate(() => {
      const out = JSON.parse(res.end.firstCall.args[0]);
      expect(out.fileName.endsWith(".png")).to.be.true;
      done();
    });
  });

  it("downloadImage -> 200 sets Content-Type and pipes stream", function (done) {
    const req = { url: "/img.png" };
    const res = { writeHead: sandbox.spy(), end: sandbox.spy() };

    sandbox.stub(fs, "stat").callsArgWithAsync(1, null, { isFile: () => true });
    const fakeStream = { pipe: sandbox.spy() };
    sandbox.stub(fs, "createReadStream").returns(fakeStream);

    handlers.downloadImage(req, res, "img.png");

    setImmediate(() => {
      expect(res.writeHead.calledWith(200)).to.be.true;
      const headers = res.writeHead.firstCall.args[1];
      expect(headers["Content-Type"]).to.equal("image/png");
      expect(fakeStream.pipe.calledWith(res)).to.be.true;
      done();
    });
  });

  it("downloadImage -> 404 when missing", function (done) {
    const req = { url: "/nope.png" };
    const res = { writeHead: sandbox.spy(), end: sandbox.spy() };

    sandbox.stub(fs, "stat").callsArgWithAsync(1, new Error("no"));

    handlers.downloadImage(req, res, "nope.png");

    setImmediate(() => {
      expect(res.writeHead.calledWith(404)).to.be.true;
      done();
    });
  });
});
