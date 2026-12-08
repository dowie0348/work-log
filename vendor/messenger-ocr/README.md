# Browser OCR assets

Loaded on demand from the same site as the app. No image is uploaded. These files are unmodified upstream runtime assets:

- `tesseract.min.js`, `worker.min.js` and notices: `tesseract.js@6.0.1`, from `dist/`.
- Both LSTM core files: `tesseract.js-core@6.0.0`. The worker selects SIMD when supported, or the standard core otherwise.
- English and Korean language data: `@tesseract.js-data/{eng,kor}@1.0.0`, `4.0.0_best_int/`, built from Tesseract language data. See `traineddata-LICENSE.txt`.
