#!/usr/bin/env bash
set -euo pipefail

repo_dir="$(cd "$(dirname "$0")/.." && pwd)"

fail() {
  printf 'brand site contract failed: %s\n' "$1" >&2
  exit 1
}

require_token() {
  local file="$1"
  local token="$2"
  grep -Fq "$token" "$repo_dir/$file" || fail "$file is missing $token"
}

reject_token() {
  local file="$1"
  local token="$2"
  if grep -Fiq "$token" "$repo_dir/$file"; then
    fail "$file contains forbidden runtime dependency $token"
  fi
}

require_css_property() {
  local selector="$1"
  local property="$2"
  awk -v selector="$selector" -v property="$property" '
    index($0, selector) == 1 { in_rule = 1; next }
    in_rule && index($0, property) { found = 1 }
    in_rule && /}/ { exit }
    END { exit(found ? 0 : 1) }
  ' "$repo_dir/assets/brand-site.css" || fail "$selector must include $property to preserve image proportions"
}

content_pages=(
  "index.html"
  "index_en.html"
  "index_de.html"
  "index_ja.html"
  "index_zh_cn.html"
  "index_id.html"
  "index_ar.html"
  "about/index.html"
  "about/index_en.html"
  "about/index_de.html"
  "about/index_ja.html"
  "quirky-ball/index.html"
  "quirky-ball/index_en.html"
  "quirky-ball/index_de.html"
  "quirky-ball/index_ja.html"
  "hexaworld1984/index_ko.html"
  "hexaworld1984/index_en.html"
  "hexaworld1984/index_de.html"
  "hexaworld1984/index_ja.html"
)

for page in "${content_pages[@]}"; do
  test -s "$repo_dir/$page" || fail "$page does not exist"
  require_token "$page" "assets/brand-site.css"
  require_token "$page" "assets/brand-site.js"
  require_token "$page" 'class="skip-link"'
  require_token "$page" "data-site-nav"
  require_token "$page" "data-menu-button"
  require_token "$page" "data-lang-link"
  require_token "$page" "<main"
  require_token "$page" "privacy/"
  require_token "$page" "terms/"
  require_token "$page" "support"
  require_token "$page" "data-current-year"
  reject_token "$page" "cdn."
  reject_token "$page" "fonts.googleapis.com"
  reject_token "$page" "iconify"
  reject_token "$page" "tailwind"
done

for page in about/index.html about/index_en.html about/index_de.html about/index_ja.html; do
  require_token "$page" 'data-page="about"'
  require_token "$page" 'class="about-timeline"'
  require_token "$page" 'assets/about-site.css'
done

for page in hexaworld1984/index_ko.html hexaworld1984/index_en.html hexaworld1984/index_de.html hexaworld1984/index_ja.html; do
  require_token "$page" 'data-page="hexaworld1984"'
  require_token "$page" 'class="language-picker"'
  require_token "$page" "data-hexaworld1984-asset"
  require_token "$page" "assets/hexaworld1984-site.css"
done

for page in index.html index_en.html index_de.html index_ja.html index_zh_cn.html index_id.html index_ar.html; do
  require_token "$page" 'data-page="studio"'
  # Rebuilt home (owner 2026-12-25): Option 1 slow-mo clash loop hero (no CRT/CTA), #games CRT-right + 3-clips-left, soft-dissolve Quirky Ball, YouTube, support.
  require_token "$page" 'class="hd-hero"'
  require_token "$page" 'class="hd-hero-clash"'
  require_token "$page" 'assets/media/home/tenkey-hero-clash-loop.mp4'
  require_token "$page" 'class="hd-crt-stage"'
  require_token "$page" 'hd-itch-key'
  require_token "$page" 'data-side-shorts'
  require_token "$page" 'https://www.threads.com/@houseduck_germany'
  require_token "$page" 'https://www.instagram.com/sergeant_houseduck/'
  reject_token "$page" 'studio-music.js'
  reject_token "$page" 'studio-music.css'
  require_token "$page" 'data-speech-cue'
  require_token "$page" 'data-side-dock'
  require_token "$page" 'data-tenkey'
  require_token "$page" 'data-youtube-feed'
  reject_token "$page" 'data-community-stats'
  require_token "$page" 'data-project="quirky-ball"'
  require_token "$page" 'data-live-version'
  require_token "$page" 'assets/home.css'
  require_token "$page" 'assets/home-desk.css'
  require_token "$page" 'assets/home.js'
  reject_token "$page" 'assets/studio-home.css'
  reject_token "$page" 'assets/studio-home.js'
  require_token "$page" 'assets/media/share/house-duck-share.png'
  require_token "$page" 'data-theme="light"'
  reject_token "$page" 'data-theme-toggle'
  require_token "$page" "assets/media/tenkey-clips/trailer.mp4"
  require_token "$page" "assets/media/tenkey-clips/trailer-poster.webp"
  require_token "$page" "quirky-ball/v2/loop.mp4"
  require_token "$page" "quirky-ball/v2/loop-poster.webp"
  require_token "$page" 'data-qb-logo'
  for piece in q u i r k y b a l1 l2 dot hex ball; do
    require_token "$page" "assets/media/home/qb-logo/$piece.webp"
    test -s "$repo_dir/assets/media/home/qb-logo/$piece.webp" || fail "assets/media/home/qb-logo/$piece.webp is missing"
  done
  require_token "$page" 'class="store-button google-play-badge"'
  require_token "$page" 'class="store-button app-store-badge"'
  require_token "$page" 'class="hd-keycap-cta" href="quirky-ball/'
  reject_token "$page" 'id="comrade"'
  reject_token "$page" 'comrade-gameplay.mp4'
  require_token "$page" 'data-hd-over-hero'
  for retired in 'data-studio-hero' 'data-release-chamber' 'class="section-rail"' 'hero-background-word' 'data-motion-toggle' 'data-game-preview' 'class="project-zone' 'class="community-section' 'data-quirky-mechanic' 'data-playable-phone' 'data-quirky-canvas' 'scroll-quirky' 'data-project="tenkey-survival"' 'data-project="hexaworld1984"' 'data-stack' 'class="hd-shot"' 'quirky-ball/v2/shot-' 'data-ghost'; do
    if grep -Fq "$retired" "$repo_dir/$page"; then fail "$page still contains retired home element $retired"; fi
  done
  require_token "$page" "https://www.youtube.com/@Sergeant_Houseduck"
  reject_token "$page" 'history-section'
  reject_token "$page" 'journal-section'
  reject_token "$page" '작게 만들더라도 오래 기억되는 게임'
  reject_token "$page" "European Restroom Map"
done

for asset in assets/home.css assets/home-desk.css assets/home.js assets/tenkey-minimal.css assets/store-badges/app-store-zh-cn.svg assets/store-badges/app-store-id.svg assets/store-badges/app-store-ar.svg assets/media/home/tenkey-hero-clash.jpg assets/media/home/tenkey-hero-clash-loop.mp4 assets/media/home/crt-roulette-frame.png assets/media/home/tenkey-logo-horiz.png assets/media/home/tenkey-robot-icon.png assets/media/home/tenkey-wordmark.png; do
  test -s "$repo_dir/$asset" || fail "$asset is missing"
done

for page in quirky-ball/index.html quirky-ball/index_en.html quirky-ball/index_de.html quirky-ball/index_ja.html; do
  require_token "$page" 'data-page="quirky-ball"'
  require_token "$page" 'data-section="game-loop"'
  require_token "$page" 'data-section="game-features"'
  require_token "$page" 'data-section="gallery"'
  require_token "$page" "assets/quirky-ball-site.css"
  require_token "$page" 'data-section="hero"'
  require_token "$page" "assets/quirky-ball-site.js"
  require_token "$page" "assets/studio-home.css"
  require_token "$page" 'class="section-rail"' 
  require_token "$page" "v2/loop.mp4"
  require_token "$page" "v2/shot-01-600.webp"
  require_token "$page" "v2/shot-10-600.webp"
  require_token "$page" "https://play.google.com/store/apps/details?id=com.quirkyball.app"
  require_token "$page" "https://apps.apple.com/app/id6797996754"
done

if grep -Fq 'https://houseduck.in/story/' "$repo_dir/sitemap.xml"; then
  fail "sitemap.xml still publishes founder-story URLs"
fi

require_css_property ".brand-lockup .brand-duck-image" "width: 38px"
require_css_property ".brand-lockup .brand-wordmark-image" "width: 132px"
require_token "assets/studio-home.css" ".project-phone"
require_token "assets/studio-home.css" "overflow: visible"
require_token "assets/studio-home.js" "shotsPerSecond: 8"
test -s "$repo_dir/assets/fonts/Chilgok_Kaj-subset.woff2" || fail "Chilgok subset font is missing"
test "$(wc -c < "$repo_dir/assets/fonts/Chilgok_Kaj-subset.woff2")" -lt 300000 || fail "Chilgok subset font is too large"
require_token "llms.txt" "https://houseduck.in/assets/youtube-feed.json"
require_token "llms.txt" "https://www.youtube.com/@Sergeant_Houseduck"

for page in index.html index_en.html index_de.html index_ja.html index_zh_cn.html index_id.html index_ar.html; do
  require_token "$page" 'application/ld+json'
  require_token "$page" 'https://houseduck.in/#organization'
  require_token "$page" '"logo":"https://houseduck.in/assets/house-duck-logo.png"'
  require_token "$page" '"@type":"WebSite"'
done

node "$repo_dir/scripts/test_brand_images.js"
node "$repo_dir/scripts/test_brand_language.js"
node "$repo_dir/scripts/test_brand_catalog.js"
node "$repo_dir/scripts/test_studio_home.js"
node "$repo_dir/scripts/test_default_theme.js"
node "$repo_dir/scripts/test_playable_phone.js"

printf 'brand site contract: PASS\n'
