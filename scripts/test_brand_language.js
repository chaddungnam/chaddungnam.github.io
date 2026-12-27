#!/usr/bin/env node

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const script = fs.readFileSync(path.join(__dirname, "..", "assets", "brand-site.js"), "utf8");

function run({ locale, locales = "", languages = ["en-US"], query = "", saved = "", pathname = "", userAgent = "" }) {
  let replacement = "";
  const values = new Map(saved ? [["house_duck_site_language", saved]] : []);
  const localStorage = {
    getItem(key) { return values.get(key) || null; },
    setItem(key, value) { values.set(key, value); }
  };

  vm.runInNewContext(script, {
    URLSearchParams,
    navigator: { languages, language: languages[0] || "en-US", userAgent },
    document: {
      documentElement: { dataset: locales ? { locale, locales } : { locale } },
      addEventListener() {}
    },
    window: {
      localStorage,
      location: {
        pathname,
        search: query,
        replace(target) { replacement = target; }
      }
    }
  });

  return { replacement, saved: values.get("house_duck_site_language") || "" };
}

assert.equal(run({ locale: "ko", languages: ["de-DE"] }).replacement, "index_de.html");
assert.equal(run({ locale: "ko", languages: ["fr-FR", "ja-JP"] }).replacement, "index_ja.html");
assert.equal(run({ locale: "ko", languages: ["fr-FR"] }).replacement, "index_en.html");
assert.equal(run({ locale: "en", saved: "de", languages: ["ko-KR"] }).replacement, "index_de.html");
assert.equal(run({ locale: "de", query: "?lang=ja", saved: "de" }).replacement, "index_ja.html");
assert.equal(run({ locale: "ja", query: "?lang=ja" }).replacement, "");
assert.equal(run({ locale: "ja", query: "?lang=ja" }).saved, "ja");
assert.equal(run({ locale: "ko", languages: ["ko-KR"] }).replacement, "");

// Language-neutral entry paths (`/` and `index.html`) still auto-redirect for humans.
assert.equal(run({ locale: "ko", pathname: "/", languages: ["en-US"] }).replacement, "index_en.html");
assert.equal(run({ locale: "ko", pathname: "/about/", saved: "ja", languages: ["en-US"] }).replacement, "index_ja.html");
assert.equal(run({ locale: "ko", pathname: "/about/index.html", languages: ["de-DE"] }).replacement, "index_de.html");
assert.equal(run({ locale: "ko", pathname: "/quirky-ball/", languages: ["en-US"] }).replacement, "index_en.html");

// Explicit language files MUST NOT auto-redirect (prevents Google Search Console duplicate canonical).
assert.equal(run({ locale: "ja", pathname: "/about/index_ja.html", languages: ["en-US"], saved: "en" }).replacement, "");
assert.equal(run({ locale: "en", pathname: "/about/index_en.html", languages: ["ko-KR"], saved: "de" }).replacement, "");
assert.equal(run({ locale: "de", pathname: "/index_de.html", languages: ["en-US"] }).replacement, "");
assert.equal(run({ locale: "ko", pathname: "/hexaworld1984/index_ko.html", languages: ["en-US"] }).replacement, "");

// Explicit ?lang= switch still redirects and updates localStorage even from an explicit language file.
const switched = run({ locale: "ja", pathname: "/about/index_ja.html", query: "?lang=en", saved: "ja" });
assert.equal(switched.replacement, "index_en.html");
assert.equal(switched.saved, "en");

// Homepage supports Simplified Chinese (zh-cn), Indonesian (id), & Arabic (ar) via data-locales.
const homeLocales = "ko,en,de,ja,zh-cn,id,ar";
assert.equal(run({ locale: "ko", locales: homeLocales, pathname: "/", languages: ["zh-CN"] }).replacement, "index_zh_cn.html");
assert.equal(run({ locale: "ko", locales: homeLocales, pathname: "/", languages: ["zh-Hans-CN"] }).replacement, "index_zh_cn.html");
assert.equal(run({ locale: "ko", locales: homeLocales, pathname: "/", languages: ["zh-SG"] }).replacement, "index_zh_cn.html");
assert.equal(run({ locale: "ko", locales: homeLocales, pathname: "/", languages: ["zh-TW"] }).replacement, "index_en.html");
assert.equal(run({ locale: "ko", locales: homeLocales, pathname: "/", languages: ["id-ID"] }).replacement, "index_id.html");
assert.equal(run({ locale: "ko", locales: homeLocales, pathname: "/", languages: ["in-ID"] }).replacement, "index_id.html");
assert.equal(run({ locale: "ko", locales: homeLocales, pathname: "/", languages: ["ar-SA"] }).replacement, "index_ar.html");
assert.equal(run({ locale: "ko", locales: homeLocales, pathname: "/", languages: ["ar-AE"] }).replacement, "index_ar.html");
assert.equal(run({ locale: "zh-cn", locales: homeLocales, pathname: "/index_zh_cn.html", languages: ["en-US"] }).replacement, "");
assert.equal(run({ locale: "id", locales: homeLocales, pathname: "/index_id.html", languages: ["en-US"] }).replacement, "");
assert.equal(run({ locale: "ar", locales: homeLocales, pathname: "/index_ar.html", languages: ["en-US"] }).replacement, "");
assert.equal(run({ locale: "ko", locales: homeLocales, pathname: "/index.html", query: "?lang=zh-cn" }).replacement, "index_zh_cn.html");
assert.equal(run({ locale: "ko", locales: homeLocales, pathname: "/index.html", query: "?lang=id" }).replacement, "index_id.html");
assert.equal(run({ locale: "ko", locales: homeLocales, pathname: "/index.html", query: "?lang=ar" }).replacement, "index_ar.html");

// Subpages without zh-cn/id/ar gracefully fall back to English (never 404).
assert.equal(run({ locale: "ko", pathname: "/about/", saved: "zh-cn", languages: ["zh-CN"] }).replacement, "index_en.html");
assert.equal(run({ locale: "ko", pathname: "/quirky-ball/", saved: "id", languages: ["id-ID"] }).replacement, "index_en.html");
assert.equal(run({ locale: "ko", pathname: "/quirky-ball/", saved: "ar", languages: ["ar-SA"] }).replacement, "index_en.html");

console.log("brand language routing: PASS");
