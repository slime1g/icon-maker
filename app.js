// Mac Icon Maker - clips uploaded images into the macOS squircle icon shape

const canvas = document.getElementById('iconCanvas');
const ctx = canvas.getContext('2d');
const fileInput = document.getElementById('fileInput');
const placeholder = document.getElementById('placeholder');
const iconPreview = document.getElementById('iconPreview');
const uploadBtn = document.getElementById('uploadBtn');
const downloadBtn = document.getElementById('downloadBtn');
const resetBtn = document.getElementById('resetBtn');
const zoomSlider = document.getElementById('zoom');
const offsetXSlider = document.getElementById('offsetX');
const offsetYSlider = document.getElementById('offsetY');
const bgColorInput = document.getElementById('bgColor');
const showShadowCheckbox = document.getElementById('showShadow');
const exportSizeSelect = document.getElementById('exportSize');
const zoomVal = document.getElementById('zoomVal');
const offsetXVal = document.getElementById('offsetXVal');
const offsetYVal = document.getElementById('offsetYVal');

let uploadedImage = null;
let isDragging = false;
let dragStart = { x: 0, y: 0 };
let dragOffset = { x: 0, y: 0 };

// --- macOS Squircle Path ---
// Apple uses a continuous-curvature "superellipse" (squircle) for their icons.
// The canonical icon is 1024x1024 with an inset of about 80px on each side,
// giving a ~864x864 visible shape area centered in the canvas.
// We approximate the squircle with cubic bezier curves.

function drawSquirclePath(ctx, size) {
  // The icon shape sits with some padding inside the 1024 canvas.
  // Apple's template uses roughly 80px inset at 1024 scale.
  const inset = size * (80 / 1024);
  const w = size - inset * 2;
  const r = w * 0.225; // corner radius relative to shape width

  const left = inset;
  const top = inset;
  const right = inset + w;
  const bottom = inset + w;

  // Control point factor for squircle smoothness (higher = more "square")
  const k = 1.528;

  ctx.beginPath();

  // Top side (left to right)
  ctx.moveTo(left + r, top);
  ctx.lineTo(right - r, top);

  // Top-right corner
  ctx.bezierCurveTo(
    right - r + r / k, top,
    right, top + r - r / k,
    right, top + r
  );

  // Right side
  ctx.lineTo(right, bottom - r);

  // Bottom-right corner
  ctx.bezierCurveTo(
    right, bottom - r + r / k,
    right - r + r / k, bottom,
    right - r, bottom
  );

  // Bottom side
  ctx.lineTo(left + r, bottom);

  // Bottom-left corner
  ctx.bezierCurveTo(
    left + r - r / k, bottom,
    left, bottom - r + r / k,
    left, bottom - r
  );

  // Left side
  ctx.lineTo(left, top + r);

  // Top-left corner
  ctx.bezierCurveTo(
    left, top + r - r / k,
    left + r - r / k, top,
    left + r, top
  );

  ctx.closePath();
}

// --- Rendering ---

function render() {
  const size = 1024;
  ctx.clearRect(0, 0, size, size);

  // Draw shadow behind the shape
  if (showShadowCheckbox.checked) {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = 40;
    ctx.shadowOffsetY = 10;
    drawSquirclePath(ctx, size);
    ctx.fillStyle = bgColorInput.value;
    ctx.fill();
    ctx.restore();
  }

  // Clip to squircle
  ctx.save();
  drawSquirclePath(ctx, size);
  ctx.clip();

  // Fill background
  ctx.fillStyle = bgColorInput.value;
  ctx.fillRect(0, 0, size, size);

  // Draw uploaded image if present
  if (uploadedImage) {
    const zoom = parseFloat(zoomSlider.value);
    const ox = parseInt(offsetXSlider.value) + dragOffset.x;
    const oy = parseInt(offsetYSlider.value) + dragOffset.y;

    const imgW = uploadedImage.width * zoom;
    const imgH = uploadedImage.height * zoom;

    // Center the image in the canvas, then apply offset
    const x = (size - imgW) / 2 + ox;
    const y = (size - imgH) / 2 + oy;

    ctx.drawImage(uploadedImage, x, y, imgW, imgH);
  }

  ctx.restore();

  // Subtle border on the shape edge
  drawSquirclePath(ctx, size);
  ctx.strokeStyle = 'rgba(0,0,0,0.08)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function fitImageToIcon() {
  if (!uploadedImage) return;
  // Auto-zoom so the image covers the icon area (864x864 visible)
  const visibleSize = 1024 - 160; // 864
  const scaleX = visibleSize / uploadedImage.width;
  const scaleY = visibleSize / uploadedImage.height;
  const coverScale = Math.max(scaleX, scaleY);

  zoomSlider.value = coverScale;
  zoomVal.textContent = Math.round(coverScale * 100) + '%';
  offsetXSlider.value = 0;
  offsetYSlider.value = 0;
  offsetXVal.textContent = '0';
  offsetYVal.textContent = '0';
}

function loadImage(file) {
  const reader = new FileReader();
  reader.onload = function (e) {
    const img = new Image();
    img.onload = function () {
      uploadedImage = img;
      placeholder.classList.add('hidden');
      downloadBtn.disabled = false;
      fitImageToIcon();
      render();
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

// --- Export ---

function downloadIcon() {
  const exportSize = parseInt(exportSizeSelect.value);

  // Render at export size
  const exportCanvas = document.createElement('canvas');
  exportCanvas.width = exportSize;
  exportCanvas.height = exportSize;
  const ectx = exportCanvas.getContext('2d');

  const scale = exportSize / 1024;
  ectx.scale(scale, scale);

  // Reproduce the same drawing at the new scale
  if (showShadowCheckbox.checked) {
    ectx.save();
    ectx.shadowColor = 'rgba(0,0,0,0.35)';
    ectx.shadowBlur = 40;
    ectx.shadowOffsetY = 10;
    drawSquirclePath(ectx, 1024);
    ectx.fillStyle = bgColorInput.value;
    ectx.fill();
    ectx.restore();
  }

  ectx.save();
  drawSquirclePath(ectx, 1024);
  ectx.clip();

  ectx.fillStyle = bgColorInput.value;
  ectx.fillRect(0, 0, 1024, 1024);

  if (uploadedImage) {
    const zoom = parseFloat(zoomSlider.value);
    const ox = parseInt(offsetXSlider.value);
    const oy = parseInt(offsetYSlider.value);
    const imgW = uploadedImage.width * zoom;
    const imgH = uploadedImage.height * zoom;
    const x = (1024 - imgW) / 2 + ox;
    const y = (1024 - imgH) / 2 + oy;
    ectx.drawImage(uploadedImage, x, y, imgW, imgH);
  }

  ectx.restore();

  drawSquirclePath(ectx, 1024);
  ectx.strokeStyle = 'rgba(0,0,0,0.08)';
  ectx.lineWidth = 2;
  ectx.stroke();

  const link = document.createElement('a');
  link.download = `icon-${exportSize}.png`;
  link.href = exportCanvas.toDataURL('image/png');
  link.click();
}

// --- Event Listeners ---

uploadBtn.addEventListener('click', () => fileInput.click());
iconPreview.addEventListener('click', (e) => {
  if (!uploadedImage) fileInput.click();
});

fileInput.addEventListener('change', (e) => {
  if (e.target.files[0]) loadImage(e.target.files[0]);
});

// Drag & drop
iconPreview.addEventListener('dragover', (e) => {
  e.preventDefault();
  iconPreview.style.outline = '2px solid #6c63ff';
});
iconPreview.addEventListener('dragleave', () => {
  iconPreview.style.outline = '';
});
iconPreview.addEventListener('drop', (e) => {
  e.preventDefault();
  iconPreview.style.outline = '';
  if (e.dataTransfer.files[0]) loadImage(e.dataTransfer.files[0]);
});

// Mouse drag to reposition image
iconPreview.addEventListener('mousedown', (e) => {
  if (!uploadedImage) return;
  e.preventDefault();
  isDragging = true;
  dragStart = { x: e.clientX, y: e.clientY };
  dragOffset = { x: 0, y: 0 };
});

window.addEventListener('mousemove', (e) => {
  if (!isDragging) return;
  // Scale mouse movement to canvas coords (preview is 400px, canvas is 1024)
  const previewRect = iconPreview.getBoundingClientRect();
  const scaleFactor = 1024 / previewRect.width;
  dragOffset.x = (e.clientX - dragStart.x) * scaleFactor;
  dragOffset.y = (e.clientY - dragStart.y) * scaleFactor;
  render();
});

window.addEventListener('mouseup', () => {
  if (!isDragging) return;
  isDragging = false;
  // Commit drag offset into the sliders
  offsetXSlider.value = parseInt(offsetXSlider.value) + Math.round(dragOffset.x);
  offsetYSlider.value = parseInt(offsetYSlider.value) + Math.round(dragOffset.y);
  offsetXVal.textContent = offsetXSlider.value;
  offsetYVal.textContent = offsetYSlider.value;
  dragOffset = { x: 0, y: 0 };
  render();
});

// Sliders
zoomSlider.addEventListener('input', () => {
  zoomVal.textContent = Math.round(zoomSlider.value * 100) + '%';
  render();
});
offsetXSlider.addEventListener('input', () => {
  offsetXVal.textContent = offsetXSlider.value;
  render();
});
offsetYSlider.addEventListener('input', () => {
  offsetYVal.textContent = offsetYSlider.value;
  render();
});
bgColorInput.addEventListener('input', render);
showShadowCheckbox.addEventListener('change', render);

downloadBtn.addEventListener('click', downloadIcon);

resetBtn.addEventListener('click', () => {
  uploadedImage = null;
  placeholder.classList.remove('hidden');
  downloadBtn.disabled = true;
  zoomSlider.value = 1;
  offsetXSlider.value = 0;
  offsetYSlider.value = 0;
  zoomVal.textContent = '100%';
  offsetXVal.textContent = '0';
  offsetYVal.textContent = '0';
  bgColorInput.value = '#ffffff';
  showShadowCheckbox.checked = true;
  fileInput.value = '';
  render();
});

// Initial render (empty icon shape)
render();
