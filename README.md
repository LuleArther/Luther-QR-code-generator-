# Luther QR Code Generator

A free, browser-based QR code generator. No sign-up, no watermark, no server —
everything runs client-side.

## Features

- Seven QR types: URL, plain text, email, phone, SMS, Wi-Fi, and contact card (vCard)
- Customization: code/background color, module style (square, rounded, dots), quiet zone size, error correction level
- Optional center logo overlay (automatically switches error correction to High so the code still scans)
- Download as PNG or SVG
- Live preview, no data leaves your browser

## Running locally

No build step. Open `index.html` directly in a browser, or serve the folder with any static file server.

## Deployment

This is a static site — deploy as-is to GitHub Pages, Netlify, Vercel, or any static host.

## Credits

QR encoding powered by [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator)
by Kazuhiko Arase (MIT license, see `vendor/THIRD-PARTY-LICENSES.md`).
