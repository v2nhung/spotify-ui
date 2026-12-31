// @ts-expect-error
import ColorThief from '../../node_modules/colorthief/dist/color-thief.mjs';

/* eslint-disable eqeqeq */
const DEFAULT_COLOR = '#000000';

const loadImageDirect = (src: string): Promise<HTMLImageElement> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.addEventListener('load', () => resolve(img));
    img.addEventListener('error', () => reject(new Error('Failed to load image')));
    img.src = src;
  });
};

// Fetch the image with `cache: 'reload'` and read it through a blob URL so a previously cached
// response without CORS headers (or a strict `crossOrigin` image load) cannot poison the request.
const loadImage = async (src: string): Promise<HTMLImageElement> => {
  try {
    const response = await fetch(src, {
      mode: 'cors',
      credentials: 'omit',
      cache: 'reload',
    });
    if (!response.ok) {
      throw new Error(`Image request failed with status ${response.status}`);
    }

    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);

    return await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.addEventListener('load', () => {
        URL.revokeObjectURL(objectUrl);
        resolve(img);
      });
      img.addEventListener('error', () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('Failed to decode image'));
      });
      img.src = objectUrl;
    });
  } catch {
    return loadImageDirect(src);
  }
};

function getAverageRGB(imgEl: HTMLImageElement) {
  var blockSize = 5, // only visit every 5 pixels
    defaultRGB = { r: 0, g: 0, b: 0 }, // for non-supporting envs
    canvas = document.createElement('canvas'),
    context = canvas.getContext && canvas.getContext('2d'),
    data,
    width,
    height,
    i = -4,
    length,
    rgb = { r: 0, g: 0, b: 0 },
    count = 0;

  if (!context) {
    return defaultRGB;
  }

  height = canvas.height = imgEl.naturalHeight || imgEl.offsetHeight || imgEl.height;
  width = canvas.width = imgEl.naturalWidth || imgEl.offsetWidth || imgEl.width;

  context.drawImage(imgEl, 0, 0);

  try {
    data = context.getImageData(0, 0, width, height);
  } catch (e) {
    /* security error, img on diff domain */
    return defaultRGB;
  }

  length = data.data.length;

  while ((i += blockSize * 4) < length) {
    ++count;
    rgb.r += data.data[i];
    rgb.g += data.data[i + 1];
    rgb.b += data.data[i + 2];
  }

  // ~~ used to floor values
  rgb.r = ~~(rgb.r / count);
  rgb.g = ~~(rgb.g / count);
  rgb.b = ~~(rgb.b / count);
  return rgb;
}

function componentToHex(c: any) {
  var hex = c.toString(16);
  return hex.length == 1 ? '0' + hex : hex;
}

function rgbToHex(r: number, g: number, b: number) {
  return '#' + componentToHex(r) + componentToHex(g) + componentToHex(b);
}

export const getImageAnalysis = async (src: string) => {
  try {
    const img = await loadImage(src);
    const response = getAverageRGB(img);
    return rgbToHex(response.r, response.g, response.b);
  } catch {
    return DEFAULT_COLOR;
  }
};

export const getImageAnalysis2 = async (src: string) => {
  try {
    const img = await loadImage(src);
    var colorThief = new ColorThief();
    // @ts-ignore
    return rgbToHex(...colorThief.getColor(img));
  } catch {
    return DEFAULT_COLOR;
  }
};
