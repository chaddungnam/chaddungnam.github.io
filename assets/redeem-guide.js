/* House Duck promo code guide (/redeem/)
   - Supports ?lang=ko|ja|en, automatic browser language selection, and ?platform=ios|android
   - Keeps Steam dimmed as Coming Soon and compiles support@houseduck.in inquiry drafts cleanly without inline scripts. */

(function () {
  "use strict";

  var SUPPORT_EMAIL = "support@houseduck.in";
  var LANGS = ["ko", "ja", "en"];
  var PLATFORMS = ["ios", "android"];

  var COPY = {
    ko: {
      pageTitle: "프로모션 코드 사용 가이드 · House Duck",
      skip: "본문으로 바로가기",
      navTenkey: "딸깍 서바이벌",
      navHome: "홈",
      navSupport: "고객지원",
      eyebrow: "HOUSE DUCK · PROMO CODE GUIDE",
      heroTitle: "프로모션 코드 사용 방법",
      heroLead: "게임 안에 코드 입력창이 없어도 당황하지 마세요. 사용 중인 스토어 앱에 코드를 넣으면 계정에 게임이 바로 등록됩니다.",
      heroChipOne: "하우스덕 모든 게임 공용",
      heroChipTwo: "iOS · Android 4단계 등록",
      keypadLabel: "STORE REDEEM · 1U GUIDE",
      pickLabel: "사용할 기기를 선택하세요",
      pickSub: "기종에 따라 스토어 화면과 메뉴 위치가 다릅니다",
      tabIosTitle: "App Store (iOS)",
      tabIosSub: "iPhone · iPad",
      tabAndroidTitle: "Google Play (Android)",
      tabAndroidSub: "Android",
      tabSteamTitle: "PC (Steam)",
      soonBadge: "준비 중",

      iosHeading: "App Store (iPhone · iPad) 등록 절차",
      iosIntro: "게임 앱을 먼저 열지 않고 App Store 앱 안에서 등록하면 자동으로 다운로드가 시작됩니다.",
      iosQuickTitle: "미리 확인",
      iosQuickBody: "유료 앱 프로모션 코드는 발급된 국가의 Apple ID와 스토어가 같아야 등록됩니다. 발급 후 약 28일 이내에 사용해 주세요.",
      iosStep1Title: "App Store 열고 내 프로필 누르기",
      iosStep1Body: "App Store 앱을 켜고 오른쪽 위에 있는 파란색 사람 모양 아이콘을 눌러 계정 화면을 엽니다.",
      iosStep2Title: "‘기프트 카드 또는 코드 교환’ 고르기",
      iosStep2Body: "아래에서 올라온 계정 창 위쪽에 있는 파란 글씨 ‘기프트 카드 또는 코드 교환’을 누릅니다.",
      iosStep3Title: "‘수동으로 코드 입력’ 누르기",
      iosStep3Body: "카메라 화면이 열리면 아래쪽에 있는 ‘수동으로 코드 입력’을 눌러 키보드를 띄웁니다.",
      iosStep4Title: "코드 입력 후 ‘교환’ 누르기",
      iosStep4Body: "받은 코드를 그대로 붙여넣고 파란 ‘교환’ 버튼을 누르면 계정에 등록되면서 게임이 내려받아집니다.",

      uiIosDate: "12월 11일 금요일",
      uiIosToday: "투데이",
      uiIosFeatured: "오늘의 게임",
      uiIosGet: "받기",
      uiIosTabToday: "투데이",
      uiIosTabGames: "게임",
      uiIosTabApps: "앱",
      uiIosTabSearch: "검색",
      uiIosAccount: "계정",
      uiIosDone: "완료",
      uiIosRedeemRow: "기프트 카드 또는 코드 교환",
      uiIosAddFunds: "계정에 금액 추가",
      uiIosPurchased: "구입 내역",
      uiIosCancel: "취소",
      uiIosCamTitle: "코드 교환",
      uiIosCamHint: "기프트 카드를 프레임 안에 맞추세요",
      uiIosManual: "수동으로 코드 입력",
      uiIosBack: "뒤로",
      uiIosEnterHeader: "코드 입력",
      uiIosRedeemBtn: "교환",
      uiIosDownloading: "자동 설치 중...",

      andHeading: "Google Play (Android) 등록 절차",
      andIntro: "Play 스토어 오른쪽 위 프로필 아이콘에서 ‘결제 및 정기 결제’ → ‘코드 사용’으로 들어가면 바로 등록됩니다.",
      andQuickTitle: "웹에서 바로 등록",
      andQuickBody: "설치 화면에서 막히면 브라우저에서 play.google.com/redeem 에 로그인해 코드를 넣어도 휴대폰과 동기화됩니다.",
      andDirectLink: "Google Play 웹 등록 페이지 열기 ↗",
      andStep1Title: "Play 스토어 열고 내 프로필 누르기",
      andStep1Body: "Google Play 스토어를 실행하고 검색창 옆 무지개 테두리 프로필 동그라미를 누릅니다.",
      andStep2Title: "‘결제 및 정기 결제’ 누르기",
      andStep2Body: "가운데에 뜬 Google 계정 메뉴에서 카드 아이콘 옆 ‘결제 및 정기 결제’를 고릅니다.",
      andStep3Title: "‘코드 사용’ 선택하기",
      andStep3Body: "목록 아래쪽 선물 상자 아이콘 옆에 있는 ‘코드 사용’을 눌러 입력 창을 엽니다.",
      andStep4Title: "코드 입력 후 초록 ‘코드 사용’ 누르기",
      andStep4Body: "아래 시트의 초록색 입력칸에 코드를 넣고 ‘코드 사용’ 버튼을 누르면 계정에 바로 등록됩니다.",

      uiAndSearch: "앱 및 게임 검색",
      uiAndForYou: "추천",
      uiAndCharts: "인기 차트",
      uiAndCategories: "카테고리",
      uiAndCategoryTag: "액션 · 인디 · 4.8★",
      uiAndNavGames: "게임",
      uiAndNavApps: "앱",
      uiAndNavSearch: "검색",
      uiAndNavBooks: "도서",
      uiAndManageApps: "앱 및 기기 관리",
      uiAndPayments: "결제 및 정기 결제",
      uiAndProtect: "Play 프로텍트",
      uiAndMethods: "결제 수단",
      uiAndSubs: "정기 결제",
      uiAndHistory: "예산 및 내역",
      uiAndRedeemMenu: "코드 사용",
      uiAndRedeemTitle: "코드 사용",
      uiAndEnterCode: "코드 입력",
      uiAndAcctNote: "player@gmail.com 계정에 등록",
      uiAndRedeemBtn: "코드 사용",

      compareHeading: "스토어별 주의사항 한눈에 보기",
      compareIosTitle: "App Store (iOS)",
      compareIos1: "코드당 1회만 등록 가능 (재사용 불가)",
      compareIos2: "유효기간이 짧습니다 (보통 발급 후 약 28일)",
      compareIos3: "코드가 발급된 국가와 Apple ID 국가가 같아야 함",
      compareIos4: "오류 시 국가 불일치·기간 만료 여부가 가장 잦습니다",
      compareAndTitle: "Google Play (Android)",
      compareAnd1: "앱과 웹(play.google.com/redeem) 모두 지원",
      compareAnd2: "결제 프로필 국가·계정 로그인 상태 확인 필요",
      compareAnd3: "‘이미 사용됨’이면 같은 기기의 다른 Google 계정 확인",
      compareAnd4: "등록 후 설치가 늦으면 Play 스토어를 재실행하세요",
      compareSteamTitle: "PC (Steam) · 준비 중",
      compareSteam1: "Steam 출시와 키 등록 가이드는 준비 중입니다",
      compareSteam2: "모바일(iOS·Android) 코드는 Steam에서 쓸 수 없습니다",
      compareSteam3: "모든 하우스덕 게임은 인게임 코드 입력칸이 없습니다",
      compareSteam4: "등록 실패 화면을 캡처해 아래로 보내면 확인해 드립니다",

      inquiryHeading: "코드가 등록되지 않나요?",
      inquiryLead: "특히 App Store(iOS)는 국가 제한이나 짧은 유효기간 때문에 막히는 일이 많습니다. 아래에서 상황을 고르면 개발자 이메일(support@houseduck.in)로 보낼 문장을 바로 만들어 드립니다.",
      labelPlatform: "스토어 / 기종",
      labelGame: "게임 이름",
      labelSymptom: "발생한 문제",
      labelNote: "추가 메모 (선택 · 사용 국가 또는 받으신 곳, 오류 스크린샷은 메일에 첨부해 주세요)",
      notePlaceholder: "예: 일본 앱스토어 계정 사용 중 / 이벤트로 받음",
      optIos: "App Store (iOS)",
      optAndroid: "Google Play (Android)",
      optSteamSoon: "PC (Steam · 준비 중)",
      optTenkey: "딸깍 서바이벌 (10key Survival)",
      optOtherGame: "기타 하우스덕 게임",
      symUsed: "‘이미 사용된 코드’라고 뜸",
      symRegion: "‘국가 또는 스토어가 맞지 않음’ 오류 (iOS 잦음)",
      symExpired: "유효기간 만료 / 잘못된 코드",
      symDownload: "등록은 됐는데 다운로드가 안 됨",
      symOther: "기타 오류",
      btnOpenMail: "메일 앱으로 문의 보내기",
      btnCopyDraft: "문의 내용 복사하기",
      draftToggle: "생성된 문의 메일 미리보기",
      statusMailOpened: "메일 작성 창을 열었습니다. 오류 화면 스크린샷을 꼭 첨부해 주세요.",
      statusCopied: "문의 내용을 복사했습니다. 메일에 붙여넣어 보내 주세요.",
      statusCopyFail: "자동 복사가 안 되면 아래 미리보기를 직접 복사해 주세요.",

      mailSubjectPrefix: "[프로모션 코드 문의]",
      mailIntro: "안녕하세요, 하우스덕 프로모션 코드 등록 중 문제가 생겨 문의드립니다.",
      mailPlatformLabel: "스토어",
      mailGameLabel: "게임",
      mailSymptomLabel: "증상",
      mailNoteLabel: "메모",
      mailClosing: "(코드 끝 4자리나 받은 곳, 오류 화면 스크린샷을 함께 첨부해 주세요.)",

      footerTenkey: "딸깍 서바이벌",
      footerPrivacy: "개인정보처리방침",
      footerTerms: "이용약관",
      footerSupport: "고객지원"
    },

    ja: {
      pageTitle: "プロモーションコード引換ガイド · House Duck",
      skip: "本文へ移動",
      navTenkey: "ポチサバイバー",
      navHome: "ホーム",
      navSupport: "サポート",
      eyebrow: "HOUSE DUCK · PROMO CODE GUIDE",
      heroTitle: "プロモーションコードの使い方",
      heroLead: "ゲーム内にコード入力欄はありません。お使いのストアアプリで引き換えると、アカウントへゲームが追加されます。",
      heroChipOne: "House Duck全タイトル共通",
      heroChipTwo: "iOS・Android 4ステップ登録",
      keypadLabel: "STORE REDEEM · 1U GUIDE",
      pickLabel: "ご利用の端末を選んでください",
      pickSub: "機種によってストアの画面やメニューの位置が変わります",
      tabIosTitle: "App Store (iOS)",
      tabIosSub: "iPhone・iPad",
      tabAndroidTitle: "Google Play (Android)",
      tabAndroidSub: "Android",
      tabSteamTitle: "PC (Steam)",
      soonBadge: "準備中",

      iosHeading: "App Store（iPhone・iPad）登録手順",
      iosIntro: "ゲームを開く前に App Store アプリ側で登録を済ませると、自動でダウンロードが始まります。",
      iosQuickTitle: "事前の確認",
      iosQuickBody: "App Storeのプロモコードは、発行国と同じ国・地域のApple IDでのみ有効。発行から約28日が期限です。",
      iosStep1Title: "App Store を開いてプロフィールをタップ",
      iosStep1Body: "App Store を立ち上げ、右上にある青い人型アイコンからアカウント画面を開きます。",
      iosStep2Title: "「ギフトカードまたはコードを使う」を選ぶ",
      iosStep2Body: "下から開くアカウント画面の上部で「ギフトカードまたはコードを使う」を選択。",
      iosStep3Title: "「キーボードで入力」を選ぶ",
      iosStep3Body: "カメラ画面が出たら、下の「キーボードで入力」をタップして文字入力欄へ切り替えます。",
      iosStep4Title: "コードを入れて「コードを使う」をタップ",
      iosStep4Body: "受け取ったコードを貼り付けて青い「コードを使う」を押せば、そのままダウンロード開始。",

      uiIosDate: "12月11日 金曜日",
      uiIosToday: "Today",
      uiIosFeatured: "今日のゲーム",
      uiIosGet: "入手",
      uiIosTabToday: "Today",
      uiIosTabGames: "ゲーム",
      uiIosTabApps: "App",
      uiIosTabSearch: "検索",
      uiIosAccount: "アカウント",
      uiIosDone: "完了",
      uiIosRedeemRow: "ギフトカードまたはコードを使う",
      uiIosAddFunds: "アカウントに入金",
      uiIosPurchased: "購入済み",
      uiIosCancel: "キャンセル",
      uiIosCamTitle: "コードを使う",
      uiIosCamHint: "枠内にギフトカードを合わせてください",
      uiIosManual: "キーボードで入力",
      uiIosBack: "戻る",
      uiIosEnterHeader: "コードを入力",
      uiIosRedeemBtn: "コードを使う",
      uiIosDownloading: "自動インストール中...",

      andHeading: "Google Play（Android）登録手順",
      andIntro: "Playストア右上のプロフィール丸アイコンから「お支払いと定期購入」→「コードの利用」へ進む流れです。",
      andQuickTitle: "ブラウザからの直接登録",
      andQuickBody: "端末の画面でうまく進まない場合は、Webの play.google.com/redeem へログインしてコードを入力する方法もあります。",
      andDirectLink: "Google Play Web引換ページを開く ↗",
      andStep1Title: "Playストアを開いてプロフィールをタップ",
      andStep1Body: "Google Play ストアを開き、検索バー右端の4色枠プロフィールアイコンを押します。",
      andStep2Title: "「お支払いと定期購入」をタップ",
      andStep2Body: "中央に開くGoogleアカウントメニューから「お支払いと定期購入」を選択。",
      andStep3Title: "「コードの利用」を選ぶ",
      andStep3Body: "一覧の下部にあるプレゼント箱アイコン「コードの利用」をタップします。",
      andStep4Title: "コードを入れて緑のボタンをタップ",
      andStep4Body: "下部シートの緑枠にコードを貼り付け、「コードの利用」を押せば登録完了。",

      uiAndSearch: "アプリやゲームを検索",
      uiAndForYou: "おすすめ",
      uiAndCharts: "ランキング",
      uiAndCategories: "カテゴリ",
      uiAndCategoryTag: "アクション・インディー・4.8★",
      uiAndNavGames: "ゲーム",
      uiAndNavApps: "アプリ",
      uiAndNavSearch: "検索",
      uiAndNavBooks: "書籍",
      uiAndManageApps: "アプリとデバイスの管理",
      uiAndPayments: "お支払いと定期購入",
      uiAndProtect: "Play プロテクト",
      uiAndMethods: "お支払い方法",
      uiAndSubs: "定期購入",
      uiAndHistory: "予算と履歴",
      uiAndRedeemMenu: "コードの利用",
      uiAndRedeemTitle: "コードの利用",
      uiAndEnterCode: "コードを入力",
      uiAndAcctNote: "player@gmail.com に登録",
      uiAndRedeemBtn: "コードの利用",

      compareHeading: "ストアごとの注意点まとめ",
      compareIosTitle: "App Store (iOS)",
      compareIos1: "コードは1回限り有効（再使用不可）",
      compareIos2: "有効期限が短めです（通常は発行後約28日）",
      compareIos3: "発行国とApple IDの国設定が一致している必要があります",
      compareIos4: "エラー時は国設定の違いか期限切れが最も多い原因です",
      compareAndTitle: "Google Play (Android)",
      compareAnd1: "アプリ版とWeb（play.google.com/redeem）の両方に対応",
      compareAnd2: "お支払いプロファイルの国設定とログイン状態を確認してください",
      compareAnd3: "「使用済み」と出る場合は別Googleアカウントも確認",
      compareAnd4: "登録後に始まらないときはPlayストアを再起動してください",
      compareSteamTitle: "PC (Steam) · 準備中",
      compareSteam1: "Steam配信およびSteamキー登録ガイドは現在準備中です",
      compareSteam2: "モバイル（iOS・Android）のコードはSteamで使えません",
      compareSteam3: "House Duckの全タイトルにゲーム内のコード欄はありません",
      compareSteam4: "エラー時は画面のスクリーンショットを添えてご連絡ください",

      inquiryHeading: "コードが使えないときは",
      inquiryLead: "特に App Store（iOS）は国設定の違いや有効期限切れで止まりやすくなっています。下の項目を選ぶとサポートメール（support@houseduck.in）用の下書きがすぐ作れます。",
      labelPlatform: "ストア / 機種",
      labelGame: "タイトル",
      labelSymptom: "発生した問題",
      labelNote: "補足メモ（任意・ストアの国設定や入手経路、スクリーンショットはメールに添付してください）",
      notePlaceholder: "例：日本のApp Storeを使用中 / イベント配布で入手",
      optIos: "App Store (iOS)",
      optAndroid: "Google Play (Android)",
      optSteamSoon: "PC (Steam · 準備中)",
      optTenkey: "ポチサバイバー (10key Survival)",
      optOtherGame: "その他の House Duck タイトル",
      symUsed: "「すでに使用済み」と表示される",
      symRegion: "「国・地域が合わない」エラーが出る（iOSで多い）",
      symExpired: "有効期限切れ / 無効なコード",
      symDownload: "登録されたがダウンロードが始まらない",
      symOther: "その他のエラー",
      btnOpenMail: "メールアプリで問い合わせる",
      btnCopyDraft: "文面をコピー",
      draftToggle: "送信文面プレビュー",
      statusMailOpened: "メール作成画面を開きました。エラー画面のスクリーンショットを添付してください。",
      statusCopied: "文面をコピーしました。メールに貼り付けてお送りください。",
      statusCopyFail: "自動コピーできない場合は下のプレビューを手動でコピーしてください。",

      mailSubjectPrefix: "[プロモコード問い合わせ]",
      mailIntro: "House Duckのプロモーションコード登録時にエラーが出たためご連絡します。",
      mailPlatformLabel: "ストア",
      mailGameLabel: "タイトル",
      mailSymptomLabel: "症状",
      mailNoteLabel: "補足",
      mailClosing: "（コード末尾4桁や入手経路、エラー画面のスクリーンショットを添えてお送りください。）",

      footerTenkey: "ポチサバイバー",
      footerPrivacy: "プライバシーポリシー",
      footerTerms: "利用規約",
      footerSupport: "サポート"
    },

    en: {
      pageTitle: "Promo Code Redemption Guide · House Duck",
      skip: "Skip to content",
      navTenkey: "10key Survival",
      navHome: "Home",
      navSupport: "Support",
      eyebrow: "HOUSE DUCK · PROMO CODE GUIDE",
      heroTitle: "How to redeem a promo code",
      heroLead: "Do not look for a code box inside the game. Enter your code in the App Store or Google Play app to add the game to your account.",
      heroChipOne: "For all House Duck titles",
      heroChipTwo: "iOS & Android 4-step guide",
      keypadLabel: "STORE REDEEM · 1U GUIDE",
      pickLabel: "Pick your device",
      pickSub: "Menus and layout differ between Apple App Store and Google Play",
      tabIosTitle: "App Store (iOS)",
      tabIosSub: "iPhone · iPad",
      tabAndroidTitle: "Google Play (Android)",
      tabAndroidSub: "Android phones",
      tabSteamTitle: "PC (Steam)",
      soonBadge: "Coming soon",

      iosHeading: "Redeem on App Store (iPhone & iPad)",
      iosIntro: "Redeem inside the App Store app before opening the game. Once accepted, the app begins downloading automatically.",
      iosQuickTitle: "Good to know",
      iosQuickBody: "Paid iOS promo codes must match your Apple ID store country and typically expire about 28 days after generation.",
      iosStep1Title: "Open App Store and tap your profile",
      iosStep1Body: "Launch App Store and tap the blue profile circle in the top-right corner of the Today tab.",
      iosStep2Title: "Tap 'Redeem Gift Card or Code'",
      iosStep2Body: "On the gray Account sheet that slides up, tap the blue 'Redeem Gift Card or Code' row near the top.",
      iosStep3Title: "Choose 'Enter Code Manually'",
      iosStep3Body: "When the camera scanner appears, tap 'Enter Code Manually' at the bottom instead of scanning.",
      iosStep4Title: "Type the code and tap 'Redeem'",
      iosStep4Body: "Paste the full code and tap the solid blue 'Redeem' button to unlock and download the game.",

      uiIosDate: "FRIDAY, DEC 11",
      uiIosToday: "Today",
      uiIosFeatured: "GAME OF THE DAY",
      uiIosGet: "GET",
      uiIosTabToday: "Today",
      uiIosTabGames: "Games",
      uiIosTabApps: "Apps",
      uiIosTabSearch: "Search",
      uiIosAccount: "Account",
      uiIosDone: "Done",
      uiIosRedeemRow: "Redeem Gift Card or Code",
      uiIosAddFunds: "Add Funds to Account",
      uiIosPurchased: "Purchased",
      uiIosCancel: "Cancel",
      uiIosCamTitle: "Redeem Code",
      uiIosCamHint: "Align gift card within frame",
      uiIosManual: "Enter Code Manually",
      uiIosBack: "Back",
      uiIosEnterHeader: "Enter Code",
      uiIosRedeemBtn: "Redeem",
      uiIosDownloading: "Downloading...",

      andHeading: "Redeem on Google Play (Android)",
      andIntro: "Open your 4-color Google profile avatar, go to 'Payments & subscriptions', then tap 'Redeem code'.",
      andQuickTitle: "Or redeem in a browser",
      andQuickBody: "You can also sign into play.google.com/redeem from any browser and the game will sync right to your phone.",
      andDirectLink: "Open Google Play web redeem ↗",
      andStep1Title: "Open Play Store and tap your avatar",
      andStep1Body: "Launch Google Play and tap the rainbow-ringed profile circle at the top-right next to the search bar.",
      andStep2Title: "Tap 'Payments & subscriptions'",
      andStep2Body: "In the centered Google Account card, select 'Payments & subscriptions' next to the card icon.",
      andStep3Title: "Select 'Redeem code'",
      andStep3Body: "Near the bottom of the list, tap 'Redeem code' next to the gift box icon.",
      andStep4Title: "Paste the code and tap green 'Redeem'",
      andStep4Body: "Enter your code in the green-outlined field on the bottom sheet and tap the pill-shaped 'Redeem' button.",

      uiAndSearch: "Search apps & games",
      uiAndForYou: "For you",
      uiAndCharts: "Top charts",
      uiAndCategories: "Categories",
      uiAndCategoryTag: "Action · Indie · 4.8★",
      uiAndNavGames: "Games",
      uiAndNavApps: "Apps",
      uiAndNavSearch: "Search",
      uiAndNavBooks: "Books",
      uiAndManageApps: "Manage apps & device",
      uiAndPayments: "Payments & subscriptions",
      uiAndProtect: "Play Protect",
      uiAndMethods: "Payment methods",
      uiAndSubs: "Subscriptions",
      uiAndHistory: "Budget & history",
      uiAndRedeemMenu: "Redeem code",
      uiAndRedeemTitle: "Redeem code",
      uiAndEnterCode: "Enter code",
      uiAndAcctNote: "Redeem to player@gmail.com",
      uiAndRedeemBtn: "Redeem",

      compareHeading: "Store rules at a glance",
      compareIosTitle: "App Store (iOS)",
      compareIos1: "Single-use only per code (cannot be transferred)",
      compareIos2: "Short validity window (~28 days from generation)",
      compareIos3: "Your Apple ID country must match the code region",
      compareIos4: "Most failures are region mismatches or expired codes",
      compareAndTitle: "Google Play (Android)",
      compareAnd1: "Works in the Play Store app and at play.google.com/redeem",
      compareAnd2: "Check Google payments profile country & signed-in account",
      compareAnd3: "If 'Already redeemed', check other Google accounts on phone",
      compareAnd4: "Restart Play Store if the download takes a moment to appear",
      compareSteamTitle: "PC (Steam) · Coming soon",
      compareSteam1: "Steam release and PC key guide are coming soon",
      compareSteam2: "Mobile codes (iOS/Android) cannot be redeemed on Steam",
      compareSteam3: "House Duck titles never use in-game promo code forms",
      compareSteam4: "Send a screenshot below if a mobile code fails to redeem",

      inquiryHeading: "Code not working?",
      inquiryLead: "App Store codes in particular are picky about store country and expiration dates. Select what happened below to draft an email directly to support@houseduck.in.",
      labelPlatform: "Store / device",
      labelGame: "Game",
      labelSymptom: "What went wrong?",
      labelNote: "Extra details (optional · store country, where you got the code, attach screenshot in email)",
      notePlaceholder: "Example: US App Store account / creator giveaway",
      optIos: "App Store (iOS)",
      optAndroid: "Google Play (Android)",
      optSteamSoon: "PC (Steam · Coming soon)",
      optTenkey: "10key Survival",
      optOtherGame: "Other House Duck game",
      symUsed: "Says 'Code already redeemed'",
      symRegion: "'Wrong country or storefront' error (common on iOS)",
      symExpired: "Code expired or invalid",
      symDownload: "Redeemed OK, but download will not start",
      symOther: "Other issue",
      btnOpenMail: "Open email app",
      btnCopyDraft: "Copy message",
      draftToggle: "Preview email draft",
      statusMailOpened: "Opened your email app. Please attach a screenshot of the error screen.",
      statusCopied: "Copied the draft message to your clipboard.",
      statusCopyFail: "Could not copy automatically. Copy the preview text below.",

      mailSubjectPrefix: "[Promo Code Help]",
      mailIntro: "Hi House Duck team, I hit an error while trying to redeem a promo code.",
      mailPlatformLabel: "Store",
      mailGameLabel: "Game",
      mailSymptomLabel: "Issue",
      mailNoteLabel: "Notes",
      mailClosing: "(Please attach a screenshot of the error or the last 4 digits of your code before sending.)",

      footerTenkey: "10key Survival",
      footerPrivacy: "Privacy Policy",
      footerTerms: "Terms",
      footerSupport: "Support"
    }
  };

  var currentLang = "ko";
  var currentPlatform = "ios";

  function normalizeLang(raw) {
    if (!raw) return null;
    var s = String(raw).toLowerCase().trim();
    if (s.indexOf("ko") === 0) return "ko";
    if (s.indexOf("ja") === 0) return "ja";
    if (s.indexOf("en") === 0) return "en";
    return null;
  }

  function detectInitialLang() {
    try {
      var params = new URLSearchParams(window.location.search);
      var qLang = normalizeLang(params.get("lang"));
      if (qLang) return qLang;
    } catch (_err) {
      /* ignore URLSearchParams error */
    }
    var candidates = [];
    if (Array.isArray(navigator.languages)) {
      candidates = candidates.concat(navigator.languages);
    }
    if (navigator.language) {
      candidates.push(navigator.language);
    }
    for (var i = 0; i < candidates.length; i++) {
      var mapped = normalizeLang(candidates[i]);
      if (mapped) return mapped;
    }
    return "en";
  }

  function detectInitialPlatform() {
    try {
      var params = new URLSearchParams(window.location.search);
      var qp = String(params.get("platform") || "").toLowerCase().trim();
      if (PLATFORMS.indexOf(qp) !== -1) return qp;
    } catch (_err) {
      /* ignore */
    }
    var ua = String(navigator.userAgent || "").toLowerCase();
    if (ua.indexOf("android") !== -1) return "android";
    return "ios";
  }

  function applyLanguage(lang) {
    if (LANGS.indexOf(lang) === -1) lang = "ko";
    currentLang = lang;
    var dict = COPY[lang];
    document.documentElement.lang = lang;
    document.title = dict.pageTitle;

    var nodes = document.querySelectorAll("[data-i18n]");
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var key = el.getAttribute("data-i18n");
      if (key && Object.prototype.hasOwnProperty.call(dict, key)) {
        el.textContent = dict[key];
      }
    }

    var noteEl = document.getElementById("rd-note");
    if (noteEl && dict.notePlaceholder) {
      noteEl.placeholder = dict.notePlaceholder;
    }

    var btns = document.querySelectorAll("[data-lang-target]");
    for (var j = 0; j < btns.length; j++) {
      var b = btns[j];
      b.setAttribute("aria-pressed", b.getAttribute("data-lang-target") === lang ? "true" : "false");
    }

    syncUrlParam("lang", lang);
    updateDraft();
  }

  function setPlatform(platform) {
    if (PLATFORMS.indexOf(platform) === -1) return;
    currentPlatform = platform;

    var tabs = document.querySelectorAll("[data-platform]");
    for (var i = 0; i < tabs.length; i++) {
      var tab = tabs[i];
      if (tab.disabled) continue;
      var active = tab.getAttribute("data-platform") === platform;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", active ? "true" : "false");
    }

    var panels = document.querySelectorAll("[data-platform-panel]");
    for (var j = 0; j < panels.length; j++) {
      var panel = panels[j];
      var show = panel.getAttribute("data-platform-panel") === platform;
      panel.classList.toggle("is-active", show);
      panel.hidden = !show;
    }

    var platSelect = document.getElementById("rd-platform");
    if (platSelect && PLATFORMS.indexOf(platform) !== -1) {
      platSelect.value = platform;
    }

    syncUrlParam("platform", platform);
    updateDraft();
  }

  function syncUrlParam(key, val) {
    try {
      var url = new URL(window.location.href);
      url.searchParams.set(key, val);
      window.history.replaceState(null, "", url.pathname + "?" + url.searchParams.toString() + url.hash);
    } catch (_err) {
      /* ignore */
    }
  }

  function selectedText(selectEl) {
    if (!selectEl || selectEl.selectedIndex < 0) return "";
    return selectEl.options[selectEl.selectedIndex].textContent || "";
  }

  function buildDraftData() {
    var dict = COPY[currentLang];
    var platEl = document.getElementById("rd-platform");
    var gameEl = document.getElementById("rd-game");
    var symEl = document.getElementById("rd-symptom");
    var noteEl = document.getElementById("rd-note");

    var platText = selectedText(platEl);
    var gameText = selectedText(gameEl);
    var symText = selectedText(symEl);
    var noteVal = noteEl ? noteEl.value.trim() : "";

    var subject = dict.mailSubjectPrefix + " " + platText + " - " + symText;
    var lines = [
      dict.mailIntro,
      "",
      dict.mailPlatformLabel + ": " + platText,
      dict.mailGameLabel + ": " + gameText,
      dict.mailSymptomLabel + ": " + symText
    ];
    if (noteVal) {
      lines.push(dict.mailNoteLabel + ": " + noteVal);
    }
    lines.push("", dict.mailClosing);

    return {
      subject: subject,
      body: lines.join("\n")
    };
  }

  function updateDraft() {
    var pre = document.getElementById("rd-draft-preview");
    if (!pre) return;
    var draft = buildDraftData();
    pre.textContent = "To: " + SUPPORT_EMAIL + "\nSubject: " + draft.subject + "\n\n" + draft.body;
  }

  function showStatus(msg) {
    var status = document.getElementById("rd-form-status");
    if (status) {
      status.textContent = msg;
    }
  }

  function init() {
    var initLang = detectInitialLang();
    var initPlatform = detectInitialPlatform();

    var langBtns = document.querySelectorAll("[data-lang-target]");
    for (var i = 0; i < langBtns.length; i++) {
      langBtns[i].addEventListener("click", function (ev) {
        applyLanguage(ev.currentTarget.getAttribute("data-lang-target"));
      });
    }

    var tabs = document.querySelectorAll("[data-platform]");
    for (var j = 0; j < tabs.length; j++) {
      if (tabs[j].disabled) continue;
      tabs[j].addEventListener("click", function (ev) {
        setPlatform(ev.currentTarget.getAttribute("data-platform"));
      });
    }

    var formFields = ["rd-platform", "rd-game", "rd-symptom", "rd-note"];
    for (var k = 0; k < formFields.length; k++) {
      var field = document.getElementById(formFields[k]);
      if (field) {
        field.addEventListener("change", updateDraft);
        field.addEventListener("input", updateDraft);
      }
    }

    var openMailBtn = document.getElementById("rd-open-mail");
    if (openMailBtn) {
      openMailBtn.addEventListener("click", function () {
        var draft = buildDraftData();
        var href =
          "mailto:" +
          SUPPORT_EMAIL +
          "?subject=" +
          encodeURIComponent(draft.subject) +
          "&body=" +
          encodeURIComponent(draft.body);
        showStatus(COPY[currentLang].statusMailOpened);
        window.location.href = href;
      });
    }

    var copyBtn = document.getElementById("rd-copy-draft");
    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        var draft = buildDraftData();
        var text = "To: " + SUPPORT_EMAIL + "\nSubject: " + draft.subject + "\n\n" + draft.body;
        if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
          navigator.clipboard
            .writeText(text)
            .then(function () {
              showStatus(COPY[currentLang].statusCopied);
            })
            .catch(function () {
              showStatus(COPY[currentLang].statusCopyFail);
            });
        } else {
          showStatus(COPY[currentLang].statusCopyFail);
        }
      });
    }

    applyLanguage(initLang);
    setPlatform(initPlatform);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
