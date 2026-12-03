import { VizHubRuntimeFixture } from "./types";

export const helloWorldDemoV1: VizHubRuntimeFixture = {
  id: "helloWorldDemoV1",
  label: "Hello World Demo (v1)",
  status: "working",
  files: {
    "index.html": `<!DOCTYPE html>
  <html>
    <head>
      <title>Hello World</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          margin: 0;
          padding: 20px;
          background-color: #f5f5f5;
          color: #333;
          display: flex;
          justify-content: center;
          align-items: center;
          height: 100vh;
          text-align: center;
        }
        .container {
          background-color: white;
          border-radius: 8px;
          box-shadow: 0 4px 8px rgba(0,0,0,0.1);
          padding: 40px;
          max-width: 600px;
        }
        h1 {
          color: #4285f4;
          font-size: 48px;
          margin-bottom: 20px;
        }
        p {
          font-size: 18px;
          line-height: 1.6;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <h1>Hello, World!</h1>
        <p>This is a simple HTML page with no external libraries or frameworks.</p>
        <p>Just pure HTML and CSS to demonstrate the basics.</p>
      </div>
    </body>
  </html>`,
  },
};
