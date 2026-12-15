// Lint ayarı (ESLint 9, "flat config"). Amaç: gerçek hataları yakalamak (tanımsız ad, kullanılmayan değişken, yanlış karşılaştırma...).
// Kod stili (boşluk, tırnak...) için ESLint değil Prettier kullanılır: npm run bicim
const js = require("@eslint/js");
const globals = require("globals");

module.exports = [
  { ignores: ["node_modules/", ".wrangler/", "site/uygulama.js", "site/sozluk-en.js", "site/parca-*.js", "veri/arsiv/"] },
  js.configs.recommended,
  {
    // Tarayıcıda çalışan uygulama kodu: ES modülleri
    files: ["src/**/*.js"],
    languageOptions: { ecmaVersion: 2022, sourceType: "module", globals: { ...globals.browser } },
  },
  {
    // Test girişleri de ES modülü; yalnızca testlerde paketlenir
    files: ["tests/giris.js", "tests/dil-giris.js"],
    languageOptions: { ecmaVersion: 2022, sourceType: "module", globals: { ...globals.browser } },
  },
  {
    // Node'da çalışan dosyalar: araçlar, testler, yapılandırma
    files: ["araclar/**/*.js", "tests/**/*.js", "eslint.config.js"],
    ignores: ["tests/giris.js", "tests/dil-giris.js"],
    languageOptions: { ecmaVersion: 2022, sourceType: "commonjs", globals: { ...globals.node } },
  },
  {
    // Playwright testlerinde page.evaluate(() => ...) içindeki kod Node'da değil tarayıcıda çalışır; document gibi adlar orada tanımlıdır
    files: ["tests/duman.test.js", "tests/en.test.js", "tests/altin/surucu.js"],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
  {
    // Sunucu (Worker) tarafı puanlama modülleri: saf fonksiyonlar, tarayıcıya (DOM) bağımlı değil
    files: ["sunucu/**/*.js"],
    languageOptions: { ecmaVersion: 2022, sourceType: "module", globals: { ...globals.serviceworker } },
  },
  {
    // Cloudflare Worker: ES modülü, Worker (service worker benzeri) ortamında çalışır
    files: ["worker.js"],
    languageOptions: { ecmaVersion: 2022, sourceType: "module", globals: { ...globals.serviceworker, AbortSignal: "readonly" } },
  },
  {
    // Sert hata olarak yalnızca gerçekten bozuk kodu say; üslup kaynaklı uyarılar "uyarı" kalır
    rules: {
      "no-unused-vars": ["warn", { args: "none", caughtErrors: "none" }],
      "no-empty": ["warn", { allowEmptyCatch: true }],
      "no-useless-escape": "warn",
      "no-prototype-builtins": "warn",
      "no-cond-assign": ["warn", "except-parens"],
      "no-control-regex": "off",
      "no-inner-declarations": "off",
    },
  },
];
