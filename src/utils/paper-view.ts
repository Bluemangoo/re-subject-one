function oklchToRgb(l: number, c: number, h: number) {
    const hRad = (h * Math.PI) / 180;
    const a = c * Math.cos(hRad);
    const b = c * Math.sin(hRad);

    // 2. OKLab -> LMS (非线性 -> 线性)
    const l_ = l + 0.3963377774 * a + 0.2158037573 * b;
    const m_ = l - 0.1055613458 * a - 0.0638541728 * b;
    const s_ = l - 0.0894841775 * a - 1.291485548 * b;

    const l3 = l_ * l_ * l_;
    const m3 = m_ * m_ * m_;
    const s3 = s_ * s_ * s_;

    // 3. LMS -> 线性 sRGB
    const rLin = +4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3;
    const gLin = -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3;
    const bLin = -0.0041960863 * l3 - 0.7034186147 * m3 + 1.707614701 * s3;

    const toSrgbByte = (x: number) => {
        const srgb =
            x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055;
        return Math.round(Math.min(1, Math.max(0, srgb)) * 255);
    };

    return [toSrgbByte(rLin), toSrgbByte(gLin), toSrgbByte(bLin)];
}

export function buildPaperNoise(size: number = 128, blurPx: number = 0.55) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    const img = ctx.createImageData(size, size);
    const data = img.data;

    const lm = 0.2;
    const lv = 0.8;
    const cm = 0.01;
    const cv = 0.06;

    for (let i = 0; i < data.length; i += 4) {
        const v = Math.random();
        const [r, g, b] = oklchToRgb(lm+lv*v, cm+cv*v, 72.66);
        data[i] = r;
        data[i + 1] = g;
        data[i + 2] = b;
        data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);

    const out = document.createElement("canvas");
    out.width = out.height = size;
    const outCtx = out.getContext("2d")!;
    outCtx.filter = `blur(${blurPx}px)`;

    for (let x = -1; x <= 1; x++) {
        for (let y = -1; y <= 1; y++) {
            outCtx.drawImage(canvas, x * size, y * size);
        }
    }

    out.toBlob((blob) => {
        const url = URL.createObjectURL(blob!);
        document.documentElement.style.setProperty("--noise-bg", `url(${url})`);
    });
}
