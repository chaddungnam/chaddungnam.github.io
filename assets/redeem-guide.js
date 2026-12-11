(function (root) {
  "use strict";

  var SUPPORTED = ["ko", "ja", "en"];
  var PLATFORMS = ["ios", "android", "steam"];

  var COPY = {
    ko: {
      pageTitle: "프로모션 코드 사용 가이드 | House Duck",
      metaDesc: "App Store(iOS), Google Play(Android), Steam(PC) 스토어 프로모션 코드 등록 방법과 오류 문의 안내.",
      skip: "본문으로 바로가기",
      navHome: "홈",
      navSupport: "고객지원",
      navSupportHref: "/support/?lang=ko",
      heroTitle: "스토어 프로모션 코드 사용 가이드",
      heroLead: "이벤트나 메일로 받은 코드는 게임 안이 아니라 각 스토어에서 먼저 등록해야 무료로 다운로드됩니다.",
      jumpTrouble: "오류 해결 · 문의하기 ↓",
      tabIos: "iOS (App Store)",
      tabAndroid: "Android (Google Play)",
      tabSteam: "PC (Steam)",
      iosBar: "코드를 받을 Apple 계정으로 App Store에 로그인되어 있는지 먼저 확인하세요.",
      androidBar: "앱 메뉴를 찾기 번거로우면 웹 브라우저에서 바로 입력할 수 있어요.",
      androidDirect: "play.google.com/redeem 열기 ↗",
      steamBar: "브라우저에 Steam이 로그인되어 있다면 웹 등록 페이지에서 바로 입력할 수 있어요.",
      steamDirect: "Steam 제품 등록 열기 ↗",

      iosS1Title: "App Store 열고 프로필 누르기",
      iosS1Desc: "iPhone이나 iPad에서 App Store 앱을 연 뒤 오른쪽 위 동그란 프로필 아이콘을 탭하세요.",
      iosS2Title: "'기프트 카드 또는 코드 교환' 선택",
      iosS2Desc: "계정 화면이 열리면 목록 위쪽의 '기프트 카드 또는 코드 교환'을 누르세요.",
      iosS3Title: "'수동으로 코드 입력' 누르기",
      iosS3Desc: "카메라 화면이 나오면 아래쪽의 '수동으로 코드 입력' 버튼을 탭하세요.",
      iosS4Title: "코드 입력 후 '교환' 누르기",
      iosS4Desc: "받은 코드를 빈칸 없이 붙여넣고 '교환'을 누르면 홈 화면에 게임이 자동 설치됩니다.",

      iosUiToday: "투데이",
      iosUiSearch: "앱, 게임 검색",
      iosUiAccount: "계정",
      iosUiPurchased: "구입 항목",
      iosUiRedeemMenu: "기프트 카드 또는 코드 교환",
      iosUiSubs: "구독",
      iosUiCameraPrompt: "카메라로 카드 또는 코드 스캔",
      iosUiManual: "수동으로 코드 입력",
      iosUiCodeHeading: "코드 교환",
      iosUiCodeCta: "교환",
      iosUiDone: "홈 화면에 앱 설치 시작",

      aosS1Title: "Play 스토어 열고 프로필 누르기",
      aosS1Desc: "Google Play 스토어 앱을 열고 오른쪽 위 프로필 아이콘을 탭하세요.",
      aosS2Title: "'결제 및 정기 결제' 선택",
      aosS2Desc: "계정 메뉴 목록에서 '결제 및 정기 결제' 항목을 누르세요.",
      aosS3Title: "'코드 사용' 누르기",
      aosS3Desc: "아래쪽에 보이는 '코드 사용' 항목을 선택하세요.",
      aosS4Title: "코드 입력 후 무료 설치하기",
      aosS4Desc: "프로모션 코드를 입력해 확인을 누르면 바로 무료 다운로드 버튼이 뜹니다.",

      aosUiSearch: "Google Play 검색",
      aosUiApps: "앱 및 기기 관리",
      aosUiOffers: "알림 및 혜택",
      aosUiPayMenu: "결제 및 정기 결제",
      aosUiMethods: "결제 수단",
      aosUiSubs: "정기 결제",
      aosUiRedeemItem: "코드 사용",
      aosUiCodeHeading: "프로모션 코드 등록",
      aosUiCodeCta: "코드 사용",
      aosUiDone: "무료 설치 준비 완료",

      stmS1Title: "'+ 게임 추가' 또는 '게임' 클릭",
      stmS1Desc: "Steam 클라이언트 왼쪽 아래 '+ 게임 추가'나 위쪽 메뉴 '게임'을 누르세요.",
      stmS2Title: "'Steam에 제품 등록...' 선택",
      stmS2Desc: "펼쳐진 목록에서 'Steam에 제품 등록...'을 고른 뒤 안내에 따라 다음을 누르세요.",
      stmS3Title: "제품 코드 입력 후 설치하기",
      stmS3Desc: "하이픈(-)을 포함한 제품 코드를 그대로 넣고 완료하면 라이브러리에 게임이 추가됩니다.",

      stmUiBarGames: "게임",
      stmUiBarFriends: "친구",
      stmUiLib: "라이브러리",
      stmUiAddGame: "+ 게임 추가",
      stmUiActivateMenu: "Steam에 제품 등록...",
      stmUiAddNonSteam: "비 Steam 게임 추가",
      stmUiNext: "다음",
      stmUiDone: "라이브러리 추가 완료",

      compareTitle: "코드가 안 될 때 스토어별 차이 확인",
      compareLead: "같은 게임 코드라도 iOS와 Android의 만료 규칙이 다릅니다. 아래 원인을 먼저 확인해 보세요.",
      compareIosTitle: "iOS (App Store)",
      compareIos1: "새 앱 버전이 출시되면 그 전날 부로 이전 버전 미사용 코드가 모두 자동 만료됩니다. (Android와 달리 업데이트에 영향을 받습니다)",
      compareIos2: "유효기간이 발급일로부터 28일(태평양 표준시 23:59) 또는 다음 버전 출시 전날 중 빠른 날로 짧습니다.",
      compareIos3: "Apple 정책상 프로모션 코드로 받은 앱은 App Store 평점·리뷰를 작성할 수 없습니다.",
      compareIos4: "업데이트나 기한 때문에 만료 오류가 뜬다면 아래 양식으로 문의해 주세요. 확인 후 새 코드 또는 대안을 안내해 드립니다.",
      compareAosTitle: "Android (Google Play)",
      compareAos1: "한 번 발급된 코드는 정해진 프로모션 종료일(최대 1년)까지 앱이 업데이트되어도 계속 유효합니다.",
      compareAos2: "휴대폰에 Google 계정이 2개 이상이면 다른 계정이 선택되어 지역 불일치가 날 수 있으니 프로필 아이콘에서 계정을 확인하세요.",
      compareAos3: "모바일 메뉴가 안 보이면 브라우저에서 play.google.com/redeem 페이지를 열어 등록하는 편이 빠릅니다.",
      compareCommonTitle: "Steam · 공통 안내",
      compareCom1: "받은 코드는 게임 안 설정창이 아니라 반드시 스토어(App Store, Google Play, Steam)에서 입력해야 합니다.",
      compareCom2: "배포 대상 국가와 본인 스토어 계정의 국가 설정이 다르면 등록할 수 없습니다.",
      compareCom3: "모든 코드는 1인 1회용이며, 유료 거래나 재판매로 구한 코드는 지원하지 않습니다.",

      formTitle: "문제가 해결되지 않나요? 문의 양식",
      formLead: "특히 iOS는 앱 업데이트 때문에 미사용 코드가 중간에 끊길 수 있습니다. 아래 항목을 채워 메일 앱을 열면 확인 후 도와드릴게요.",
      lblPlatform: "스토어 / 기기",
      lblGame: "게임 이름 (선택)",
      phGame: "예: 딸깍 서바이벌 / 10key Survival",
      lblSymptom: "어떤 문제가 있나요?",
      lblNote: "받은 코드 일부 · 오류 문구",
      phNote: "화면에 나온 오류 문구나 기기명, 받은 코드 앞 4자리 정도를 적어 주세요.",
      safetyNote: "Apple·Google·Steam 비밀번호나 결제 카드 번호는 절대 적지 마세요.",
      optIos: "iOS (App Store)",
      optAndroid: "Android (Google Play)",
      optSteam: "PC (Steam)",
      symptoms: [
        "코드 만료 또는 iOS 업데이트 후 사용 불가 오류",
        "이미 사용된 코드라는 문구가 뜸",
        "스토어 국가 또는 계정 지역 불일치 오류",
        "입력 메뉴가 안 보이거나 설치가 진행되지 않음",
        "기타 문의",
      ],
      btnMail: "메일 앱으로 문의 보내기",
      btnCopy: "양식 텍스트 복사",
      statusPreview: "메일 앱이 열립니다. 이 페이지에서 바로 전송되지는 않으니 내용을 보고 보내 주세요.",
      statusCopied: "양식을 복사했습니다. 메일 앱에 붙여넣고 오류 스크린샷이 있다면 함께 보내 주세요.",
      statusFallback: "아래 미리보기 텍스트를 직접 복사해 support@houseduck.in 으로 보내 주세요.",
      mailSubjectPrefix: "[House Duck 프로모션 코드 문의]",
      mailLabels: { store: "스토어", game: "게임 이름", symptom: "증상", note: "메모" },
      footerLegalTerms: "이용약관",
      footerTermsHref: "/terms/ko.html",
      footerPrivacy: "개인정보처리방침",
      footerPrivacyHref: "/privacy/ko.html",
      footerSupport: "고객지원",
    },

    ja: {
      pageTitle: "プロモーションコードの使い方 | House Duck",
      metaDesc: "App Store(iOS)・Google Play(Android)・Steam(PC)でのプロモーションコード引き換え手順とエラー時の連絡フォーム。",
      skip: "本文へ移動",
      navHome: "ホーム",
      navSupport: "サポート",
      navSupportHref: "/support/#japanese",
      heroTitle: "プロモーションコードの使い方",
      heroLead: "ゲーム内の設定画面には入力欄がありません。先に各ストアから引き換えてください。",
      jumpTrouble: "エラーが出たとき・お問い合わせ ↓",
      tabIos: "iOS (App Store)",
      tabAndroid: "Android (Google Play)",
      tabSteam: "PC (Steam)",
      iosBar: "引き換えたいApple AccountでApp Storeにサインインしておきます。",
      androidBar: "スマホの画面でメニューを探すのが面倒なら、ブラウザ版が早いです。",
      androidDirect: "play.google.com/redeem を開く ↗",
      steamBar: "ブラウザでSteamにログイン済みなら、製品登録ページからそのまま入力できます。",
      steamDirect: "Steam 製品登録ページを開く ↗",

      iosS1Title: "App Storeを開いてアイコンをタップ",
      iosS1Desc: "App Storeを開いたら、右上の丸いプロフィールアイコンをタップ。",
      iosS2Title: "「コードを使う」をタップ",
      iosS2Desc: "アカウント画面の上の方にある「コードを使う」を選びます。",
      iosS3Title: "「手動でコードを入力」を選ぶ",
      iosS3Desc: "カメラが起動したら、画面下にある「手動でコードを入力」をタップしてください。",
      iosS4Title: "コードを貼って「コードを使う」",
      iosS4Desc: "受け取った文字列をそのまま入れて確定すればOK。ホーム画面へ自動でダウンロードが始まります。",

      iosUiToday: "Today",
      iosUiSearch: "アプリ・ゲームを検索",
      iosUiAccount: "アカウント",
      iosUiPurchased: "アプリ",
      iosUiRedeemMenu: "コードを使う",
      iosUiSubs: "サブスクリプション",
      iosUiCameraPrompt: "カメラでカードを読み取る",
      iosUiManual: "手動でコードを入力",
      iosUiCodeHeading: "コードを入力",
      iosUiCodeCta: "コードを使う",
      iosUiDone: "ダウンロード開始",

      aosS1Title: "Playストアを開いてアイコンをタップ",
      aosS1Desc: "Google Play ストアアプリを開いたら右上のプロフィールアイコンをタップ。",
      aosS2Title: "「お支払いと定期購入」を開く",
      aosS2Desc: "開いたメニューから「お支払いと定期購入」を選びます。",
      aosS3Title: "「コードを利用」を選択",
      aosS3Desc: "一覧にある「コードを利用」をタップしてください。",
      aosS4Title: "コード入力後、無料でインストール",
      aosS4Desc: "コードを入れて確定するだけで大丈夫です。そのまま無料でインストールが始まります。",

      aosUiSearch: "アプリやゲームを検索",
      aosUiApps: "アプリとデバイスの管理",
      aosUiOffers: "通知と特典",
      aosUiPayMenu: "お支払いと定期購入",
      aosUiMethods: "お支払い方法",
      aosUiSubs: "定期購入",
      aosUiRedeemItem: "コードを利用",
      aosUiCodeHeading: "コードを利用",
      aosUiCodeCta: "コードを利用",
      aosUiDone: "無料インストール可能",

      stmS1Title: "「+ ゲームを追加」または「ゲーム」",
      stmS1Desc: "Steam左下の「+ ゲームを追加」か上部メニュー「ゲーム」をクリック。",
      stmS2Title: "「Steamで製品を有効化する...」",
      stmS2Desc: "開いたメニューから「Steamで製品を有効化する...」を選び、案内に従って次へ進みます。",
      stmS3Title: "コードを入力してライブラリへ",
      stmS3Desc: "ハイフン付きのまま入力して完了。ライブラリからいつでも起動できます。",

      stmUiBarGames: "ゲーム",
      stmUiBarFriends: "フレンド",
      stmUiLib: "ライブラリ",
      stmUiAddGame: "+ ゲームを追加",
      stmUiActivateMenu: "Steamで製品を有効化する...",
      stmUiAddNonSteam: "非Steamゲームを追加",
      stmUiNext: "次へ",
      stmUiDone: "ライブラリ追加完了",

      compareTitle: "エラーが出たときの注意点",
      compareLead: "Google Playのコードは設定期限までアップデート後も使えますが、iOSのコードは期限や更新タイミングの制約が厳しめです。",
      compareIosTitle: "iOS (App Store)",
      compareIos1: "新しいアプリバージョンが配信されると、その前日で旧バージョンの未使用コードがすべて失効します。",
      compareIos2: "有効期限は発行日から28日間（太平洋標準時23時59分）か次回アップデート前日の早い方です。",
      compareIos3: "Appleの規約により、プロモーションコードで落としたアプリには評価やレビューを投稿できません。",
      compareIos4: "更新タイミングや期限切れで使えない場合は、下のフォームからご連絡ください。状況を確認のうえ新しいコード等をご案内します。",
      compareAosTitle: "Android (Google Play)",
      compareAos1: "設定された終了日（最大1年）までは、途中でアプリのアップデートが入ってもコードは有効のまま残ります。",
      compareAos2: "端末に複数のGoogleアカウントが入っている場合、別アカウントのまま開くと国・通貨エラーになりやすいため右上のアイコンから切り替えて試してください。",
      compareAos3: "アプリ内の項目が見当たらないときはブラウザから play.google.com/redeem を開くのが確実です。",
      compareCommonTitle: "Steam・共通の注意",
      compareCom1: "コードはゲーム内の設定画面には入れられません。必ずストア側で登録します。",
      compareCom2: "受け取ったアカウントの国設定と配信地域が一致していないと登録できません。",
      compareCom3: "コードは1回限り有効です。転売や有償の取引で入手したものはサポート対象外です。",

      formTitle: "解決しない場合のお問い合わせ",
      formLead: "特にiOSではアプリ更新で未使用コードが途中で止まることがあります。以下を選んでメールアプリを開けば確認用の下書きが作れます。",
      lblPlatform: "ストア / 環境",
      lblGame: "ゲーム名（任意）",
      phGame: "例: ポチサバイバー / 10key Survival",
      lblSymptom: "起きた現象",
      lblNote: "エラー文やコードの一部",
      phNote: "表示されたエラー文、お使いの端末名、コードの先頭数文字などをご記入ください。",
      safetyNote: "Apple・Google・Steamのパスワードやカード番号は絶対に入力しないでください。",
      optIos: "iOS (App Store)",
      optAndroid: "Android (Google Play)",
      optSteam: "PC (Steam)",
      symptoms: [
        "有効期限切れ・iOSアップデートによる失効",
        "すでに使用済みと表示される",
        "国・地域の不一致エラーが出る",
        "入力メニューが見つからない・ダウンロードできない",
        "その他の問題",
      ],
      btnMail: "メールアプリで問い合わせる",
      btnCopy: "入力内容をコピー",
      statusPreview: "メールアプリを開きます。この画面から自動送信はされないため、確認してから送信してください。",
      statusCopied: "内容をコピーしました。メールアプリへ貼り付け、エラー画面のスクリーンショットがあれば添えてお送りください。",
      statusFallback: "下のテキストを手動でコピーして support@houseduck.in までお送りください。",
      mailSubjectPrefix: "[House Duck プロモーションコード問い合わせ]",
      mailLabels: { store: "ストア", game: "ゲーム名", symptom: "状況", note: "メモ" },
      footerLegalTerms: "利用規約",
      footerTermsHref: "/terms/en.html",
      footerPrivacy: "プライバシーポリシー",
      footerPrivacyHref: "/privacy/en.html",
      footerSupport: "サポート",
    },

    en: {
      pageTitle: "How to redeem a promo code | House Duck",
      metaDesc: "Step-by-step promo code guide for App Store (iOS), Google Play (Android), and Steam (PC), plus support for expired iOS codes.",
      skip: "Skip to content",
      navHome: "Home",
      navSupport: "Support",
      navSupportHref: "/support/#english",
      heroTitle: "How to redeem your promo code",
      heroLead: "Do not look for a coupon screen inside the game. Enter your code in App Store, Google Play, or Steam first.",
      jumpTrouble: "Troubleshoot or contact support ↓",
      tabIos: "iOS (App Store)",
      tabAndroid: "Android (Google Play)",
      tabSteam: "PC (Steam)",
      iosBar: "Make sure you are signed in with your Apple Account in the App Store first.",
      androidBar: "Prefer skipping phone menus? Redeem directly in your browser.",
      androidDirect: "Open play.google.com/redeem ↗",
      steamBar: "Already signed in on the web? You can register your Steam key in a browser.",
      steamDirect: "Open Steam key activation ↗",

      iosS1Title: "Open App Store and tap your profile",
      iosS1Desc: "Open the App Store app on your iPhone or iPad, then tap your account icon at the top right.",
      iosS2Title: "Tap Redeem Code",
      iosS2Desc: "When your account sheet opens, tap Redeem Code near the top.",
      iosS3Title: "Choose Enter Code Manually",
      iosS3Desc: "When the camera view pops up, tap Enter Code Manually near the bottom.",
      iosS4Title: "Paste your code and tap Redeem",
      iosS4Desc: "Enter the code without extra spaces and confirm. The game downloads straight to your Home Screen.",

      iosUiToday: "Today",
      iosUiSearch: "Search Apps & Games",
      iosUiAccount: "Account",
      iosUiPurchased: "Apps",
      iosUiRedeemMenu: "Redeem Code",
      iosUiSubs: "Subscriptions",
      iosUiCameraPrompt: "Use Camera to scan code",
      iosUiManual: "Enter Code Manually",
      iosUiCodeHeading: "Redeem Code",
      iosUiCodeCta: "Redeem",
      iosUiDone: "Downloading to Home Screen",

      aosS1Title: "Open Google Play and tap your profile",
      aosS1Desc: "Open the Google Play Store app and tap your profile avatar in the top-right corner.",
      aosS2Title: "Tap Payments & subscriptions",
      aosS2Desc: "In the account sheet, tap Payments & subscriptions.",
      aosS3Title: "Tap Redeem code",
      aosS3Desc: "Select Redeem code at the bottom of the list.",
      aosS4Title: "Enter code and install for free",
      aosS4Desc: "Paste the code and tap Redeem. The free download starts from the store page.",

      aosUiSearch: "Search Google Play",
      aosUiApps: "Manage apps & device",
      aosUiOffers: "Offers & notifications",
      aosUiPayMenu: "Payments & subscriptions",
      aosUiMethods: "Payment methods",
      aosUiSubs: "Subscriptions",
      aosUiRedeemItem: "Redeem code",
      aosUiCodeHeading: "Redeem code",
      aosUiCodeCta: "Redeem",
      aosUiDone: "Ready to install",

      stmS1Title: "Click + Add a Game or Games",
      stmS1Desc: "In the Steam desktop client, click + Add a Game at the bottom left or Games in the top menu.",
      stmS2Title: "Select Activate a Product on Steam...",
      stmS2Desc: "Choose Activate a Product on Steam... from the menu and click Next.",
      stmS3Title: "Enter your product key and install",
      stmS3Desc: "Paste the full key including hyphens, finish activation, and install from your Library.",

      stmUiBarGames: "Games",
      stmUiBarFriends: "Friends",
      stmUiLib: "LIBRARY",
      stmUiAddGame: "+ Add a Game",
      stmUiActivateMenu: "Activate a Product on Steam...",
      stmUiAddNonSteam: "Add a Non-Steam Game",
      stmUiNext: "Next",
      stmUiDone: "Added to your Library",

      compareTitle: "Store differences and common errors",
      compareLead: "Google Play codes stay valid after app updates, while Apple expires unused codes on a much tighter schedule.",
      compareIosTitle: "iOS (App Store)",
      compareIos1: "Releasing a new app update expires all unredeemed App Store codes from the prior version the day before release.",
      compareIos2: "Apple codes also expire 28 days after generation (11:59 P.M. PT), whichever comes sooner.",
      compareIos3: "Under Apple rules, users who download an app with a promo code cannot post App Store ratings or reviews.",
      compareIos4: "If your code says expired due to an update or timing gap, contact us below and we will check and help with a replacement.",
      compareAosTitle: "Android (Google Play)",
      compareAos1: "Once issued, Google Play codes keep working through app updates until the campaign end date (up to one year).",
      compareAos2: "If multiple Google accounts are signed in on your phone, check the top-right avatar to make sure the store region matches.",
      compareAos3: "If the phone menu looks different on your Android skin, use play.google.com/redeem in any browser.",
      compareCommonTitle: "Steam and shared rules",
      compareCom1: "Redeem inside the store client or app before opening the game. There is no coupon box inside our games.",
      compareCom2: "Your store account country must match a region where the game is distributed.",
      compareCom3: "Every code works once. Resold or traded codes are not eligible for support.",

      formTitle: "Code still not working? Contact support",
      formLead: "iOS updates in particular can cut off unused codes early. Pick your store and issue below to prepare an email draft for House Duck support.",
      lblPlatform: "Store / device",
      lblGame: "Game title (optional)",
      phGame: "Example: 10key Survival",
      lblSymptom: "What went wrong?",
      lblNote: "Error message or partial code",
      phNote: "Share the error text on your screen, device model, and the first 4 characters of your code if you have it.",
      safetyNote: "Never send your Apple, Google, or Steam password or payment card numbers.",
      optIos: "iOS (App Store)",
      optAndroid: "Android (Google Play)",
      optSteam: "PC (Steam)",
      symptoms: [
        "Code shows expired (including after an iOS update)",
        "Code says already redeemed",
        "Store country or region mismatch error",
        "Cannot find redeem menu or download failed",
        "Other issue",
      ],
      btnMail: "Open email app",
      btnCopy: "Copy inquiry text",
      statusPreview: "Your email app will open. Nothing is sent automatically until you review and press send.",
      statusCopied: "Inquiry text copied. Paste it into your email app and attach a screenshot of the error if helpful.",
      statusFallback: "Copy the preview text below manually and email it to support@houseduck.in.",
      mailSubjectPrefix: "[House Duck Promo Code Support]",
      mailLabels: { store: "Store", game: "Game", symptom: "Issue", note: "Details" },
      footerLegalTerms: "Terms",
      footerTermsHref: "/terms/en.html",
      footerPrivacy: "Privacy",
      footerPrivacyHref: "/privacy/en.html",
      footerSupport: "Support",
    },
  };

  function normalizeLang(raw) {
    var base = String(raw || "").toLowerCase().split("-")[0];
    return SUPPORTED.indexOf(base) >= 0 ? base : "";
  }

  function detectLang(win) {
    var search = new URLSearchParams(win.location.search || "");
    var q = normalizeLang(search.get("lang"));
    if (q) return q;
    var h = normalizeLang(String(win.location.hash || "").replace(/^#/, ""));
    if (h) return h;
    var nav = win.navigator || {};
    var list = Array.isArray(nav.languages) && nav.languages.length ? nav.languages : [nav.language || "en"];
    for (var i = 0; i < list.length; i += 1) {
      var match = normalizeLang(list[i]);
      if (match) return match;
    }
    return "en";
  }

  function detectPlatform(win) {
    var search = new URLSearchParams(win.location.search || "");
    var q = String(search.get("platform") || "").toLowerCase();
    if (PLATFORMS.indexOf(q) >= 0) return q;
    var h = String(win.location.hash || "").replace(/^#/, "").toLowerCase();
    if (PLATFORMS.indexOf(h) >= 0) return h;
    var ua = (win.navigator && win.navigator.userAgent) || "";
    if (/Android/i.test(ua)) return "android";
    if (/iPhone|iPad|iPod/i.test(ua)) return "ios";
    return "ios";
  }

  function setActiveStep(panel, stepNum) {
    if (!panel) return;
    panel.querySelectorAll(".rd-step").forEach(function (card) {
      card.classList.toggle("is-active", card.dataset.step === String(stepNum));
    });
  }

  function updateUrlParams(win, lang, platform) {
    if (!win.history || !win.history.replaceState) return;
    try {
      var u = new URL(win.location.href);
      u.searchParams.set("lang", lang);
      u.searchParams.set("platform", platform);
      win.history.replaceState(null, "", u.pathname + u.search + (u.hash || ""));
    } catch (_err) {
      // Ignore under restricted history environments.
    }
  }

  function applyLocale(doc, lang) {
    var t = COPY[lang] || COPY.en;
    doc.documentElement.lang = lang;
    doc.title = t.pageTitle;
    var metaDesc = doc.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute("content", t.metaDesc);

    doc.querySelectorAll("[data-i18n]").forEach(function (node) {
      var key = node.getAttribute("data-i18n");
      if (typeof t[key] === "string") node.textContent = t[key];
    });

    doc.querySelectorAll("[data-lang-target]").forEach(function (node) {
      var key = node.getAttribute("data-lang-target");
      if (typeof t[key] === "string") node.setAttribute("href", t[key]);
    });

    doc.querySelectorAll("[data-i18n-ph]").forEach(function (node) {
      var key = node.getAttribute("data-i18n-ph");
      if (typeof t[key] === "string") node.setAttribute("placeholder", t[key]);
    });

    doc.querySelectorAll("[data-lang-btn]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", String(btn.getAttribute("data-lang-btn") === lang));
    });

    var symptomSelect = doc.querySelector("#rd-symptom");
    if (symptomSelect && Array.isArray(t.symptoms)) {
      Array.from(symptomSelect.options).forEach(function (opt, idx) {
        if (t.symptoms[idx]) {
          opt.textContent = t.symptoms[idx];
          opt.value = t.symptoms[idx];
        }
      });
    }
  }

  function applyPlatform(doc, platform) {
    doc.querySelectorAll(".rd-tab[data-platform]").forEach(function (tab) {
      var active = tab.getAttribute("data-platform") === platform;
      tab.setAttribute("aria-selected", String(active));
      tab.setAttribute("tabindex", active ? "0" : "-1");
    });

    doc.querySelectorAll(".rd-panel[data-platform-panel]").forEach(function (panel) {
      var active = panel.getAttribute("data-platform-panel") === platform;
      panel.hidden = !active;
      if (active) setActiveStep(panel, "1");
    });

    var platSelect = doc.querySelector("#rd-platform");
    if (platSelect && PLATFORMS.indexOf(platform) >= 0) {
      platSelect.value = platform;
    }
  }

  function buildInquiryText(doc, lang) {
    var t = COPY[lang] || COPY.en;
    var platEl = doc.querySelector("#rd-platform");
    var platLabel = platEl && platEl.selectedOptions && platEl.selectedOptions[0] ? platEl.selectedOptions[0].textContent : "";
    var game = ((doc.querySelector("#rd-game") && doc.querySelector("#rd-game").value) || "").trim();
    var symptom = (doc.querySelector("#rd-symptom") && doc.querySelector("#rd-symptom").value) || "";
    var note = ((doc.querySelector("#rd-note") && doc.querySelector("#rd-note").value) || "").trim();

    var lines = [
      t.mailLabels.store + ": " + platLabel,
      game ? t.mailLabels.game + ": " + game : "",
      t.mailLabels.symptom + ": " + symptom,
      "",
      t.mailLabels.note + ":",
      note || "-",
    ].filter(function (line, i) {
      return i !== 1 || Boolean(line);
    });

    var subject = t.mailSubjectPrefix + (game ? " [" + game + "]" : "") + " " + platLabel;
    return {
      subject: subject,
      body: lines.join("\n"),
    };
  }

  function init(doc, win) {
    if (!doc || !win) return;

    var currentLang = detectLang(win);
    var currentPlatform = detectPlatform(win);

    applyLocale(doc, currentLang);
    applyPlatform(doc, currentPlatform);

    doc.querySelectorAll("[data-current-year]").forEach(function (node) {
      node.textContent = String(new Date().getFullYear());
    });

    doc.querySelectorAll("[data-lang-btn]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var next = normalizeLang(btn.getAttribute("data-lang-btn")) || "en";
        if (next === currentLang) return;
        currentLang = next;
        applyLocale(doc, currentLang);
        updateUrlParams(win, currentLang, currentPlatform);
      });
    });

    var tabs = Array.from(doc.querySelectorAll(".rd-tab[data-platform]"));
    tabs.forEach(function (tab, idx) {
      tab.addEventListener("click", function () {
        currentPlatform = tab.getAttribute("data-platform") || "ios";
        applyPlatform(doc, currentPlatform);
        updateUrlParams(win, currentLang, currentPlatform);
      });
      tab.addEventListener("keydown", function (ev) {
        if (ev.key !== "ArrowRight" && ev.key !== "ArrowLeft") return;
        ev.preventDefault();
        var nextIdx = (idx + (ev.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length;
        tabs[nextIdx].focus();
        tabs[nextIdx].click();
      });
    });

    doc.querySelectorAll(".rd-step-focus").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var card = btn.closest(".rd-step");
        var panel = btn.closest(".rd-panel");
        if (card && panel) setActiveStep(panel, card.dataset.step);
      });
    });

    var form = doc.querySelector("#rd-inquiry-form");
    var mailBtn = doc.querySelector("#rd-open-mail");
    var copyBtn = doc.querySelector("#rd-copy-draft");
    var statusEl = doc.querySelector("#rd-form-status");
    var draftEl = doc.querySelector("#rd-draft-preview");

    if (form) {
      form.addEventListener("submit", function (ev) {
        ev.preventDefault();
      });
    }

    if (mailBtn) {
      mailBtn.addEventListener("click", function () {
        var t = COPY[currentLang] || COPY.en;
        var msg = buildInquiryText(doc, currentLang);
        var href = "mailto:support@houseduck.in?subject=" + encodeURIComponent(msg.subject) + "&body=" + encodeURIComponent(msg.body);
        if (draftEl) {
          draftEl.value = "To: support@houseduck.in\nSubject: " + msg.subject + "\n\n" + msg.body;
          draftEl.hidden = false;
        }
        if (href.length > 1900) {
          if (statusEl) statusEl.textContent = t.statusFallback;
          if (draftEl) {
            draftEl.focus();
            draftEl.select();
          }
          return;
        }
        if (statusEl) statusEl.textContent = t.statusPreview;
        win.location.href = href;
      });
    }

    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        var t = COPY[currentLang] || COPY.en;
        var msg = buildInquiryText(doc, currentLang);
        var full = "To: support@houseduck.in\nSubject: " + msg.subject + "\n\n" + msg.body;
        if (draftEl) {
          draftEl.value = full;
          draftEl.hidden = false;
        }
        if (win.navigator && win.navigator.clipboard && win.navigator.clipboard.writeText) {
          win.navigator.clipboard.writeText(full).then(
            function () {
              if (statusEl) statusEl.textContent = t.statusCopied;
            },
            function () {
              if (statusEl) statusEl.textContent = t.statusFallback;
              if (draftEl) {
                draftEl.focus();
                draftEl.select();
              }
            }
          );
        } else {
          if (statusEl) statusEl.textContent = t.statusFallback;
          if (draftEl) {
            draftEl.focus();
            draftEl.select();
          }
        }
      });
    }
  }

  var api = {
    COPY: COPY,
    detectLang: detectLang,
    detectPlatform: detectPlatform,
    buildInquiryText: buildInquiryText,
    init: init,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }

  if (root && root.document) {
    if (root.document.readyState === "loading") {
      root.document.addEventListener("DOMContentLoaded", function () {
        init(root.document, root);
      }, { once: true });
    } else {
      init(root.document, root);
    }
  }
})(typeof window !== "undefined" ? window : null);
