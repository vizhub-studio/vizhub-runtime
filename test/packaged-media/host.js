// Disposable, local host. Replies only to this allow-scripts iframe.
const frame = document.querySelector("iframe");
const worker = new Worker(
  new URL("./worker.js", import.meta.url),
  {
    type: "module",
  },
);
const requests = new Map();
worker.addEventListener("message", ({ data }) => {
  if (data.type === "buildResponse")
    requests.get(data.requestId)?.(data);
});
function build(files, routes) {
  return new Promise((resolve, reject) => {
    const id = crypto.randomUUID();
    const timer = setTimeout(() => {
      requests.delete(id);
      reject(new Error("Worker build timeout"));
    }, 20000);
    requests.set(id, ({ buildResult, error }) => {
      clearTimeout(timer);
      requests.delete(id);
      error
        ? reject(new Error(error))
        : resolve(buildResult);
    });
    worker.postMessage({
      type: "buildRequest",
      requestId: id,
      files,
      vizId: "fixture",
      enableSourcemap: false,
      proxyRoutes: routes,
    });
  });
}
function png(color) {
  const c = document.createElement("canvas");
  c.width = c.height = 2;
  const ctx = c.getContext("2d");
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 2, 2);
  return c.toDataURL().split(",")[1];
}
const red = png("red"),
  green = png("lime");
let replies = new Map();
let held = [];
let requestLog = [];
function reply(source, requestId, fields) {
  source.postMessage(
    { type: "proxyResponse", requestId, ...fields },
    "*",
  );
}
window.addEventListener("message", ({ data, source }) => {
  if (
    source !== frame.contentWindow ||
    data?.type !== "proxyRequest"
  )
    return;
  requestLog.push(data.path);
  const entry = replies.get(data.path);
  if (!entry) {
    reply(source, data.requestId, {
      status: 404,
      error: "unknown fixture path",
    });
    return;
  }
  const { delay, base64, ...fields } = entry;
  if (base64)
    fields.bytes = Uint8Array.from(atob(base64), (c) =>
      c.charCodeAt(0),
    ).buffer;
  const send = () => reply(source, data.requestId, fields);
  delay ? held.push(send) : send();
});
window.fixture = {
  requestLog: () => requestLog,
  flush: () => {
    const list = held;
    held = [];
    list.forEach((send) => send());
  },
  async run(version, group, configured, clips) {
    const p = "/assets/" + group + "/";
    const rel = p.slice(1);
    const image = (base64, extra = {}) => ({
      mimeType: "image/png",
      base64,
      ...extra,
    });
    const paths = [
      [p + "a.png", image(red)],
      [rel + "b.png", image(green)],
      [p + "slow.png", image(red, { delay: true })],
      [
        p + "bad.png",
        image(red, { mimeType: "text/plain" }),
      ],
      [
        p + "clip.ogg",
        { mimeType: "audio/ogg", base64: clips.audio },
      ],
      [
        p + "clip.mp4",
        { mimeType: "video/mp4", base64: clips.video },
      ],
    ];
    replies = new Map([
      ...paths,
      [
        "/data/rows.csv",
        { content: "n\n42", mimeType: "text/csv" },
      ],
    ]);
    requestLog = [];
    held = [];
    const markup =
      '<img id="literal" src="' +
      p +
      'a.png"><img id="inline" src="local.png">';
    const done =
      "document.body.dataset.version='" + version + "';";
    const files =
      version === "v3"
        ? {
            "local.png": green,
            "index.js":
              'import local from "./local.png"; export const viz = () => { const img=new Image(); img.id="inline"; img.src=local; document.body.append(img);' +
              done +
              "}",
          }
        : {
            "index.html":
              "<!doctype html><html><head></head><body>" +
              markup +
              (version === "v2"
                ? '<script src="bundle.js"></script>'
                : version === "v4"
                  ? '<script type="module" src="./index.js"></script>'
                  : "<script>" + done + "</script>") +
              "</body></html>",
            "local.png": green,
            ...(version === "v1"
              ? {}
              : { "index.js": done }),
          };
    const routes = configured
      ? [
          {
            paths: paths.map(([path]) => path),
            media: true,
          },
          { paths: ["/data/rows.csv"] },
        ]
      : undefined;
    const result = await build(files, routes);
    if (result.runtimeVersion !== version)
      throw new Error(
        "Unexpected runtime: " + result.runtimeVersion,
      );
    await new Promise((resolve) => {
      frame.addEventListener("load", resolve, {
        once: true,
      });
      frame.srcdoc = result.html;
    });
    return {
      proxy: result.proxyRoutesApplied,
      raster: result.rasterMediaProxyApplied,
    };
  },
};
