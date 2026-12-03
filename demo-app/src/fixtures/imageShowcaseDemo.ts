import { VizHubRuntimeFixture } from "./types";

export const imageShowcaseDemo: VizHubRuntimeFixture = {
  id: "imageShowcaseDemo",
  label: "Image Showcase Demo (v2)",
  status: "working",
  files: {
    "index.html": `<!DOCTYPE html>
<html>
  <head>
    <title>Image Showcase</title>
    <link rel="stylesheet" href="styles.css" />
  </head>
  <body>
    <div class="container">
      <h1>Image Support Showcase</h1>
      <p>This demo showcases image support across VizHub Runtime.</p>
      
      <div class="image-grid">
        <div class="image-item">
          <h3>JPEG Image</h3>
          <img src="favicon-tiny.jpg" class="demo-image" alt="Tiny favicon" />
        </div>
        
        <div class="image-item">
          <h3>PNG Image</h3>
          <img src="test-icon.png" class="demo-image" alt="Test icon" />
        </div>
        
        <div class="image-item">
          <h3>SVG Image</h3>
          <img src="icon.svg" class="demo-image" alt="SVG icon" />
        </div>
      </div>
      
      <div class="info-panel">
        <h3>How it works:</h3>
        <ul>
          <li>Images are automatically detected by file extension</li>
          <li>Base64 content is converted to data URLs</li>
          <li>Works across all runtime versions (V1-V4)</li>
          <li>Supports: JPG, PNG, GIF, SVG, WebP, BMP formats</li>
        </ul>
      </div>
    </div>
    <script type="module" src="index.js"></script>
  </body>
</html>`,
    "styles.css": `body,
html {
  height: 100%;
  margin: 0;
  padding: 0;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.container {
  min-height: 100vh;
  padding: 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  color: white;
}

h1 {
  font-size: 2.5rem;
  margin-bottom: 0.5rem;
  text-align: center;
  text-shadow: 2px 2px 4px rgba(0,0,0,0.3);
}

.container > p {
  font-size: 1.2rem;
  margin-bottom: 2rem;
  text-align: center;
  opacity: 0.9;
}

.image-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 2rem;
  max-width: 900px;
  width: 100%;
  margin-bottom: 2rem;
}

.image-item {
  background: rgba(255, 255, 255, 0.1);
  padding: 1.5rem;
  border-radius: 12px;
  text-align: center;
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.image-item h3 {
  margin-top: 0;
  margin-bottom: 1rem;
  font-size: 1.3rem;
}

.demo-image {
  max-width: 100%;
  max-height: 120px;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.2);
  transition: transform 0.3s ease;
}

.demo-image:hover {
  transform: scale(1.1);
}

.info-panel {
  background: rgba(255, 255, 255, 0.1);
  padding: 1.5rem;
  border-radius: 12px;
  max-width: 600px;
  width: 100%;
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.info-panel h3 {
  margin-top: 0;
  margin-bottom: 1rem;
  font-size: 1.3rem;
}

.info-panel ul {
  margin: 0;
  padding-left: 1.2rem;
}

.info-panel li {
  margin-bottom: 0.5rem;
  line-height: 1.5;
}`,
    "index.js": `console.log("Image showcase demo loaded!");

// Add some interactive behavior
document.addEventListener('DOMContentLoaded', () => {
  const images = document.querySelectorAll('.demo-image');
  
  images.forEach(img => {
    img.addEventListener('click', () => {
      console.log('Clicked image:', img.alt);
      
      // Create a flash effect
      img.style.filter = 'brightness(1.5)';
      setTimeout(() => {
        img.style.filter = 'brightness(1)';
      }, 200);
    });
  });
  
  console.log('Interactive image showcase ready!');
});`,
    "favicon-tiny.jpg":
      "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAoHBwgHBgoICAgLCgoLDhgQDg0NDh0VFhEYIx8lJCIfIiEmKzcvJik0KSEiMEExNDk7Pj4+JS5ESUM8SDc9Pjv/2wBDAQoLCw4NDhwQEBw7KCIoOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozv/wAARCAAwADADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwC9RRWxoOgtrDu7yGKCIgMwXJY+g7dPyyOK+Op05VJKMVqfZVKkacXKT0MeivTrPTbKwAFrbRxnBG4DLEZzgk8mn3Vla3qbLm3jlGCBuXJGeuD2/CvV/sqXL8Wv9f1seV/aseb4dP6/rc8uoroPEPhwaahu7Zi1uz4KEEmPPTnuM8c+3WufrzKtKdKXLPc9SlVhVjzw2CvTtNsxYadBagAGNAGwSQW6k8++a8xr1GyulvbKG5TAEqBsBs4PcZ9jxXp5Vy80u/8AX/APLzXm5Y9v6/4JPRRRXuHhDJYknheGRdySKVYZxkHg15dcQNbXMsDkFonKMR0yDivUndY0Z3YKqjLMTgAeteX3c/2q8muNu3zZGfbnOMnOK8bNeW0e+p7WU815dtCGug8OeIV00NbXZka3YgoRz5Zzzx6d+PTpzXP0V5NKrKlPnjuevVpRqw5J7HqsUsc8YkhkWRG6MjAg/jSu6xozuwVVGWYnAA9a8tguJ7Zy8E0kTEYLRsVOPTinT3dzdbftFxLNt+75jlsfTNet/aq5fh19TyP7JfN8WnodH4j8RxzwvY2LsQWxLKpG1h6D1Hvx07g1y1FFeVWrTrT5pHq0KEKMOWJ//9k=",
    "test-icon.png":
      "iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAABXElEQVR4nO2ayw3CMBBEJxQCZdAL1EcvUAaVwIkL8mc/M16BMudkeQ8l3rWc7Xi5v/DDOVQDZLMLVOe/BZ638yqOYUYcXYHPTdUSM46mwPfFVRIWjqbA6fqYFlOn9Xstru4jVClhhQcmL3GFhAceMCyjKyW88ICxD6yQiMADjkamlIjCA85OrJDIwAOBUYIpkYUHgrMQQ4IBDySGuYwECx5ITqMRCSY8QBinPRJseIC0H7BIKOAB4oZmJKGCB8g7MuvjxIIHBFvKGRwTHhDtiXuQbHhAJOBZhbKhC0T6QCZUAesLy5SgCYzglRIUAcs/r5JIC3jWeYVESiDSpNgSYYFMh2VKhAQY4wFLwi3AnG0YEi4BxWCWlTALKKfKjIRJQD0S9+pZJKYCK+BHdWcS7hMaFfyofuqEZlZcEY+E6YSmV1QZq4TphGY1vIdjekJTBW/l2PZvJYqzC1TnDbvl3Veym7W+AAAAAElFTkSuQmCC",
    "icon.svg":
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="#4285f4"/><circle cx="50" cy="50" r="20" fill="white"/></svg>',
  },
};
