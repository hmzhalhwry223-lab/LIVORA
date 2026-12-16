
@import url('https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;600;700;800;900&display=swap');

:root {
  font-family: 'Tajawal', sans-serif;
  color: #effaf3;
  background: #050b08;
  font-synthesis: none;
  text-rendering: optimizeLegibility;

  --bg: #050b08;
  --surface: #0b1510;
  --surface-2: #101e16;
  --surface-3: #14251a;
  --border: rgba(150, 207, 171, .13);
  --muted: #82998a;
  --green: #65e6a0;
  --green-bright: #8af5b6;
  --green-dark: #123e29;
  --danger: #ff7590;
  --radius: 17px;
}

* {
  box-sizing: border-box;
}

html {
  width: 100%;
  min-width: 320px;
  min-height: 100%;
  scroll-behavior: smooth;
  overflow-x: hidden;
}

body {
  margin: 0;
  width: 100%;
  min-width: 320px;
  min-height: 100vh;
  overflow-x: hidden;
  background: var(--bg);
}

body,
button,
input,
textarea,
select {
  font-family: 'Tajawal', sans-serif;
}

button,
input,
textarea,
select {
  font-size: inherit;
}

button {
  appearance: none;
  -webkit-appearance: none;
  cursor: pointer;
  color: inherit;
  background: transparent;
  border: 0;
  -webkit-tap-highlight-color: transparent;
}

button:focus-visible,
input:focus-visible,
textarea:focus-visible,
select:focus-visible {
  outline: 2px solid var(--green);
  outline-offset: 3px;
}

button:disabled {
  cursor: not-allowed;
  opacity: .5;
}

svg {
  display: block;
  flex-shrink: 0;
}

#root {
  width: 100%;
  min-height: 100vh;
  overflow-x: clip;
}

.app {
  position: relative;
  width: 100%;
  min-height: 100vh;
  padding-bottom: 25px;
  overflow-x: clip;
  color: #effaf3;
  background:
    radial-gradient(ellipse at 50% -25%, rgba(29,117,67,.19), transparent 55%),
    radial-gradient(ellipse at 100% 45%, rgba(15,76,43,.09), transparent 45%),
    var(--bg);
}

/* HEADER */

.topbar {
  position: sticky;
  top: 0;
  z-index: 50;
  width: 100%;
  min-height: 76px;
  padding: 0 max(calc((100% - 1450px) / 2), 4%);
  display: flex;
  align-items: center;
  gap: 24px;
  background: rgba(5,12,8,.96);
  border-bottom: 1px solid var(--border);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
}

.brand {
  display: flex;
  align-items: center;
  gap: 11px;
  flex-shrink: 0;
  color: #fff;
  padding: 0;
}

.brand-mark {
  width: 43px;
  height: 43px;
  display: grid;
  place-items: center;
  border-radius: 14px;
  color: #042012;
  background: linear-gradient(145deg,#b3ffd0,#38cb83);
  box-shadow: 0 0 25px rgba(65,221,137,.2);
  font-size: 26px;
  font-weight: 900;
}

.brand-name {
  font-size: 21px;
  font-weight: 900;
  letter-spacing: 3px;
}

.top-search {
  width: min(420px, 38vw);
  min-width: 0;
  height: 43px;
  margin-inline: auto;
  padding: 0 14px;
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--muted);
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: 13px;
  transition: border-color .2s, box-shadow .2s;
}

.top-search:focus-within {
  border-color: rgba(101,230,160,.55);
  box-shadow: 0 0 0 3px rgba(101,230,160,.07);
}

.top-search input {
  width: 100%;
  min-width: 0;
  height: 100%;
  padding: 0;
  color: #fff;
  background: transparent;
  border: 0;
  outline: none;
  font-size: 14px;
}

.top-search input::placeholder {
  color: #748a7b;
}

.top-search button {
  width: 27px;
  height: 27px;
  display: grid;
  place-items: center;
  padding: 0;
  color: var(--muted);
  background: transparent;
  border: 0;
  border-radius: 7px;
}

.top-search button:hover {
  color: var(--green-bright);
  background: rgba(101,230,160,.1);
}

.top-actions {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
}

.language-picker {
  position: relative;
  height: 41px;
  display: flex;
  align-items: center;
}

.language-picker-trigger {
  height: 41px;
  max-width: 170px;
  padding: 0 11px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: #c4dfce;
  background: linear-gradient(145deg, #10251a, #0a1710);
  border: 1px solid rgba(101,230,160,.2);
  border-radius: 12px;
  font: inherit;
  font-size: 12px;
  cursor: pointer;
  transition: .18s ease;
}
.language-picker-trigger:hover,
.language-picker-trigger[aria-expanded="true"] {
  border-color: rgba(101,230,160,.5);
  background: #123321;
  color: #8af5b6;
}
.language-picker-trigger > span {
  max-width: 90px;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.language-picker-trigger > svg:last-child { transition: transform .18s ease; }
.language-picker-trigger .language-chevron-open { transform: rotate(180deg); }
 .language-menu-dismiss {
  position: fixed !important;
  inset: 0;
  z-index: 1600;
  border: 0;
  padding: 0;
  background: transparent;
}
.language-menu {
  position: fixed !important;
  top: 82px;
  inset-inline-end: 12px;
  z-index: 1601;
  width: min(250px, calc(100vw - 24px));
  max-height: min(68dvh, 520px);
  display: flex !important;
  flex-direction: column !important;
  align-items: stretch !important;
  overflow-x: hidden;
  overflow-y: auto;
  padding: 8px;
  border: 1px solid rgba(101,230,160,.24);
  border-radius: 17px;
  background: linear-gradient(160deg, #10251a, #07130e 78%);
  box-shadow: 0 20px 55px rgba(0,0,0,.68), inset 0 1px rgba(255,255,255,.035);
  animation: languageMenuIn .16s ease-out;
}
 .language-menu-heading {
  width: 100%;
  min-height: 38px;
  flex: 0 0 auto;
  display: flex !important;
  padding: 0 10px;
  display: flex;
  align-items: center;
  gap: 8px;
  color: #7fba98;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: .04em;
  border-bottom: 1px solid rgba(255,255,255,.07);
  margin-bottom: 5px;
}
 .language-menu-option {
  width: 100%;
  min-height: 42px;
  flex: 0 0 42px;
  display: flex !important;
  padding: 0 11px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  border: 1px solid transparent;
  border-radius: 10px;
  background: transparent;
  color: #d4e6da;
  font: inherit;
  font-size: 13px;
  text-align: start;
  cursor: pointer;
  transition: .16s ease;
}
.language-menu-option:hover { background: rgba(101,230,160,.08); color: #9af5bd; }
.language-menu-option.active {
  border-color: rgba(101,230,160,.17);
  background: rgba(56,217,149,.12);
  color: #8af5b6;
  font-weight: 800;
}
@keyframes languageMenuIn {
  from { opacity: 0; transform: translateY(-5px); }
  to { opacity: 1; transform: translateY(0); }
}

.icon-button {
  width: 42px;
  height: 42px;
  display: grid;
  place-items: center;
  position: relative;
  flex-shrink: 0;
  padding: 0;
  color: #c6ddce;
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: 13px;
  transition: .2s ease;
}

.icon-button:hover {
  color: var(--green-bright);
  background: #17291e;
  border-color: rgba(101,230,160,.4);
}

.notification-dot {
  position: absolute;
  top: 8px;
  inset-inline-end: 9px;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--green);
  box-shadow: 0 0 10px var(--green);
}

.profile-avatar {
  width: 43px;
  height: 43px;
  display: grid;
  place-items: center;
  padding: 0;
  color: #052013;
  background: linear-gradient(145deg,#aaffc9,#2ac47a);
  border: 1px solid rgba(122,245,171,.5);
  border-radius: 14px;
  font-size: 23px;
  font-weight: 900;
}

/* MOBILE MENU */

.mobile-menu-button,
.mobile-menu-panel {
  display: none;
}

.mobile-menu-panel button {
  width: 100%;
  min-height: 46px;
  padding: 10px 13px;
  display: flex;
  align-items: center;
  gap: 12px;
  color: #c6ddce;
  background: transparent;
  border: 0;
  border-radius: 10px;
  text-align: start;
}

.mobile-menu-panel button:hover {
  color: var(--green-bright);
  background: rgba(80,207,129,.1);
}

/* MAIN LAYOUT */

.layout {
  width: min(1450px, 92%);
  margin: 35px auto;
  display: grid;
  grid-template-columns: 225px minmax(0,1fr) 255px;
  gap: 28px;
  align-items: start;
}

.sidebar,
.right-rail {
  position: sticky;
  top: 105px;
  align-self: start;
}

.main-content {
  width: 100%;
  min-width: 0;
}

/* SIDEBAR */

.sidebar-community {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 0 5px 35px;
}

.sidebar-logo {
  width: 43px;
  height: 43px;
  display: grid;
  place-items: center;
  border-radius: 15px;
  color: #042012;
  background: linear-gradient(145deg,#b3ffd0,#38cb83);
  font-size: 26px;
  font-weight: 900;
}

.sidebar-community strong {
  display: block;
  font-size: 17px;
  letter-spacing: 2px;
}

.sidebar-community small {
  display: block;
  margin-top: 3px;
  color: var(--muted);
  font-size: 9px;
  letter-spacing: 1.4px;
}

.sidebar-label {
  margin: 0 12px 13px;
  color: #779180;
  font-size: 12px;
  font-weight: 700;
}

.nav-item {
  width: 100%;
  min-height: 48px;
  margin: 5px 0;
  padding: 0 14px;
  display: flex;
  align-items: center;
  gap: 13px;
  color: #9aafa1;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 13px;
  text-align: start;
  transition: .2s ease;
}

.nav-item:hover {
  color: var(--green-bright);
  background: rgba(80,207,129,.07);
}

.nav-item.selected {
  color: var(--green-bright);
  background: linear-gradient(90deg,rgba(51,173,103,.17),rgba(51,173,103,.04));
  border-color: rgba(101,230,160,.12);
  box-shadow: inset 3px 0 0 var(--green);
}

.primary-button {
  min-height: 44px;
  padding: 0 17px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  color: #052013;
  background: linear-gradient(120deg,#9af6bc,#51d78c);
  border: 1px solid transparent;
  border-radius: 12px;
  font-weight: 800;
  transition: .2s ease;
  box-shadow: 0 5px 20px rgba(67,215,132,.11);
}

.primary-button:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 8px 25px rgba(67,215,132,.22);
}

.sidebar-create {
  width: 100%;
  margin-top: 22px;
  min-height: 48px;
}

.sidebar-bottom {
  margin-top: 30px;
  padding: 19px 8px;
  display: flex;
  align-items: center;
  gap: 9px;
  border-top: 1px solid var(--border);
  color: #779180;
  font-size: 11px;
  letter-spacing: 1px;
}

/* WELCOME */

.welcome-card {
  min-height: 255px;
  padding: 37px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  position: relative;
  overflow: hidden;
  isolation: isolate;
  border: 1px solid rgba(101,230,160,.19);
  border-radius: 23px;
  background: linear-gradient(115deg,rgba(13,54,33,.96),rgba(7,25,17,.98));
  box-shadow: 0 15px 45px rgba(0,0,0,.15);
}

.welcome-card::before {
  content: "";
  position: absolute;
  width: 280px;
  height: 280px;
  top: -160px;
  inset-inline-end: 12%;
  border-radius: 50%;
  border: 1px solid rgba(126,243,172,.12);
  box-shadow: 0 0 0 35px rgba(126,243,172,.025),
              0 0 0 70px rgba(126,243,172,.018);
  z-index: -1;
}

.welcome-copy {
  max-width: 590px;
  min-width: 0;
  position: relative;
  z-index: 2;
}

.eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: #9af4bc;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 1px;
}

.welcome-card h1 {
  margin: 19px 0 12px;
  font-size: clamp(26px,3vw,39px);
  font-weight: 900;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.welcome-card p {
  margin: 0;
  color: #a8c5b2;
  font-size: 15px;
  line-height: 1.9;
}

.welcome-tags {
  display: flex;
  gap: 9px;
  margin-top: 23px;
  flex-wrap: wrap;
}

.welcome-tags span {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 7px 10px;
  color: #a5e7bc;
  border: 1px solid rgba(126,243,172,.15);
  background: rgba(87,193,125,.07);
  border-radius: 30px;
  font-size: 9px;
  letter-spacing: 1px;
}

.orb {
  width: 145px;
  height: 145px;
  flex: 0 0 145px;
  display: grid;
  place-items: center;
  position: relative;
  z-index: 2;
  border: 1px solid rgba(148,255,190,.4);
  border-radius: 50%;
  background: radial-gradient(circle at 35% 25%,#55e99a,#137144 52%,#052518 82%);
  color: #d8ffe7;
  font-size: 67px;
  font-weight: 900;
  box-shadow: 0 0 45px rgba(51,212,119,.2),
              inset 0 0 35px rgba(0,0,0,.2);
}

.orb::after {
  content: "";
  position: absolute;
  inset: 10px;
  border: 1px solid rgba(255,255,255,.12);
  border-radius: 50%;
}

.welcome-glow {
  position: absolute;
  width: 180px;
  height: 180px;
  bottom: -140px;
  inset-inline-start: 30%;
  background: #1b9856;
  filter: blur(85px);
  opacity: .35;
  pointer-events: none;
}

/* STORIES */

.stories-section {
  margin-top: 29px;
  padding: 22px 23px;
  border: 1px solid var(--border);
  border-radius: 19px;
  background: rgba(11,21,15,.8);
}

.section-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.section-heading h3 {
  margin: 0;
  font-size: 17px;
}

.section-kicker {
  display: block;
  margin-bottom: 5px;
  color: #71957e;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 1.6px;
}

.live-indicator {
  display: flex;
  align-items: center;
  gap: 7px;
  color: #94c5a5;
  font-size: 10px;
  letter-spacing: .7px;
}

.live-indicator i {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #5ee997;
  box-shadow: 0 0 10px #5ee997;
}

.stories-row {
  display: flex;
  gap: 22px;
  margin-top: 22px;
  overflow-x: auto;
  scrollbar-width: none;
}

.stories-row::-webkit-scrollbar {
  display: none;
}

.story {
  min-width: 66px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 0;
  color: #c9ddd0;
  background: transparent;
  border: 0;
}

.story-ring {
  width: 59px;
  height: 59px;
  display: grid;
  place-items: center;
  padding: 3px;
  border-radius: 50%;
  background: linear-gradient(145deg,#a5ffc4,#159454,#17432d);
  box-shadow: 0 0 17px rgba(65,220,133,.13);
  transition: transform .2s ease;
}

.story:hover .story-ring {
  transform: scale(1.07);
}

.story-ring > span {
  width: 100%;
  height: 100%;
  display: grid;
  place-items: center;
  border: 3px solid #0b1510;
  border-radius: 50%;
  color: #a6f5bf;
  background: #122d1e;
  font-size: 19px;
  font-weight: 800;
}

.story small {
  font-size: 11px;
  color: #a2b8a8;
  white-space: nowrap;
}

/* FEED */

.feed-heading {
  margin: 35px 2px 19px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.feed-heading h2 {
  margin: 4px 0 5px;
  font-size: 23px;
  font-weight: 900;
}

.feed-heading p {
  margin: 0;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.7;
}

.feed-heading .primary-button {
  flex-shrink: 0;
}

.feed {
  display: flex;
  flex-direction: column;
  gap: 17px;
}

.post-card {
  min-width: 0;
  padding: 23px;
  border: 1px solid var(--border);
  border-radius: 19px;
  background: linear-gradient(145deg,#0d1811,#09110c);
  transition: border-color .25s, transform .25s;
}

.post-card:hover {
  border-color: rgba(101,230,160,.27);
  transform: translateY(-2px);
}

.post-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.post-user {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.post-avatar {
  width: 44px;
  height: 44px;
  flex: 0 0 44px;
  display: grid;
  place-items: center;
  border-radius: 15px;
  color: #062316;
  background: linear-gradient(145deg,#a6ffcb,#34c981);
  font-size: 20px;
  font-weight: 900;
}

.post-user-info {
  min-width: 0;
}

.post-user-info strong {
  display: block;
  font-size: 14px;
  overflow-wrap: anywhere;
}

.post-user-info small {
  display: block;
  margin-top: 4px;
  color: #82988a;
  font-size: 11px;
  overflow-wrap: anywhere;
}

.post-user-info small span {
  padding: 0 4px;
}

.post-header .icon-button {
  width: 36px;
  height: 36px;
  border: 0;
  background: transparent;
}

.post-header .icon-button:hover {
  background: rgba(90,221,136,.08);
}

.more-button {
  color: #9cb2a3;
}

.post-text {
  margin: 22px 0;
  color: #e0ece4;
  font-size: 15px;
  line-height: 1.95;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.post-stats {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  padding: 13px 0;
  color: #8da395;
  font-size: 12px;
  border-bottom: 1px solid var(--border);
}

.post-actions {
  display: flex;
  align-items: center;
  justify-content: space-around;
  gap: 5px;
  padding-top: 13px;
}

.post-actions button {
  flex: 1 1 0;
  min-width: 0;
  min-height: 39px;
  padding: 0 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  color: #9cb2a3;
  background: transparent;
  border: 0;
  border-radius: 10px;
  font-size: 12px;
  transition: .2s ease;
}

.post-actions button:hover {
  color: var(--green-bright);
  background: rgba(90,221,136,.08);
}

.post-actions button.liked {
  color: var(--danger);
}

.post-actions button.saved {
  color: var(--green-bright);
}

/* RIGHT SIDEBAR */

.rail-card {
  overflow: hidden;
  margin-bottom: 18px;
  padding: 18px;
  border: 1px solid var(--border);
  border-radius: 17px;
  background: #0c1710;
}

.rail-cover {
  height: 65px;
  margin: -18px -18px 0;
  background:
    radial-gradient(circle at 70% 50%,rgba(120,247,162,.45),transparent 40%),
    linear-gradient(120deg,#123c26,#0a1710);
}

.rail-avatar {
  width: 49px;
  height: 49px;
  margin-top: -24px;
  position: relative;
  display: grid;
  place-items: center;
  border: 3px solid #0c1710;
  border-radius: 16px;
  color: #062316;
  background: linear-gradient(145deg,#aaffca,#36c981);
  font-size: 23px;
  font-weight: 900;
}

.profile-rail > strong {
  display: block;
  margin-top: 10px;
  letter-spacing: 1.5px;
}

.profile-rail > small {
  display: block;
  margin-top: 5px;
  color: var(--muted);
  font-size: 9px;
}

.profile-rail p {
  color: #9cb4a3;
  font-size: 12px;
  line-height: 1.8;
}

.rail-divider {
  height: 1px;
  margin: 15px 0;
  background: var(--border);
}

.rail-stat {
  display: flex;
  justify-content: space-between;
  color: #90a998;
  font-size: 12px;
}

.rail-stat strong {
  color: var(--green);
  font-size: 20px;
}

.rail-heading {
  display: flex;
  align-items: center;
  gap: 9px;
  margin-bottom: 16px;
  color: var(--green-bright);
}

.rail-heading strong {
  color: #e6f3e9;
  font-size: 14px;
}

.trend-item {
  width: 100%;
  padding: 12px 0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  text-align: start;
  border: 0;
  border-top: 1px solid var(--border);
  background: transparent;
  color: #b5c8ba;
}

.trend-item span {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.trend-item small {
  color: #738c7c;
  font-size: 9px;
}

.trend-item strong {
  font-size: 13px;
}

.trend-item svg {
  color: #68d996;
}

.trend-item:hover strong {
  color: var(--green-bright);
}

.rail-footer {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  padding: 10px;
  color: #71887a;
  font-size: 10px;
}

.rail-footer small {
  width: 100%;
}

/* EMPTY STATES */

.empty-state {
  min-height: 220px;
  padding: 30px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  text-align: center;
  border: 1px dashed rgba(101,230,160,.24);
  border-radius: 19px;
  color: #89cba2;
  background: rgba(12,28,17,.55);
}

.empty-state h3 {
  margin: 14px 0 7px;
  color: #e7f4eb;
}

.empty-state p {
  max-width: 420px;
  color: var(--muted);
  line-height: 1.8;
  font-size: 13px;
}

.page-empty {
  margin-top: 15px;
}

.empty-icon {
  width: 52px;
  height: 52px;
  display: grid;
  place-items: center;
  border-radius: 16px;
  color: var(--green-bright);
  background: rgba(80,207,129,.1);
}

/* CREATE POST MODAL */

.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 100;
  padding: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0,0,0,.78);
  backdrop-filter: blur(9px);
  -webkit-backdrop-filter: blur(9px);
}

.create-modal {
  width: min(520px,100%);
  max-height: min(90vh,750px);
  overflow-y: auto;
  padding: 24px;
  border: 1px solid rgba(101,230,160,.24);
  border-radius: 21px;
  background: #0c1710;
  box-shadow: 0 25px 100px rgba(0,0,0,.55);
  animation: modal-in .2s ease;
}

@keyframes modal-in {
  from {
    opacity: 0;
    transform: translateY(15px) scale(.98);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 18px;
  border-bottom: 1px solid var(--border);
}

.modal-header h3 {
  margin: 4px 0 0;
  font-size: 19px;
}

.composer-user {
  margin: 19px 0;
  display: flex;
  align-items: center;
  gap: 11px;
}

.composer-user strong,
.composer-user small {
  display: block;
}

.composer-user strong {
  font-size: 13px;
}

.composer-user small {
  margin-top: 4px;
  color: var(--muted);
  font-size: 11px;
}

.create-modal textarea {
  width: 100%;
  min-height: 155px;
  resize: vertical;
  padding: 16px;
  border: 1px solid var(--border);
  border-radius: 13px;
  color: #effaf3;
  background: #07100b;
  outline: none;
  line-height: 1.8;
  font-size: 14px;
}

.create-modal textarea:focus {
  border-color: rgba(101,230,160,.5);
}

.create-modal textarea::placeholder {
  color: #718778;
}

.modal-footer {
  margin-top: 18px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.modal-footer > span {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #94cba7;
  font-size: 12px;
}

/* NOTIFICATION MESSAGE */

.toast-message {
  position: fixed;
  z-index: 120;
  bottom: 30px;
  inset-inline-end: 30px;
  max-width: calc(100% - 30px);
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 20px;
  color: #dfffea;
  background: #123a26;
  border: 1px solid rgba(101,230,160,.3);
  border-radius: 13px;
  box-shadow: 0 10px 40px rgba(0,0,0,.35);
  animation: modal-in .2s ease;
}

/* MOBILE NAVIGATION */

.mobile-nav {
  display: none;
}

/* TABLET */

@media (max-width: 1100px) {
  .layout {
    grid-template-columns: 190px minmax(0,1fr);
    gap: 20px;
  }

  .right-rail {
    display: none;
  }

  .topbar {
    gap: 18px;
  }
}

/* MOBILE */

@media (max-width: 700px) {
  .app {
    /* Reserve the same lower browser-safe area as the reference layout */
    padding-bottom: calc(150px + env(safe-area-inset-bottom));
  }

  .topbar {
    min-height: 62px;
    height: 62px;
    padding: 0 10px;
    gap: 8px;
  }

  .mobile-menu-button {
    width: 35px;
    height: 35px;
    display: grid;
    flex: 0 0 35px;
  }

  .brand {
    gap: 6px;
  }

  .brand-mark {
    width: 33px;
    height: 33px;
    border-radius: 10px;
    font-size: 20px;
  }

  .brand-name {
    font-size: 14px;
    letter-spacing: .8px;
  }

  .top-search {
    width: auto;
    flex: 1 1 70px;
    min-width: 0;
    max-width: none;
    height: 35px;
    margin: 0;
    padding: 0 7px;
    gap: 5px;
  }

  .top-search > svg {
    width: 15px;
    height: 15px;
  }

  .top-search input {
    font-size: 10px;
  }

  .top-actions {
    flex: 0 0 auto;
    gap: 5px;
  }

  .language-picker,
  .language-picker-trigger {
    height: 34px;
  }

  .language-picker-trigger {
    max-width: 88px;
    padding: 0 6px;
    gap: 4px;
    font-size: 10px;
  }
  .language-picker-trigger > svg:first-child { width: 14px; height: 14px; }
  .language-picker-trigger > svg:last-child { width: 11px; height: 11px; }
  .language-picker-trigger > span { max-width: 43px; }
  .language-menu { width: 215px; max-height: min(68vh, 470px); }

  .notification-button {
    width: 34px;
    height: 34px;
  }

  .top-actions .icon-button {
    width: 34px;
    height: 34px;
  }

  .profile-avatar {
    width: 34px;
    height: 34px;
    border-radius: 10px;
    font-size: 17px;
  }

  .mobile-menu-panel {
    position: fixed;
    top: 69px;
    inset-inline-start: 10px;
    z-index: 70;
    width: min(260px, calc(100vw - 20px));
    padding: 12px;
    display: flex;
    flex-direction: column;
    gap: 5px;
    background: #0b1710;
    border: 1px solid var(--border);
    border-radius: 16px;
    box-shadow: 0 15px 45px rgba(0,0,0,.4);
  }

  .layout {
    display: block;
    width: calc(100% - 24px);
    max-width: 100%;
    margin: 16px auto 25px;
  }

  .sidebar,
  .right-rail {
    display: none;
  }

  .main-content {
    width: 100%;
    min-width: 0;
  }

  .welcome-card {
    min-height: 185px;
    padding: 19px 15px;
    gap: 8px;
    border-radius: 17px;
  }

  .welcome-copy {
    flex: 1;
    min-width: 0;
  }

  .welcome-card h1 {
    margin: 12px 0 7px;
    font-size: clamp(19px,5vw,25px);
    line-height: 1.45;
  }

  .welcome-card p {
    max-width: 260px;
    font-size: 12px;
    line-height: 1.8;
  }

  .eyebrow {
    font-size: 10px;
  }

  .orb {
    width: 65px;
    height: 65px;
    flex: 0 0 65px;
    font-size: 29px;
  }

  .orb::after {
    inset: 5px;
  }

  .welcome-tags {
    margin-top: 13px;
    gap: 5px;
  }

  .welcome-tags span {
    padding: 5px 7px;
    font-size: 8px;
  }

  .stories-section {
    margin-top: 16px;
    padding: 15px;
    border-radius: 15px;
  }

  .section-heading h3 {
    font-size: 15px;
  }

  .live-indicator {
    font-size: 8px;
  }

  .stories-row {
    gap: 16px;
    margin-top: 15px;
  }

  .story {
    min-width: 55px;
  }

  .story-ring {
    width: 51px;
    height: 51px;
  }

  .story small {
    font-size: 10px;
  }

  .feed-heading {
    margin: 23px 0 14px;
    align-items: center;
    gap: 8px;
  }

  .feed-heading h2 {
    font-size: 18px;
  }

  .feed-heading p {
    max-width: 200px;
    font-size: 10px;
  }

  .feed-heading .primary-button {
    min-height: 38px;
    padding: 0 9px;
    gap: 4px;
    font-size: 10px;
    white-space: nowrap;
  }

  .feed {
    gap: 12px;
  }

  .post-card {
    padding: 14px;
    border-radius: 15px;
  }

  .post-avatar {
    width: 38px;
    height: 38px;
    flex-basis: 38px;
    border-radius: 12px;
  }

  .post-user-info strong {
    font-size: 12px;
  }

  .post-user-info small {
    font-size: 10px;
  }

  .post-text {
    margin: 16px 0;
    font-size: 13px;
    line-height: 1.9;
  }

  .post-stats {
    padding: 10px 0;
    font-size: 10px;
  }

  .post-actions {
    padding-top: 8px;
    gap: 2px;
  }

  .post-actions button {
    min-height: 35px;
    padding: 0 3px;
    gap: 4px;
    font-size: 10px;
    white-space: nowrap;
  }

  .post-actions button svg {
    width: 16px;
    height: 16px;
  }

  .mobile-nav {
    position: fixed;
    inset-inline: 0;
    /* Keep navigation closer to the bottom edge while respecting device safe area */
    bottom: max(48px, env(safe-area-inset-bottom));
    z-index: 100;
    width: 100%;
    min-height: 65px;
    padding: 7px 3px;
    display: flex;
    align-items: center;
    justify-content: space-around;
    background: rgba(5,13,8,.97);
    border-top: 1px solid rgba(101,230,160,.15);
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
  }

  .mobile-nav button {
    flex: 1;
    min-width: 0;
    min-height: 44px;
    padding: 3px 1px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    color: #718a79;
    background: transparent;
    border: 0;
    border-radius: 10px;
  }

  .mobile-nav button small {
    font-size: 9px;
    white-space: nowrap;
  }

  .mobile-nav button.mobile-selected {
    color: #83edaa;
  }

  .mobile-nav button.mobile-selected svg {
    filter: drop-shadow(0 0 6px rgba(101,230,160,.4));
  }

  .modal-backdrop {
    padding: 12px;
  }

  .create-modal {
    width: 100%;
    max-width: 520px;
    max-height: 88dvh;
    padding: 18px;
    border-radius: 17px;
  }

  .create-modal textarea {
    min-height: 130px;
  }

  .toast-message {
    bottom: calc(76px + env(safe-area-inset-bottom));
    inset-inline: 12px;
    max-width: none;
    justify-content: center;
    padding: 12px;
    font-size: 12px;
  }

  .empty-state {
    min-height: 185px;
    padding: 20px;
  }
}

/* SMALL PHONES */

@media (max-width: 380px) {
  .topbar {
    gap: 5px;
    padding-inline: 7px;
  }

  .mobile-menu-button {
    width: 32px;
    height: 32px;
    flex-basis: 32px;
  }

  .brand {
    gap: 4px;
  }

  .brand-mark {
    width: 29px;
    height: 29px;
    font-size: 18px;
  }

  .brand-name {
    font-size: 12px;
    letter-spacing: .3px;
  }

  .top-search {
    padding-inline: 5px;
  }

  .top-search input {
    font-size: 9px;
  }

  .language-picker {
    padding-inline: 3px;
  }

  .language-picker select {
    max-width: 47px;
    font-size: 9px;
  }

  .notification-button {
    width: 31px;
    height: 31px;
  }

  .profile-avatar {
    display: none;
  }

  .welcome-card {
    padding: 16px 12px;
  }

  .welcome-card h1 {
    font-size: 19px;
  }

  .orb {
    width: 56px;
    height: 56px;
    flex-basis: 56px;
    font-size: 25px;
  }

  .post-card {
    padding: 12px;
  }

  .post-actions button {
    font-size: 9px;
    gap: 3px;
  }
}

/* TOUCH DEVICES */

@media (hover: none) and (pointer: coarse) {
  button,
  select {
    touch-action: manipulation;
  }

  .post-card:hover {
    transform: none;
  }

  .primary-button:hover:not(:disabled) {
    transform: none;
  }
}

/* ACCESSIBILITY */

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    scroll-behavior: auto !important;
    animation-duration: .01ms !important;
    transition-duration: .01ms !important;
  }
}


/* PRIVATE MESSAGING */
.chat-page {
  width: 100%;
  max-width: 850px;
  min-height: 520px;
  margin: 0 auto;
  padding: 18px 0 40px;
}
.chat-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  margin-bottom: 22px;
}
.chat-heading h2 {
  margin: 5px 0;
  font-size: clamp(24px, 5vw, 31px);
  font-weight: 900;
}
.chat-heading p {
  margin: 0;
  color: #91a99a;
  font-size: 13px;
}
.chat-back-button {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 10px 13px;
  border: 1px solid rgba(101,230,160,.18);
  border-radius: 11px;
  background: #0d1c14;
  color: #9de9bb;
  font-size: 12px;
}
.chat-layout,.chat-window {
  overflow: hidden;
  border: 1px solid rgba(130,190,150,.14);
  border-radius: 20px;
  background: linear-gradient(145deg,rgba(14,31,21,.96),rgba(6,16,10,.98));
  box-shadow: 0 16px 45px rgba(0,0,0,.16);
}
.chat-search-box {
  min-height: 54px;
  margin: 15px;
  padding: 0 14px;
  display: flex;
  align-items: center;
  gap: 10px;
  border: 1px solid rgba(101,230,160,.16);
  border-radius: 13px;
  background: rgba(3,11,7,.62);
  color: #7fb998;
}
.chat-search-box input,.chat-composer input {
  width: 100%;
  min-width: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: #effaf3;
  font: inherit;
  font-size: 14px;
}
.chat-search-box input::placeholder,.chat-composer input::placeholder { color: #718879; }
.chat-search-results,.chat-conversation-list {
  display: flex;
  flex-direction: column;
  padding: 0 15px 12px;
}
.chat-search-results button,.chat-conversation-list button {
  width: 100%;
  min-height: 70px;
  padding: 10px 8px;
  display: flex;
  align-items: center;
  gap: 12px;
  border-bottom: 1px solid rgba(255,255,255,.055);
  color: #dff4e7;
  text-align: start;
}
.chat-search-results button:hover,.chat-conversation-list button:hover { background: rgba(101,230,160,.055); }
.chat-search-results button > span:nth-child(2),.chat-conversation-meta {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 4px;
}
.chat-search-results small,.chat-conversation-meta small,.chat-contact small {
  color: #82998a;
  font-size: 11px;
}
.chat-avatar {
  width: 43px;
  height: 43px;
  flex: 0 0 43px;
  display: grid;
  place-items: center;
  border-radius: 14px;
  background: linear-gradient(145deg,#b3ffd0,#38cb83);
  color: #042012;
  font-size: 19px;
  font-weight: 900;
}
.chat-list-heading {
  padding: 12px 22px 5px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: #cde7d7;
  font-size: 13px;
}
.chat-list-heading span { color: #7edca5; }
.chat-empty {
  min-height: 230px;
  padding: 30px 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #79dca5;
  text-align: center;
}
.chat-empty h3 { margin: 14px 0 6px; color: #e8f8ee; font-size: 17px; }
.chat-empty p,.chat-empty-inline { color: #8ca394; font-size: 13px; line-height: 1.8; }
.chat-window { display: flex; flex-direction: column; min-height: 520px; }
.chat-contact {
  min-height: 76px;
  padding: 13px 17px;
  display: flex;
  align-items: center;
  gap: 12px;
  border-bottom: 1px solid rgba(255,255,255,.07);
}
.chat-contact > div:nth-child(2) { display: flex; flex: 1; flex-direction: column; gap: 4px; }
.chat-live-dot { width: 8px; height: 8px; border-radius: 50%; background: #55e69c; box-shadow: 0 0 12px #55e69c; }
.chat-message-list {
  min-height: 350px;
  max-height: 58vh;
  overflow-y: auto;
  padding: 20px 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.chat-empty-inline { margin: auto; text-align: center; }
.chat-bubble-row { width: 100%; display: flex; }
.chat-bubble-row.mine { justify-content: flex-end; }
.chat-bubble-row.theirs { justify-content: flex-start; }
.chat-bubble {
  max-width: min(82%, 480px);
  padding: 10px 13px 7px;
  border: 1px solid rgba(101,230,160,.14);
  border-radius: 15px 15px 5px 15px;
  background: linear-gradient(145deg,#16452d,#0e2b1c);
  color: #edfff4;
  overflow-wrap: anywhere;
}
.chat-bubble-row.theirs .chat-bubble {
  border-color: rgba(255,255,255,.07);
  border-radius: 15px 15px 15px 5px;
  background: #142019;
}
.chat-bubble p { margin: 0 0 5px; font-size: 14px; line-height: 1.7; white-space: pre-wrap; }

.chat-message-actions { display: flex; align-items: center; gap: 5px; }
.chat-message-edit,.chat-message-delete {
  width: 27px; height: 27px; padding: 0; display: inline-grid; place-items: center;
  border: 0; border-radius: 8px; background: rgba(255,255,255,.07);
  color: #a8cbb6; cursor: pointer;
}
.chat-message-edit:hover { color: #8cf0b6; background: rgba(75,218,145,.14); }
.chat-message-delete:hover { color: #ff9a9a; background: rgba(255,90,90,.12); }
.chat-message-edit-form { display: grid; gap: 8px; min-width: min(64vw, 280px); }
.chat-message-edit-form textarea {
  width: 100%; min-height: 76px; resize: vertical; box-sizing: border-box;
  padding: 9px 11px; border: 1px solid rgba(101,230,160,.3); border-radius: 10px;
  outline: none; background: rgba(3,11,7,.72); color: #edfff4;
  font: inherit; font-size: 14px; line-height: 1.6;
}
.chat-message-edit-form > div { display: flex; justify-content: flex-end; gap: 7px; }
.chat-message-edit-form button {
  min-width: 54px; padding: 6px 11px; border: 1px solid rgba(255,255,255,.1);
  border-radius: 8px; background: rgba(255,255,255,.07); color: #d9eee1; cursor: pointer;
}
.chat-message-edit-form button[type="submit"] {
  border-color: transparent; background: #42d38b; color: #052416; font-weight: 800;
}
.chat-message-edit-form button:disabled { opacity: .5; cursor: wait; }
.chat-message-edited { color: #8fbaa0; font-size: 10px; }

.chat-bubble small { display: block; color: #91b9a0; font-size: 10px; text-align: end; }
.chat-composer {
  min-height: 70px;
  padding: 12px 14px;
  display: flex;
  align-items: center;
  gap: 10px;
  border-top: 1px solid rgba(255,255,255,.07);
}
.chat-composer input {
  min-height: 45px;
  padding: 0 13px;
  border: 1px solid rgba(101,230,160,.16);
  border-radius: 12px;
  background: rgba(3,11,7,.6);
}
.chat-composer button {
  width: 45px;
  height: 45px;
  flex: 0 0 45px;
  display: grid;
  place-items: center;
  border-radius: 13px;
  background: linear-gradient(145deg,#a7ffc9,#42d38b);
  color: #052416;
}
.chat-composer button:disabled { opacity: .4; }
@media(max-width:700px) {
  .chat-page { padding: 12px 0 30px; min-height: 430px; }
  .chat-heading { align-items: flex-start; }
  .chat-heading p { max-width: 240px; line-height: 1.7; }
  .chat-window { min-height: 450px; }
  .chat-message-list { min-height: 285px; max-height: 55vh; }
  .chat-search-box { margin: 11px; }
  .chat-search-results,.chat-conversation-list { padding-left: 10px; padding-right: 10px; }
}


/* FULL-SCREEN PRIVATE CONVERSATION */
.chat-page-conversation {
  position: fixed;
  z-index: 35;
  top: 76px;
  right: 0;
  bottom: 0;
  left: 0;
  width: 100%;
  max-width: none;
  min-height: 0;
  height: auto;
  margin: 0;
  padding: 0;
  background: #050d08;
}
.chat-page-conversation .chat-window {
  width: 100%;
  height: 100%;
  min-height: 0;
  max-height: none;
  display: flex;
  flex-direction: column;
  border: 0;
  border-radius: 0;
  box-shadow: none;
}
.chat-page-conversation .chat-contact {
  min-height: 76px;
  flex: 0 0 76px;
  padding: 12px max(18px, calc((100vw - 1100px) / 2));
  background: rgba(10,25,16,.98);
}
.chat-contact-back {
  width: 38px;
  height: 38px;
  flex: 0 0 38px;
  justify-content: center;
  padding: 0;
}
.chat-page-conversation .chat-message-list {
  flex: 1 1 auto;
  min-height: 0;
  max-height: none;
  height: auto;
  padding: 22px max(18px, calc((100vw - 1100px) / 2));
  overscroll-behavior: contain;
}
.chat-page-conversation .chat-composer {
  flex: 0 0 auto;
  min-height: 82px;
  padding: 13px max(18px, calc((100vw - 1100px) / 2));
  background: rgba(7,18,11,.99);
  padding-bottom: max(13px, env(safe-area-inset-bottom));
}
.chat-page-conversation .chat-composer input {
  min-height: 52px;
  font-size: 15px;
}
.chat-page-conversation .chat-composer button {
  width: 52px;
  height: 52px;
  flex-basis: 52px;
}
@media (max-width: 700px) {
  .chat-page-conversation {
    top: 62px;
    /* Reserve the full height and bottom offset of the lowered mobile navigation */
    bottom: calc(65px + max(48px, env(safe-area-inset-bottom)));
  }
  .chat-page-conversation .chat-window {
    height: 100%;
    min-height: 0;
    border-radius: 0;
  }
  .chat-page-conversation .chat-contact {
    min-height: 68px;
    flex-basis: 68px;
    padding: 9px 13px;
  }
  .chat-page-conversation .chat-message-list {
    min-height: 0;
    max-height: none;
    padding: 16px 13px;
  }
  .chat-page-conversation .chat-composer {
    min-height: 72px;
    padding: 10px 12px;
    padding-bottom: max(10px, env(safe-area-inset-bottom));
  }
  .chat-page-conversation .chat-composer input {
    min-height: 48px;
  }
  .chat-page-conversation .chat-composer button {
    width: 48px;
    height: 48px;
    flex-basis: 48px;
  }
}


/* REALTIME ONLINE / OFFLINE PRESENCE */
.chat-contact-identity {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 4px;
}
.chat-presence-online,.chat-presence-offline {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11px !important;
  font-weight: 600;
}
.chat-presence-online { color: #63e6a1 !important; }
.chat-presence-offline { color: #829087 !important; }
.chat-presence-online i,.chat-presence-offline i {
  width: 7px;
  height: 7px;
  flex: 0 0 7px;
  display: inline-block;
  border-radius: 50%;
}
.chat-presence-online i {
  background: #45e69a;
  box-shadow: 0 0 9px rgba(69,230,154,.7);
}
.chat-presence-offline i { background: #68756d; }


/* PRIVACY & ACTIVITY SETTINGS */
.privacy-page {
  width: 100%;
  max-width: 850px;
  margin: 0 auto;
  padding: 22px 0 40px;
}
.privacy-page-heading { margin-bottom: 22px; }
.privacy-page-heading h2 {
  margin: 7px 0;
  color: #eaf8ef;
  font-size: clamp(24px,5vw,31px);
  font-weight: 900;
}
.privacy-page-heading p {
  margin: 0;
  color: #91a99a;
  font-size: 13px;
  line-height: 1.8;
}
.privacy-setting-card {
  padding: 20px;
  display: flex;
  align-items: flex-start;
  gap: 15px;
  border: 1px solid rgba(101,230,160,.18);
  border-radius: 18px;
  background: linear-gradient(145deg,rgba(14,35,22,.96),rgba(6,16,10,.98));
  box-shadow: 0 16px 40px rgba(0,0,0,.14);
}
.privacy-setting-icon {
  width: 45px;
  height: 45px;
  flex: 0 0 45px;
  display: grid;
  place-items: center;
  border-radius: 14px;
  background: rgba(75,218,145,.12);
  color: #7ce9ac;
}
.privacy-setting-copy { flex: 1; min-width: 0; }
.privacy-setting-copy strong { color: #e7f7ed; font-size: 15px; }
.privacy-setting-copy p {
  margin: 7px 0 10px;
  color: #91a99a;
  font-size: 12px;
  line-height: 1.8;
}
.privacy-status-enabled,.privacy-status-disabled {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
}
.privacy-status-enabled { color: #63e6a1; }
.privacy-status-disabled { color: #9aa69e; }
.privacy-toggle {
  width: 48px;
  height: 28px;
  flex: 0 0 48px;
  padding: 3px;
  border: 1px solid rgba(255,255,255,.12);
  border-radius: 30px;
  background: #354139;
  cursor: pointer;
  transition: .2s ease;
}
.privacy-toggle span {
  width: 20px;
  height: 20px;
  display: block;
  border-radius: 50%;
  background: #e2e9e4;
  transition: transform .2s ease;
}
.privacy-toggle.enabled {
  border-color: rgba(86,226,150,.4);
  background: #167b4c;
}
.privacy-toggle.enabled span { transform: translateX(20px); background: #fff; }
[dir="rtl"] .privacy-toggle.enabled span { transform: translateX(-20px); }
.privacy-toggle:disabled { opacity: .55; cursor: wait; }
.privacy-note {
  margin-top: 14px;
  padding: 14px 16px;
  display: flex;
  align-items: flex-start;
  gap: 10px;
  border: 1px solid rgba(255,255,255,.07);
  border-radius: 13px;
  color: #91a99a;
  background: rgba(255,255,255,.025);
  font-size: 12px;
  line-height: 1.8;
}
.privacy-note svg { flex: 0 0 auto; color: #72dba0; margin-top: 2px; }
@media(max-width:600px) {
  .privacy-page { padding: 16px 0 30px; }
  .privacy-setting-card { padding: 15px; gap: 11px; }
  .privacy-setting-icon { width: 39px; height: 39px; flex-basis: 39px; }
  .privacy-toggle { width: 44px; flex-basis: 44px; }
  .privacy-toggle.enabled span { transform: translateX(16px); }
  [dir="rtl"] .privacy-toggle.enabled span { transform: translateX(-16px); }
}


/* FOLLOW SYSTEM */
.follow-stats {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin: 0 0 15px;
}
.follow-stats > div {
  padding: 17px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  border: 1px solid rgba(101,230,160,.16);
  border-radius: 15px;
  background: linear-gradient(145deg,rgba(14,35,22,.9),rgba(6,16,10,.95));
}
.follow-stats strong { color: #8af0b4; font-size: 24px; }
.follow-stats span { color: #91a99a; font-size: 12px; }
.follow-search-panel {
  margin-bottom: 18px;
  padding: 14px;
  border: 1px solid rgba(101,230,160,.15);
  border-radius: 17px;
  background: rgba(7,20,12,.82);
}
.follow-search-input {
  min-height: 48px;
  padding: 0 13px;
  display: flex;
  align-items: center;
  gap: 10px;
  border: 1px solid rgba(101,230,160,.18);
  border-radius: 12px;
  color: #7ce9ac;
  background: rgba(0,0,0,.2);
}
.follow-search-input input {
  width: 100%;
  min-width: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: #effaf3;
  font: inherit;
  font-size: 13px;
}
.follow-results { margin-top: 9px; }
.follow-result {
  min-height: 68px;
  padding: 9px 3px;
  display: flex;
  align-items: center;
  gap: 11px;
  border-bottom: 1px solid rgba(255,255,255,.06);
}
.follow-result-name { display: flex; flex: 1; min-width: 0; flex-direction: column; gap: 4px; color: #e8f8ee; }
.follow-result-name small { color: #81988a; font-size: 11px; }
.follow-action {
  padding: 9px 13px;
  border: 1px solid rgba(101,230,160,.2);
  border-radius: 10px;
  background: linear-gradient(145deg,#9af5bd,#3bd487);
  color: #052416;
  font-size: 12px;
  font-weight: 800;
  white-space: nowrap;
}
.follow-action.following {
  border-color: rgba(101,230,160,.28);
  background: rgba(101,230,160,.08);
  color: #8deab2;
}
.follow-action:disabled { opacity: .55; }

/* PROFILE PAGE */
.profile-page{width:100%;max-width:900px;margin:0 auto 34px;overflow:hidden;border:1px solid var(--border);border-radius:22px;background:#08130d}
.profile-cover{height:210px;position:relative;overflow:hidden;background:radial-gradient(ellipse at 68% 12%,rgba(39,255,139,.55),transparent 34%),radial-gradient(ellipse at 22% 85%,rgba(12,126,73,.55),transparent 43%),linear-gradient(120deg,#071a11,#0c3923 52%,#04140c)}
.profile-cover:before,.profile-cover:after{content:"";position:absolute;inset:auto -5% -85px;height:180px;border-radius:50%;border:1px solid rgba(111,255,169,.18);transform:rotate(-8deg);box-shadow:0 -18px 0 rgba(48,205,112,.035),0 -38px 0 rgba(48,205,112,.025)}
.profile-cover:after{inset:auto 10% -112px;height:190px;transform:rotate(9deg)}
.profile-cover-glow{position:absolute;width:180px;height:180px;right:18%;top:-115px;border-radius:50%;background:#36e98a;filter:blur(70px);opacity:.5}
.profile-cover-label{position:absolute;right:22px;bottom:18px;color:rgba(206,255,223,.6);font-size:10px;font-weight:800;letter-spacing:3px}
.profile-main-card{padding:0 28px 24px}
.profile-identity-row{display:flex;align-items:flex-end;gap:17px;margin-top:-57px;position:relative;z-index:2}
.profile-large-avatar{width:116px;height:116px;flex:0 0 116px;display:grid;place-items:center;position:relative;border:5px solid #08130d;border-radius:50%;color:#042113;background:linear-gradient(145deg,#a9ffd0,#25bd75 58%,#07502d);font-size:48px;font-weight:900;box-shadow:0 0 0 2px #62efa1,0 8px 28px #0008}
.profile-online-dot{position:absolute;right:3px;bottom:8px;width:20px;height:20px;border:3px solid #08130d;border-radius:50%;background:#4cf28c}
.profile-identity{padding-bottom:9px;min-width:0}
.profile-identity h2{display:flex;align-items:center;gap:7px;margin:0;font-size:22px;overflow-wrap:anywhere}
.profile-identity h2 svg{color:#53e994;flex-shrink:0}
.profile-identity>span{display:block;margin-top:5px;color:#8ca897;font-size:13px}
.profile-stats-row{display:flex;justify-content:center;gap:0;margin:24px 0 20px;padding:15px 0;border-block:1px solid var(--border)}
.profile-stats-row>div{flex:1;display:flex;flex-direction:column;align-items:center;gap:5px;border-inline-end:1px solid var(--border)}
.profile-stats-row>div:last-child{border:0}
.profile-stats-row strong{font-size:23px;color:#e8fff0}
.profile-stats-row span{font-size:12px;color:#91a99a}
.profile-actions-row{display:flex;gap:10px;justify-content:center}
.profile-actions-row .primary-button,.profile-outline-button{flex:1;max-width:260px;min-height:47px}
.profile-outline-button{display:inline-flex;align-items:center;justify-content:center;gap:8px;border:1px solid rgba(101,230,160,.24);border-radius:12px;color:#b7d9c3;background:#102319;font:inherit;font-weight:700}
.profile-bio{max-width:620px;margin:20px auto 0;text-align:center;color:#b2c9ba;font-size:14px;line-height:1.9}
.profile-tabs{display:flex;justify-content:space-around;border-top:1px solid var(--border);border-bottom:1px solid var(--border);padding:0 12px}
.profile-tabs button{min-width:100px;padding:17px 12px 14px;border:0;border-bottom:3px solid transparent;color:#8ca596;background:transparent;font:inherit;font-weight:700}
.profile-tabs button.active{color:#68efa0;border-bottom-color:#58e995}
.profile-posts-list{padding:18px;display:flex;flex-direction:column;gap:14px}
.profile-post-card{padding:18px;border:1px solid var(--border);border-radius:16px;background:#0c1a11}
.profile-post-meta{display:flex;align-items:center;gap:10px}
.profile-post-avatar{width:39px;height:39px;display:grid;place-items:center;border-radius:50%;background:linear-gradient(145deg,#aaffca,#31c980);color:#052013;font-weight:900}
.profile-post-meta strong,.profile-post-meta small{display:block}.profile-post-meta small{margin-top:4px;color:#82988a;font-size:11px}
.profile-post-card>p{margin:16px 0;color:#e0ece4;line-height:1.9;white-space:pre-wrap}
.profile-post-stats{display:flex;gap:20px;color:#90a998;font-size:12px}.profile-post-stats span{display:flex;align-items:center;gap:6px}
.profile-empty{min-height:220px;padding:30px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center;color:#83dba3}
.profile-empty strong{color:#e5f4e9}.profile-empty span{color:#8da395;font-size:13px}.profile-empty .primary-button{margin-top:6px}
.profile-about-panel{padding:22px;display:flex;flex-direction:column;gap:14px}
.profile-about-heading{display:flex;align-items:center;gap:9px;color:#76eaa2}.profile-about-heading strong{color:#e5f4e9}.profile-about-panel>p{margin:0;color:#8fa797;font-size:13px}
.profile-about-panel .privacy-setting-card{margin-top:3px}
.profile-follow-search{display:flex;flex-direction:column;gap:12px;padding:18px;border:1px solid var(--border);border-radius:16px;background:#0c1a11}
.profile-follow-search>strong{font-size:14px}
@media(max-width:700px){.profile-page{border-radius:17px;margin-bottom:20px}.profile-cover{height:155px}.profile-main-card{padding:0 16px 20px}.profile-identity-row{margin-top:-48px;gap:12px}.profile-large-avatar{width:94px;height:94px;flex-basis:94px;font-size:38px}.profile-identity h2{font-size:18px}.profile-stats-row{margin:19px 0 16px}.profile-stats-row strong{font-size:20px}.profile-stats-row span{font-size:11px}.profile-actions-row{flex-direction:column}.profile-actions-row .primary-button,.profile-outline-button{max-width:none;width:100%}.profile-tabs button{min-width:0;flex:1;padding:15px 5px 12px;font-size:13px}.profile-posts-list{padding:12px}.profile-about-panel{padding:15px}}

/* PROFILE REFERENCE LAYOUT REFINEMENT */
.profile-cover{height:245px}
.profile-identity-centered{flex-direction:column;align-items:center;gap:9px;margin-top:-82px;text-align:center}
.profile-large-avatar{width:132px;height:132px;flex-basis:132px;font-size:52px}
.profile-identity{padding:0;display:flex;flex-direction:column;align-items:center}
.profile-identity h2{justify-content:center}
.profile-identity>span{margin-top:7px}
.profile-stats-row{max-width:650px;margin:25px auto 20px;padding:16px 0}
.profile-actions-centered{align-items:center;max-width:680px;margin:0 auto}
.profile-actions-centered .primary-button{max-width:none;flex:1.25}
.profile-actions-centered .profile-outline-button{max-width:none;flex:1}
.profile-more-button{width:48px;height:47px;flex:0 0 48px;display:grid;place-items:center;border:1px solid rgba(101,230,160,.24);border-radius:12px;color:#b7d9c3;background:#102319}
@media(max-width:700px){
 .profile-cover{height:190px}
 .profile-identity-centered{margin-top:-72px}
 .profile-large-avatar{width:116px;height:116px;flex-basis:116px;font-size:46px}
 .profile-actions-centered{flex-direction:row;gap:7px}
 .profile-actions-centered .primary-button,.profile-actions-centered .profile-outline-button{min-width:0;padding-inline:9px;font-size:12px}
 .profile-more-button{width:43px;height:45px;flex-basis:43px}
 .profile-stats-row{margin:20px auto 17px}
}

/* Profile page — social network layout */
.profile-page{width:100%;max-width:900px;margin:0 auto 34px;overflow:hidden;border:1px solid rgba(115,211,151,.14);border-radius:22px;background:#06110b}
.profile-cover{height:250px;position:relative;overflow:hidden;background:radial-gradient(ellipse at 68% 5%,rgba(34,255,133,.55),transparent 32%),radial-gradient(ellipse at 15% 80%,rgba(0,113,63,.7),transparent 45%),linear-gradient(135deg,#04150c,#07512e 55%,#03140b)}
.profile-cover:before,.profile-cover:after{content:"";position:absolute;left:-8%;right:-8%;bottom:-90px;height:245px;border:1px solid rgba(120,255,175,.18);border-radius:50%;transform:rotate(-7deg);box-shadow:0 -26px 0 rgba(120,255,175,.035),0 -54px 0 rgba(120,255,175,.025)}
.profile-cover:after{left:13%;right:-15%;bottom:-125px;transform:rotate(8deg)}
.profile-cover-light{position:absolute;width:260px;height:180px;right:18%;top:-120px;background:#22ff91;filter:blur(80px);opacity:.55}
.profile-cover-mark{position:absolute;right:24px;bottom:28px;color:rgba(216,255,231,.48);font-size:12px;font-weight:900;letter-spacing:5px}

.viewed-profile-nav{display:flex;align-items:center;justify-content:flex-start;margin:0 0 12px;direction:rtl}
.viewed-profile-nav button{display:inline-flex;align-items:center;gap:8px;min-height:42px;padding:0 14px;border:1px solid rgba(111,231,171,.2);border-radius:14px;background:rgba(9,34,23,.72);color:#8be8b7;font:inherit;font-weight:700;cursor:pointer}
.viewed-profile-nav button:active{transform:scale(.98)}
.profile-header-card{position:relative;padding:0 28px 24px}
.profile-identity{display:flex;align-items:flex-end;gap:18px;min-height:92px;margin-top:-82px;position:relative;z-index:2}
.profile-avatar-wrap{width:150px;height:150px;flex:0 0 150px;position:relative;display:grid;place-items:center;border:5px solid #06110b;border-radius:50%;outline:2px solid #4de995;background:linear-gradient(145deg,#a6ffd0,#20c879 60%,#07552e);box-shadow:0 8px 26px #0009;overflow:visible}
.profile-avatar-wrap{overflow:hidden!important;isolation:isolate;aspect-ratio:1/1;flex-shrink:0}.profile-avatar-image{position:absolute!important;inset:0!important;display:block!important;width:100%!important;height:100%!important;min-width:100%!important;min-height:100%!important;max-width:none!important;max-height:none!important;object-fit:cover!important;object-position:center 35%;border-radius:50%!important}.profile-online-dot{z-index:2}
.profile-avatar-letter{font-size:60px;font-weight:900;color:#052515}
.profile-online-dot{position:absolute;right:5px;bottom:8px;width:23px;height:23px;border:4px solid #06110b;border-radius:50%;background:#47f28c}
.profile-name-block{padding-bottom:15px;min-width:0}
.profile-name-block h2{display:flex;align-items:center;gap:8px;margin:0;color:#f0fff4;font-size:25px;font-weight:900;overflow-wrap:anywhere}
.profile-name-block h2 svg{color:#58ed9a;flex-shrink:0}
.profile-name-block>span{display:block;margin-top:6px;color:#91aa9a;font-size:14px}
.profile-stats-row{display:flex;margin:28px 0 23px;padding:15px 0;border-block:1px solid rgba(130,190,150,.14)}
.profile-stats-row button{flex:1;display:flex;flex-direction:column;align-items:center;gap:5px;border:0;border-inline-end:1px solid rgba(130,190,150,.14);background:none;color:inherit}
.profile-stats-row button:last-child{border:0}
.profile-stats-row strong{font-size:25px;color:#edfff3;font-weight:900}
.profile-stats-row span{font-size:13px;color:#8ca394}
.profile-action-buttons{display:flex;gap:12px;justify-content:center}
.profile-primary-action,.profile-secondary-action{min-height:58px;flex:1;max-width:340px;display:flex;align-items:center;justify-content:center;gap:10px;border-radius:14px;font:inherit;font-size:17px;font-weight:850}
.profile-primary-action{border:0;background:linear-gradient(105deg,#8df5b9,#36d98a);color:#032515}
.profile-secondary-action{border:1px solid rgba(119,220,158,.2);background:#0d2417;color:#c8e5d2}
.profile-primary-action.compact{min-height:44px;max-width:220px;font-size:14px}
.profile-bio{max-width:720px;margin:22px auto 0;text-align:center;color:#c1d2c6;font-size:15px;line-height:1.9}
.profile-tabs{display:flex;justify-content:space-around;border-top:1px solid rgba(130,190,150,.13);border-bottom:1px solid rgba(130,190,150,.13);padding:0 14px}
.profile-tabs button{min-width:100px;flex:1;padding:19px 12px 15px;border:0;border-bottom:4px solid transparent;color:#94a99a;background:transparent;font:inherit;font-size:15px;font-weight:800}
.profile-tabs button.active{color:#68efa0;border-bottom-color:#58e995}
.profile-posts-list{padding:18px;display:flex;flex-direction:column;gap:14px}
.profile-post-card{padding:18px;border:1px solid rgba(130,190,150,.14);border-radius:16px;background:#0a1910}
.profile-post-meta{display:flex;align-items:center;gap:10px;color:#edfff3}
.profile-post-meta>svg{margin-inline-start:auto;color:#91a99a}
.profile-post-avatar{width:42px;height:42px;display:grid;place-items:center;border-radius:50%;background:linear-gradient(145deg,#aaffca,#31c980);color:#052013;font-weight:900}
.profile-post-meta strong,.profile-post-meta small{display:block}.profile-post-meta small{margin-top:4px;color:#82988a;font-size:11px}
.profile-post-card>p{margin:16px 0;color:#e0ece4;line-height:1.9;white-space:pre-wrap}
.profile-post-stats{display:flex;gap:20px;color:#90a998;font-size:12px}.profile-post-stats span{display:flex;align-items:center;gap:6px}
.profile-empty{min-height:220px;padding:30px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center;color:#83dba3}
.profile-empty strong{color:#e5f4e9}.profile-empty span{color:#8da395;font-size:13px}
.profile-about-panel{padding:22px;display:flex;flex-direction:column;gap:14px}
.profile-about-heading{display:flex;align-items:center;gap:9px;color:#76eaa2}.profile-about-heading strong{color:#e5f4e9}.profile-about-panel>p{margin:0;color:#8fa797;font-size:13px}
.profile-about-panel .privacy-setting-card{margin-top:3px}
.profile-follow-search{display:flex;flex-direction:column;gap:12px;padding:18px;border:1px solid rgba(130,190,150,.14);border-radius:16px;background:#0a1910}
.profile-follow-search>strong{font-size:14px}
@media(max-width:700px){.profile-page{border-radius:18px;margin-bottom:20px}.profile-cover{height:190px}.profile-header-card{padding:0 16px 20px}.profile-identity{margin-top:-72px;gap:12px;min-height:80px}.profile-avatar-wrap{width:118px;height:118px;flex-basis:118px}.profile-avatar-letter{font-size:48px}.profile-name-block{padding-bottom:10px}.profile-name-block h2{font-size:19px}.profile-name-block>span{font-size:12px}.profile-stats-row{margin:22px 0 18px}.profile-stats-row strong{font-size:22px}.profile-stats-row span{font-size:12px}.profile-action-buttons{flex-direction:column;gap:9px}.profile-primary-action,.profile-secondary-action{max-width:none;width:100%;min-height:54px;font-size:16px}.profile-bio{font-size:14px;margin-top:18px}.profile-tabs button{min-width:0;padding:16px 5px 13px;font-size:13px}.profile-posts-list{padding:12px}.profile-about-panel{padding:15px}}

/* Centered social profile header refinements */
.profile-identity{flex-direction:column;align-items:center;justify-content:center;gap:12px;min-height:0;margin-top:-82px}
.profile-avatar-wrap{width:156px;height:156px;flex-basis:156px}
.profile-name-block{padding:0;text-align:center}
.profile-name-block h2{justify-content:center}
.profile-name-block>span{margin-top:7px}
.profile-header-card{padding-top:0}
.profile-action-buttons{flex-direction:row;align-items:stretch}
.profile-primary-action,.profile-secondary-action{min-width:0}
@media(max-width:700px){
 .profile-identity{margin-top:-80px;gap:11px}
 .profile-avatar-wrap{width:142px;height:142px;flex-basis:142px}
 .profile-action-buttons{flex-direction:row;gap:8px}
 .profile-primary-action,.profile-secondary-action{min-height:52px;font-size:13px;padding:0 7px}
}

.profile-extra-info{display:flex;justify-content:center;align-items:center;gap:16px;flex-wrap:wrap;margin:12px auto 0;color:#8fae9a;font-size:13px}
.profile-extra-info span,.profile-extra-info a{display:inline-flex;align-items:center;gap:6px;color:#9dc6aa;text-decoration:none}
.profile-editor-modal{max-height:min(88vh,780px);overflow-y:auto}
.profile-editor-label{display:flex;flex-direction:column;gap:7px;margin:15px 0;color:#cde5d5;font-size:13px;font-weight:700}
.profile-editor-label input,.profile-editor-label textarea{width:100%;box-sizing:border-box;border:1px solid rgba(125,210,155,.22);border-radius:12px;background:#08170e;color:#effff3;padding:13px 14px;font:inherit;font-size:14px;outline:none}
.profile-editor-label input:focus,.profile-editor-label textarea:focus{border-color:#54e996;box-shadow:0 0 0 2px rgba(84,233,150,.1)}
.profile-editor-label textarea{resize:vertical;min-height:88px;line-height:1.6}
.profile-editor-label small{text-align:end;color:#829a8a;font-weight:400}
.profile-upload-row{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:16px 0}
.profile-upload-row label{display:flex;flex-direction:column;gap:8px;padding:13px;border:1px dashed rgba(112,220,153,.35);border-radius:12px;color:#b8d9c4;font-size:12px;font-weight:700}
.profile-upload-row input{width:100%;color:#92b19d;font-size:11px}
.profile-editor-modal .modal-footer{gap:12px;flex-wrap:wrap}
.profile-editor-modal .modal-footer>span{color:#88a494;font-size:11px}
@media(max-width:520px){.profile-upload-row{grid-template-columns:1fr}.profile-editor-modal{width:calc(100vw - 24px);padding:17px}.profile-extra-info{font-size:12px}}

.profile-tabs-expanded{justify-content:flex-start;overflow-x:auto;scrollbar-width:thin;scrollbar-color:#276d48 transparent;gap:4px}
.profile-tabs-expanded button{display:flex;align-items:center;justify-content:center;gap:6px;flex:0 0 auto;white-space:nowrap;padding-inline:16px}
.profile-repost-button{display:inline-flex;align-items:center;gap:6px;border:0;background:transparent;color:#83dba3;font:inherit;font-size:12px;cursor:pointer}
@media(max-width:700px){.profile-tabs-expanded{justify-content:flex-start}.profile-tabs-expanded button{padding-inline:12px;font-size:12px}}

/* Premium LIVORA profile editor */
.profile-editor-modal{width:min(620px,calc(100vw - 28px));padding:clamp(20px,4vw,30px);border:1px solid rgba(104,224,157,.22);border-radius:24px;background:radial-gradient(ellipse at 90% 0%,rgba(27,139,82,.16),transparent 34%),linear-gradient(160deg,#0c1b13 0%,#07110c 72%);box-shadow:0 28px 90px rgba(0,0,0,.62);direction:rtl}
.profile-editor-modal .modal-header{display:flex;align-items:center;justify-content:space-between;padding-bottom:20px;margin-bottom:22px;border-bottom:1px solid rgba(165,220,183,.12)}
.profile-editor-modal .section-kicker{display:block;color:#75dba0;font-size:10px;letter-spacing:2.4px;font-weight:800;margin-bottom:7px}
.profile-editor-modal .modal-header h3{font-size:clamp(22px,4vw,28px);line-height:1.3;margin:0;color:#f0fff5;font-weight:850}
.profile-editor-modal .modal-header .icon-button{width:44px;height:44px;border-radius:14px;background:rgba(128,204,155,.07);border:1px solid rgba(128,204,155,.14);color:#c5e9d1}
.profile-editor-label{margin:0 0 19px;gap:9px;color:#d9eee0;font-size:13px;font-weight:750}
.profile-editor-label input,.profile-editor-label textarea{border:1px solid rgba(134,194,153,.17);border-radius:15px;background:rgba(3,15,9,.76);color:#f1fff5;padding:15px 16px;font-size:14px;transition:border-color .2s,box-shadow .2s,background .2s}
.profile-editor-label input{min-height:52px}
.profile-editor-label input::placeholder,.profile-editor-label textarea::placeholder{color:#627d6b}
.profile-editor-label input:focus,.profile-editor-label textarea:focus{border-color:#4cda8c;background:#071b10;box-shadow:0 0 0 3px rgba(76,218,140,.11)}
.profile-editor-label textarea{min-height:112px;line-height:1.75}
.profile-editor-label small{color:#7fa88c;font-size:11px}
.profile-editor-section-heading{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:25px 0 12px;color:#d9eee0;font-size:13px;font-weight:800}
.profile-editor-section-heading small{font-size:10px;color:#779483;font-weight:500}
.profile-upload-row{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:0 0 20px}
.profile-upload-card{position:relative;display:flex;align-items:center;gap:12px;min-width:0;min-height:116px;padding:14px;border:1px solid rgba(125,205,153,.18);border-radius:17px;background:linear-gradient(145deg,rgba(17,48,30,.78),rgba(5,20,12,.88));cursor:pointer;overflow:hidden;transition:border-color .2s,transform .2s,background .2s}
.profile-upload-card:hover{border-color:rgba(87,229,145,.55);background:linear-gradient(145deg,rgba(22,65,39,.86),rgba(5,20,12,.94));transform:translateY(-1px)}
.profile-upload-card input{position:absolute!important;width:1px!important;height:1px!important;padding:0!important;margin:-1px!important;overflow:hidden!important;clip:rect(0,0,0,0)!important;white-space:nowrap!important;border:0!important}
.profile-upload-preview{width:62px;height:62px;flex:0 0 62px;display:grid;place-items:center;border-radius:50%;border:2px solid rgba(84,225,145,.75);background:rgba(66,181,111,.13);color:#83e8ad;overflow:hidden}
.profile-upload-preview img{width:100%;height:100%;object-fit:cover}
.profile-upload-cover-preview{width:78px;height:62px;flex:0 0 78px;display:grid;place-items:center;border-radius:12px;border:1px solid rgba(84,225,145,.48);background:linear-gradient(135deg,#0e633b,#092317 70%);background-size:cover;background-position:center;color:#b4f4ca}
.profile-upload-copy{display:flex;flex-direction:column;align-items:flex-start;gap:5px;min-width:0}
.profile-upload-copy strong{font-size:12px;color:#e8fff0}
.profile-upload-copy small{font-size:10px;color:#86a895;font-weight:450}
.profile-upload-action{display:inline-flex;align-items:center;gap:5px;margin-top:5px;color:#6ce5a0;font-size:11px;font-weight:800}
.profile-editor-modal .modal-footer{display:flex;align-items:center;justify-content:space-between;gap:14px;padding-top:18px;border-top:1px solid rgba(165,220,183,.12)}
.profile-editor-modal .modal-footer>span{color:#7fa28c;font-size:11px}
.profile-editor-modal .modal-footer .primary-button{min-height:48px;padding:0 24px;border-radius:14px;font-weight:850;box-shadow:0 8px 24px rgba(44,210,119,.15)}
@media(max-width:560px){.profile-editor-modal{width:calc(100vw - 20px);padding:19px 16px;border-radius:21px;max-height:90dvh}.profile-upload-row{grid-template-columns:1fr}.profile-upload-card{min-height:98px}.profile-editor-modal .modal-footer{align-items:stretch;flex-direction:column-reverse}.profile-editor-modal .modal-footer .primary-button{width:100%}.profile-editor-section-heading small{font-size:9px}}

/* Premium private messages screen */
.chat-page:not(.chat-page-conversation){max-width:780px;min-height:calc(100dvh - 205px);padding:clamp(20px,4vw,34px) 0 54px;direction:rtl}
.chat-page:not(.chat-page-conversation) .chat-heading{position:relative;isolation:isolate;overflow:hidden;margin:0 0 22px;padding:24px 24px 22px;border:1px solid rgba(104,218,151,.16);border-radius:22px;background:radial-gradient(ellipse at 10% 0%,rgba(36,151,88,.2),transparent 48%),linear-gradient(135deg,rgba(11,37,22,.92),rgba(5,17,10,.88));}
.chat-page:not(.chat-page-conversation) .chat-heading:after{content:"";position:absolute;z-index:-1;left:-34px;top:-70px;width:190px;height:190px;border:1px solid rgba(95,226,151,.09);border-radius:50%;box-shadow:0 0 0 22px rgba(95,226,151,.025),0 0 0 48px rgba(95,226,151,.018)}
.chat-page:not(.chat-page-conversation) .chat-heading .section-kicker{display:inline-flex;align-items:center;gap:8px;color:#75dca1;font-size:10px;font-weight:850;letter-spacing:2.2px}
.chat-page:not(.chat-page-conversation) .chat-heading .section-kicker:before{content:"";width:6px;height:6px;border-radius:50%;background:#55e99a;box-shadow:0 0 10px #55e99a}
.chat-page:not(.chat-page-conversation) .chat-heading h2{margin:9px 0 7px;font-size:clamp(25px,5vw,33px);line-height:1.25;letter-spacing:-.5px;color:#f0fff5}
.chat-page:not(.chat-page-conversation) .chat-heading p{max-width:420px;color:#9bb5a4;font-size:13px;line-height:1.8}
.chat-page:not(.chat-page-conversation) .chat-layout{border:1px solid rgba(114,203,145,.17);border-radius:23px;background:linear-gradient(155deg,rgba(11,30,18,.97),rgba(5,15,9,.99));box-shadow:0 20px 55px rgba(0,0,0,.2);overflow:hidden}
.chat-page:not(.chat-page-conversation) .chat-search-box{min-height:58px;margin:17px 17px 20px;padding:0 17px;border:1px solid rgba(108,214,148,.2);border-radius:16px;background:rgba(2,12,7,.75);color:#83e2aa;transition:border-color .2s,box-shadow .2s}
.chat-page:not(.chat-page-conversation) .chat-search-box:focus-within{border-color:rgba(91,229,151,.62);box-shadow:0 0 0 3px rgba(91,229,151,.08)}
.chat-page:not(.chat-page-conversation) .chat-search-box input{font-size:14px;min-height:54px}
.chat-page:not(.chat-page-conversation) .chat-list-heading{padding:4px 22px 12px;margin:0 0 2px;color:#dff5e7;font-size:14px}
.chat-page:not(.chat-page-conversation) .chat-list-heading span{min-width:27px;height:27px;display:grid;place-items:center;border:1px solid rgba(94,221,145,.2);border-radius:9px;background:rgba(57,169,99,.12);color:#80e5a9;font-size:12px;font-weight:800}
.chat-page:not(.chat-page-conversation) .chat-conversation-list{padding:0 15px 14px;gap:7px}
.chat-page:not(.chat-page-conversation) .chat-conversation-list button{position:relative;min-height:88px;padding:13px 14px;border:1px solid rgba(138,202,157,.1);border-radius:16px;background:rgba(11,35,20,.43);gap:13px;transition:background .18s,border-color .18s,transform .18s}
.chat-page:not(.chat-page-conversation) .chat-conversation-list button:hover{border-color:rgba(91,229,151,.32);background:rgba(20,58,34,.5);transform:translateY(-1px)}
.chat-page:not(.chat-page-conversation) .chat-conversation-list .chat-avatar{width:52px;height:52px;flex-basis:52px;border:2px solid rgba(102,234,157,.28);border-radius:17px;box-shadow:0 5px 16px rgba(0,0,0,.2);font-size:20px}
.chat-page:not(.chat-page-conversation) .chat-conversation-meta{gap:5px}
.chat-page:not(.chat-page-conversation) .chat-conversation-meta strong{font-size:14px;color:#effff4}
.chat-page:not(.chat-page-conversation) .chat-conversation-meta small{font-size:11px}
.chat-page:not(.chat-page-conversation) .chat-conversation-list button>svg{width:19px;height:19px;color:#83dca7;opacity:.9}
.chat-page:not(.chat-page-conversation) .chat-presence-online,.chat-page:not(.chat-page-conversation) .chat-presence-offline{display:flex;align-items:center;gap:6px}
.chat-page:not(.chat-page-conversation) .chat-presence-online i,.chat-page:not(.chat-page-conversation) .chat-presence-offline i{width:7px;height:7px;border-radius:50%;background:#5be89a;box-shadow:0 0 8px rgba(91,232,154,.45)}
.chat-page:not(.chat-page-conversation) .chat-presence-offline i{background:#68796e;box-shadow:none}
.chat-page:not(.chat-page-conversation) .chat-search-results{margin:0 15px 14px;padding:8px;border:1px solid rgba(115,205,147,.13);border-radius:16px;background:rgba(2,13,7,.58)}
.chat-page:not(.chat-page-conversation) .chat-search-results button{min-height:76px;padding:10px;border-radius:12px}
.chat-page:not(.chat-page-conversation) .chat-empty{min-height:260px;margin:0 15px 15px;border:1px dashed rgba(111,207,146,.2);border-radius:17px;background:rgba(6,24,13,.35)}
.chat-page:not(.chat-page-conversation) .chat-empty>svg{width:38px;height:38px;padding:10px;box-sizing:content-box;border-radius:15px;background:rgba(57,174,101,.12)}
@media(max-width:700px){.chat-page:not(.chat-page-conversation){min-height:calc(100dvh - 185px);padding:20px 0 40px}.chat-page:not(.chat-page-conversation) .chat-heading{padding:21px 19px 19px;margin-bottom:17px;border-radius:19px}.chat-page:not(.chat-page-conversation) .chat-layout{border-radius:20px}.chat-page:not(.chat-page-conversation) .chat-search-box{margin:13px 13px 17px;min-height:55px}.chat-page:not(.chat-page-conversation) .chat-list-heading{padding:4px 17px 11px}.chat-page:not(.chat-page-conversation) .chat-conversation-list{padding:0 11px 12px}.chat-page:not(.chat-page-conversation) .chat-conversation-list button{min-height:82px;padding:11px 12px}}

/* LIVORA premium one-to-one conversation */
.chat-page-conversation{background:radial-gradient(ellipse at 50% -15%,rgba(24,111,63,.14),transparent 46%),#06110a}
.chat-page-conversation .chat-window{background:transparent}
.chat-page-conversation .chat-contact{position:relative;display:flex;align-items:center;gap:12px;border-bottom:1px solid rgba(117,211,151,.13);background:linear-gradient(100deg,rgba(8,30,17,.99),rgba(5,18,10,.99));box-shadow:0 8px 24px rgba(0,0,0,.14)}
.chat-page-conversation .chat-contact:after{content:"";position:absolute;inset:auto 18px 0;height:1px;background:linear-gradient(90deg,transparent,rgba(75,225,137,.3),transparent)}
.chat-page-conversation .chat-contact-back{width:42px;height:42px;flex:0 0 42px;border:1px solid rgba(104,220,151,.2);border-radius:14px;background:rgba(19,55,32,.55);color:#91edb4;transition:background .2s,border-color .2s}
.chat-page-conversation .chat-contact-back:hover{background:rgba(39,111,66,.48);border-color:rgba(104,230,157,.55)}
.chat-contact-avatar{width:46px;height:46px;flex:0 0 46px;display:grid;place-items:center;border-radius:15px;border:1px solid rgba(101,232,155,.55);background:linear-gradient(145deg,#75e9aa,#22b875);color:#052313;font-size:18px;font-weight:900;box-shadow:0 5px 18px rgba(35,196,111,.16)}
.chat-page-conversation .chat-contact-identity{display:flex;flex:1;min-width:0;flex-direction:column;gap:3px}
.chat-page-conversation .chat-contact-identity strong{font-size:15px;font-weight:850;color:#effff4}
.chat-page-conversation .chat-contact-identity>small:nth-child(2){font-size:11px;color:#789483}
.chat-page-conversation .chat-contact-identity .chat-presence-online,.chat-page-conversation .chat-contact-identity .chat-presence-offline{display:flex;align-items:center;gap:6px;font-size:11px}
.chat-page-conversation .chat-message-list{gap:14px;background-image:radial-gradient(rgba(118,207,149,.035) .7px,transparent .7px);background-size:22px 22px}
.chat-page-conversation .chat-bubble-row{align-items:flex-end}
.chat-page-conversation .chat-bubble{position:relative;max-width:min(78%,520px);padding:12px 15px 9px;border:1px solid rgba(127,201,151,.13);border-radius:19px 19px 6px 19px;background:linear-gradient(145deg,#123c27,#0b2b1b);box-shadow:0 7px 18px rgba(0,0,0,.16)}
.chat-page-conversation .chat-bubble-row.mine .chat-bubble{border-color:rgba(96,219,143,.2);background:linear-gradient(145deg,#12472c,#0d3521);border-radius:19px 19px 6px 19px}
.chat-page-conversation .chat-bubble-row.theirs .chat-bubble{border-color:rgba(151,184,160,.12);background:linear-gradient(145deg,#14251b,#101e16);border-radius:19px 19px 19px 6px}
.chat-page-conversation .chat-bubble p{font-size:14px;line-height:1.8;color:#edfff3;overflow-wrap:anywhere}
.chat-page-conversation .chat-bubble small{display:flex;align-items:center;justify-content:flex-end;gap:4px;margin-top:3px;color:#9bb9a5;font-size:10px}
.chat-page-conversation .chat-bubble small span{color:#79e3a6;letter-spacing:-2px;font-weight:800}
.chat-page-conversation .chat-composer{gap:10px;border-top:1px solid rgba(115,207,148,.13);background:linear-gradient(180deg,rgba(7,22,13,.97),rgba(4,15,9,.99));box-shadow:0 -8px 24px rgba(0,0,0,.12)}
.chat-page-conversation .chat-composer input{border:1px solid rgba(119,202,147,.2);border-radius:17px;background:rgba(3,14,8,.9);color:#effff4;padding-inline:17px;transition:border-color .2s,box-shadow .2s}
.chat-page-conversation .chat-composer input:focus{border-color:rgba(83,225,143,.62);box-shadow:0 0 0 3px rgba(83,225,143,.08);outline:0}
.chat-page-conversation .chat-composer button{border:1px solid rgba(112,241,166,.3);border-radius:16px;background:linear-gradient(145deg,#76e8a7,#32c982);color:#062616;box-shadow:0 7px 18px rgba(36,194,111,.18);transition:transform .18s,filter .18s}
.chat-page-conversation .chat-composer button:not(:disabled):active{transform:scale(.96)}
.chat-page-conversation .chat-composer button:disabled{filter:saturate(.45);opacity:.5}
.chat-page-conversation .chat-empty-inline{margin:auto;padding:14px 20px;border:1px solid rgba(107,213,146,.16);border-radius:16px;background:rgba(10,37,20,.65);color:#a8c9b3}
@media(max-width:700px){.chat-page-conversation .chat-contact{gap:10px}.chat-contact-avatar{width:42px;height:42px;flex-basis:42px;border-radius:14px}.chat-page-conversation .chat-bubble{max-width:84%;padding:11px 13px 8px}.chat-page-conversation .chat-message-list{gap:12px}.chat-page-conversation .chat-composer{gap:9px}}

/* LIVORA premium post composer */
.create-modal{width:min(620px,calc(100vw - 24px));padding:clamp(20px,4vw,30px);border:1px solid rgba(104,224,157,.22);border-radius:25px;background:radial-gradient(ellipse at 88% 0%,rgba(27,139,82,.17),transparent 36%),linear-gradient(160deg,#0c1b13 0%,#07110c 74%);box-shadow:0 30px 100px rgba(0,0,0,.68);direction:rtl}
.create-modal .modal-header{padding-bottom:19px;margin-bottom:20px;border-bottom:1px solid rgba(165,220,183,.12)}
.create-modal .modal-header h3{margin:7px 0 0;font-size:clamp(23px,4vw,29px);font-weight:900;letter-spacing:-.4px;color:#effff4}
.create-modal .modal-header .section-kicker{color:#70d99b;font-size:10px;letter-spacing:2.2px;font-weight:850}
.create-modal .modal-header .icon-button{width:44px;height:44px;border-radius:14px;background:rgba(128,204,155,.07);border:1px solid rgba(128,204,155,.14);color:#c5e9d1}
.create-modal .composer-user{display:flex;align-items:center;gap:12px;margin:0 0 17px;padding:13px 14px;border:1px solid rgba(124,203,150,.13);border-radius:16px;background:rgba(4,17,9,.58)}
.create-modal .composer-user .post-avatar{width:46px;height:46px;flex:0 0 46px;border-radius:15px;display:grid;place-items:center;background:linear-gradient(145deg,#76e9aa,#29bd7a);color:#062616;font-size:19px;font-weight:900}
.create-modal .composer-user>div:nth-child(2){display:flex;flex-direction:column;gap:4px;min-width:0}
.create-modal .composer-user strong{font-size:13px;color:#eafff0}
.create-modal .composer-user small{font-size:11px;color:#86a18f}
.create-modal .composer-privacy{margin-inline-start:auto;display:inline-flex;align-items:center;gap:5px;padding:7px 9px;border:1px solid rgba(96,218,143,.16);border-radius:10px;background:rgba(47,157,91,.1);color:#85e3a9;font-size:10px;white-space:nowrap}
.create-modal>textarea{display:block;width:100%;min-height:170px;box-sizing:border-box;resize:vertical;padding:18px;border:1px solid rgba(134,194,153,.17);border-radius:17px;background:rgba(3,15,9,.78);color:#f1fff5;font:inherit;font-size:15px;line-height:1.8;outline:none;transition:border-color .2s,box-shadow .2s}
.create-modal>textarea::placeholder{color:#647d6c}
.create-modal>textarea:focus{border-color:#4cda8c;box-shadow:0 0 0 3px rgba(76,218,140,.1)}
.composer-tools{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:14px 0 17px}
.composer-tools>small{color:#789383;font-size:10px}
.composer-image-picker{position:relative;display:inline-flex;align-items:center;gap:8px;padding:11px 15px;border:1px solid rgba(89,223,145,.27);border-radius:13px;background:linear-gradient(145deg,rgba(20,73,42,.7),rgba(8,33,18,.82));color:#8cebb0;font-size:12px;font-weight:800;cursor:pointer;transition:background .2s,border-color .2s,transform .2s}
.composer-image-picker:hover{border-color:rgba(89,223,145,.65);background:rgba(25,91,51,.6);transform:translateY(-1px)}
.composer-image-picker input{position:absolute;width:1px;height:1px;opacity:0;overflow:hidden}
.post-image-preview{position:relative;margin:0 0 15px;overflow:hidden;border:1px solid rgba(109,216,150,.2);border-radius:17px;background:#041009}
.post-image-preview img{display:block;width:100%;max-height:310px;object-fit:contain}
.post-image-preview button{position:absolute;top:10px;inset-inline-end:10px;width:36px;height:36px;display:grid;place-items:center;border:1px solid rgba(255,255,255,.2);border-radius:12px;background:rgba(0,0,0,.68);color:white;cursor:pointer}
.create-modal .modal-footer{display:flex;align-items:center;justify-content:space-between;gap:14px;padding-top:17px;border-top:1px solid rgba(165,220,183,.12)}
.create-modal .modal-footer>span{display:inline-flex;align-items:center;gap:7px;color:#8db99a;font-size:12px;font-weight:750;letter-spacing:.5px}
.create-modal .modal-footer .primary-button{min-height:49px;padding:0 23px;border-radius:14px;font-weight:850;box-shadow:0 8px 24px rgba(44,210,119,.16)}
.post-media-image{display:block;width:100%;max-height:560px;object-fit:cover;margin:12px 0 4px;border:1px solid rgba(110,210,148,.17);border-radius:16px;background:#07130c}
@media(max-width:560px){.create-modal{width:calc(100vw - 18px);padding:18px 15px;border-radius:21px;max-height:90dvh;overflow-y:auto}.create-modal>textarea{min-height:145px;padding:15px}.create-modal .composer-user{padding:11px}.create-modal .modal-footer .primary-button{min-height:47px;padding:0 17px}.composer-tools{align-items:flex-start;flex-direction:column;gap:9px}}

/* LIVORA home feed refinement */
.community-welcome{position:relative;display:flex;align-items:center;gap:17px;min-height:112px;margin-top:26px;padding:22px 24px;overflow:hidden;border:1px solid rgba(100,220,148,.2);border-radius:22px;background:radial-gradient(ellipse at 92% 5%,rgba(31,173,96,.22),transparent 42%),linear-gradient(118deg,#0d2919 0%,#09170f 62%,#07120b 100%);box-shadow:0 15px 38px rgba(0,0,0,.16)}
.community-welcome:after{content:"";position:absolute;width:210px;height:210px;inset-inline-end:-82px;top:-122px;border:1px solid rgba(127,239,169,.12);border-radius:50%;box-shadow:0 0 0 22px rgba(127,239,169,.025),0 0 0 46px rgba(127,239,169,.02)}
.community-welcome-icon{width:48px;height:48px;flex:0 0 48px;display:grid;place-items:center;border:1px solid rgba(117,235,164,.26);border-radius:16px;background:rgba(56,175,103,.14);color:#83e8a9}
.community-welcome-copy{position:relative;z-index:1;min-width:0}
.community-welcome-copy .section-kicker{margin-bottom:7px;color:#7bdba0;font-size:9px;letter-spacing:2px}
.community-welcome-copy h3{margin:0;color:#effff4;font-size:clamp(15px,2.2vw,19px);font-weight:900;line-height:1.5}
.community-welcome-copy p{margin:5px 0 0;color:#9bb6a3;font-size:12px;line-height:1.8}
.community-welcome-mark{position:relative;z-index:1;margin-inline-start:auto;width:50px;height:50px;flex:0 0 50px;display:grid;place-items:center;border:1px solid rgba(116,237,164,.38);border-radius:17px;background:linear-gradient(145deg,#76e9aa,#27bd79);color:#062616;font-size:24px;font-weight:950;box-shadow:0 7px 22px rgba(30,192,106,.15)}
.feed-heading{margin:30px 2px 17px;align-items:flex-end}
.feed-heading h2{font-size:clamp(22px,3vw,27px);letter-spacing:-.35px}
.feed-heading .primary-button{min-height:46px;padding:0 17px;border-radius:14px;box-shadow:0 8px 22px rgba(44,205,119,.13)}
.feed{gap:19px}
.post-card{padding:22px;border-radius:22px;border-color:rgba(124,187,143,.15);background:linear-gradient(155deg,rgba(13,31,19,.98),rgba(7,17,11,.99));box-shadow:0 12px 32px rgba(0,0,0,.13)}
.post-card:hover{border-color:rgba(101,230,160,.32);transform:translateY(-1px);box-shadow:0 16px 36px rgba(0,0,0,.2)}
.post-header{padding-bottom:15px;border-bottom:1px solid rgba(129,189,147,.09)}
.post-avatar{border-radius:15px;box-shadow:0 5px 16px rgba(36,193,111,.12)}
.post-user-info strong{font-size:14px;font-weight:850;color:#effff4}
.post-user-info small{font-size:10px;color:#819989}
.post-text{margin:17px 0 15px;font-size:14px;line-height:1.95;color:#e5f1e9}
.post-media-image{width:100%;max-height:620px;object-fit:contain;margin:0 0 4px;border:1px solid rgba(116,197,145,.16);border-radius:17px;background:#030b06}
.post-stats{padding:14px 2px 12px;color:#9ab0a0;font-size:11px;border-bottom-color:rgba(129,189,147,.12)}
.post-actions{gap:7px;padding-top:12px}
.post-actions button{min-height:42px;border:1px solid transparent;border-radius:12px;color:#a5b9aa;font-size:11px;font-weight:700}
.post-actions button:hover{border-color:rgba(91,218,139,.12);background:rgba(53,139,82,.1)}
.post-actions button.liked{color:#ff7b91;background:rgba(255,93,125,.07)}
.post-actions button.saved{color:#80e8a7;background:rgba(78,198,121,.08)}
.post-card .delete-content-button{width:38px;height:38px;border:1px solid rgba(255,255,255,.07);border-radius:12px;background:rgba(255,255,255,.025)}
@media(max-width:700px){.community-welcome{gap:12px;min-height:100px;margin-top:18px;padding:17px 15px;border-radius:19px}.community-welcome-icon{width:42px;height:42px;flex-basis:42px;border-radius:14px}.community-welcome-copy h3{font-size:15px}.community-welcome-copy p{font-size:11px}.community-welcome-mark{width:41px;height:41px;flex-basis:41px;border-radius:14px;font-size:20px}.feed-heading{margin:27px 1px 15px;align-items:center}.feed-heading h2{font-size:21px}.feed-heading p{font-size:11px}.feed-heading .primary-button{min-height:43px;padding:0 12px;font-size:11px}.feed{gap:14px}.post-card{padding:16px;border-radius:19px}.post-text{font-size:13px;margin:15px 0}.post-actions{gap:3px}.post-actions button{gap:5px;min-height:40px;padding:0 5px;font-size:10px}.post-actions button svg{width:17px;height:17px}.post-media-image{max-height:520px;border-radius:14px}}

/* Restore stories rail and highlight repost action */
.stories-section:not(.community-welcome){margin-top:26px;padding:22px 23px;border:1px solid rgba(104,218,151,.19);border-radius:22px;background:radial-gradient(ellipse at 8% 0%,rgba(31,143,79,.12),transparent 42%),linear-gradient(145deg,rgba(11,30,18,.97),rgba(6,17,10,.98));box-shadow:0 13px 32px rgba(0,0,0,.13)}
.stories-section:not(.community-welcome) .section-heading h3{font-size:19px;font-weight:850;color:#effff4}
.stories-section:not(.community-welcome) .stories-row{gap:20px;margin-top:20px;padding:2px 1px 4px}
.stories-section:not(.community-welcome) .story{min-width:65px;cursor:pointer}
.stories-section:not(.community-welcome) .story-ring{width:65px;height:65px;padding:3px;background:linear-gradient(145deg,#b0ffd0,#37d887,#08713d);box-shadow:0 0 0 1px rgba(99,235,157,.12),0 5px 17px rgba(43,194,112,.13)}
.stories-section:not(.community-welcome) .story-ring>span{border-color:#0b1b11;background:linear-gradient(145deg,#173c27,#0c2115);color:#b7f6cb;font-size:20px}
.stories-section:not(.community-welcome) .story small{font-size:11px;color:#b3c8b9;font-weight:650}
.post-actions button.reposted{color:#75e5a2;border-color:rgba(91,218,139,.17);background:rgba(53,160,91,.12)}
@media(max-width:700px){.stories-section:not(.community-welcome){margin-top:18px;padding:18px 15px;border-radius:19px}.stories-section:not(.community-welcome) .stories-row{gap:16px;margin-top:17px}.stories-section:not(.community-welcome) .story-ring{width:59px;height:59px}.post-actions button.reposted{background:rgba(53,160,91,.14)}}

/* LIVORA Stories — real member moments */
.stories-section.stories-real{margin:24px 0 30px;padding:21px 22px 18px;border:1px solid rgba(105,222,151,.2);border-radius:23px;background:radial-gradient(ellipse at 92% 0%,rgba(33,166,91,.16),transparent 40%),linear-gradient(145deg,#0c2115 0%,#07130c 76%);box-shadow:0 14px 38px rgba(0,0,0,.17)}
.stories-topline{display:flex;align-items:flex-start;justify-content:space-between;gap:14px;margin-bottom:18px}
.stories-topline h3{margin:5px 0 3px;color:#effff4;font-size:20px;font-weight:900}
.stories-topline p{margin:0;color:#829b8b;font-size:11px}
.stories-topline .live-indicator{margin-top:8px}
.stories-real .stories-row{display:flex;align-items:flex-start;gap:18px;overflow-x:auto;padding:2px 2px 7px;scrollbar-width:none}
.stories-real .stories-row::-webkit-scrollbar{display:none}
.stories-real .story{display:flex;flex:0 0 70px;flex-direction:column;align-items:center;gap:8px;min-width:70px;padding:0;border:0;background:transparent;cursor:pointer}
.stories-real .story-ring{display:grid;place-items:center;width:68px;height:68px;padding:3px;border-radius:50%;background:linear-gradient(145deg,#b4ffd0 0%,#42dc91 48%,#087541 100%);box-shadow:0 0 0 1px rgba(112,240,166,.13),0 5px 18px rgba(35,197,111,.15);transition:transform .2s,box-shadow .2s}
.stories-real .story:hover .story-ring{transform:translateY(-3px);box-shadow:0 0 0 2px rgba(130,245,175,.18),0 8px 22px rgba(35,197,111,.23)}
.stories-real .story-ring>span{display:grid;place-items:center;width:100%;height:100%;overflow:hidden;border:2px solid #0a1a10;border-radius:50%;background:linear-gradient(145deg,#193c27,#0b1b11);color:#c4f6d4;font-size:21px;font-weight:850}
.stories-real .story-photo-ring>span{background:#07120b}
.stories-real .story-photo-ring img{width:100%;height:100%;object-fit:cover;border-radius:50%}
.stories-real .story small{display:block;max-width:76px;overflow:hidden;color:#b7c9bd;font-size:10px;font-weight:650;text-overflow:ellipsis;white-space:nowrap}
.stories-real .story-add .story-ring{background:linear-gradient(145deg,#a5f8c3,#39d889)}
.stories-real .story-add-inner{color:#082616!important;background:linear-gradient(145deg,#e4ffed,#9af0bb)!important}
.stories-empty{align-self:center;min-height:60px;display:flex;align-items:center;color:#809889;font-size:11px;line-height:1.7}
.story-create-modal{width:min(520px,calc(100vw - 24px));padding:23px;border:1px solid rgba(110,224,153,.22);border-radius:24px;background:radial-gradient(ellipse at 90% 0%,rgba(36,165,91,.17),transparent 40%),#09170f;box-shadow:0 30px 100px rgba(0,0,0,.72);direction:rtl}
.story-create-modal .modal-header{display:flex;justify-content:space-between;align-items:center;padding-bottom:16px;margin-bottom:18px;border-bottom:1px solid rgba(155,210,170,.12)}
.story-create-modal .modal-header h3{margin:5px 0 0;color:#effff4;font-size:23px;font-weight:900}
.story-upload-zone{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:9px;min-height:160px;padding:20px;border:1px dashed rgba(107,228,153,.38);border-radius:18px;background:rgba(33,119,66,.09);color:#85e8a9;text-align:center;cursor:pointer}
.story-upload-zone strong{color:#e8fff0;font-size:14px}
.story-upload-zone small{color:#829b8b;font-size:11px}
.story-upload-zone input{position:absolute;width:1px;height:1px;opacity:0}
.story-upload-preview{display:block;width:100%;max-height:330px;object-fit:contain;margin-top:14px;border-radius:16px;background:#020904}
.story-caption-input{box-sizing:border-box;width:100%;margin-top:14px;padding:14px 15px;border:1px solid rgba(129,196,148,.17);border-radius:13px;background:#06110a;color:#effff4;font:inherit;outline:none}
.story-caption-input:focus{border-color:#55d98b;box-shadow:0 0 0 3px rgba(85,217,139,.09)}
.story-modal-footer{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:16px}
.story-modal-footer small{color:#8aa391;font-size:10px;line-height:1.6}
.story-modal-footer .primary-button{min-height:45px;padding:0 18px;border-radius:13px;font-weight:850}
.story-viewer-backdrop{position:fixed;z-index:1200;inset:0;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(0,0,0,.88);backdrop-filter:blur(12px)}
.story-viewer{position:relative;display:flex;flex-direction:column;width:min(430px,100%);height:min(780px,calc(100dvh - 36px));overflow:hidden;border:1px solid rgba(124,229,161,.22);border-radius:22px;background:#06100a;box-shadow:0 28px 90px rgba(0,0,0,.65)}
.story-viewer-progress{height:3px;margin:10px 12px 0;border-radius:9px;background:rgba(255,255,255,.18)}
.story-viewer-progress span{display:block;width:100%;height:100%;border-radius:9px;background:#7ae6a3}
.story-viewer header{display:flex;align-items:center;gap:10px;padding:13px 15px;color:#f1fff5}
.story-viewer-avatar{width:37px;height:37px;display:grid;place-items:center;overflow:hidden;border-radius:50%;background:#1d5535;color:#d5ffe2;font-weight:850}
.story-viewer-avatar img{width:100%;height:100%;object-fit:cover}
.story-viewer header>div:nth-child(2){display:flex;flex-direction:column;gap:3px}
.story-viewer header strong{font-size:12px}
.story-viewer header small{font-size:10px;color:#93a99a}
.story-viewer header button{margin-inline-start:auto;width:35px;height:35px;border:0;border-radius:11px;background:rgba(255,255,255,.07);color:white}
.story-viewer-image{flex:1;min-height:0;width:100%;object-fit:contain;background:#020704}
.story-viewer>p{margin:0;padding:14px 17px;color:#eaffef;font-size:13px;line-height:1.7}
@media(max-width:600px){.stories-section.stories-real{margin:18px 0 24px;padding:18px 15px 15px;border-radius:20px}.stories-topline h3{font-size:18px}.stories-real .stories-row{gap:14px}.stories-real .story{flex-basis:64px;min-width:64px}.stories-real .story-ring{width:62px;height:62px}.story-create-modal{padding:18px 15px;border-radius:20px}.story-viewer{width:100%;height:calc(100dvh - 24px);border-radius:18px}}


/* LIVORA profile refresh — emerald original palette */
.profile-page{
  max-width:900px;
  margin:0 auto 34px;
  overflow:hidden;
  border:1px solid rgba(91,235,151,.18);
  border-radius:26px;
  background:linear-gradient(180deg,#07150e 0%,#030c08 100%);
  box-shadow:0 18px 55px rgba(0,0,0,.28);
}
.profile-cover{
  height:230px;
  background-color:#06170e;
  background-image:radial-gradient(ellipse at 78% 12%,rgba(51,231,137,.25),transparent 35%),linear-gradient(120deg,#06170e,#0b3822 55%,#04130b);
}
.profile-cover:before,.profile-cover:after{border-color:rgba(95,241,157,.2)}
.profile-cover-mark{right:25px;bottom:25px;color:rgba(211,255,227,.7);font-size:12px;letter-spacing:5px}
.profile-header-card{
  padding:0 28px 26px;
  background:linear-gradient(180deg,rgba(5,20,12,.98),rgba(3,12,8,.98));
}
.profile-identity{
  min-height:0;
  margin:-88px auto 0;
  display:flex;
  flex-direction:column;
  align-items:center;
  justify-content:center;
  gap:12px;
  text-align:center;
}
.profile-avatar-wrap{
  width:154px;height:154px;flex:0 0 154px;
  border:5px solid #06130b;
  outline:3px solid #42e991;
  box-shadow:0 0 0 9px rgba(47,232,132,.09),0 12px 34px rgba(0,0,0,.5);
}
.profile-online-dot{right:5px;bottom:7px;width:24px;height:24px;border:4px solid #06130b}
.profile-name-block{padding:0;display:flex;flex-direction:column;align-items:center}
.profile-name-block h2{justify-content:center;font-size:25px}
.profile-name-block>span{margin-top:7px;font-size:14px}
.profile-stats-row{
  max-width:760px;
  margin:27px auto 22px;
  padding:0;
  gap:12px;
  border:0;
}
.profile-stats-row button{
  min-height:94px;
  justify-content:center;
  gap:7px;
  border:1px solid rgba(104,226,151,.17)!important;
  border-radius:18px;
  background:linear-gradient(145deg,rgba(16,43,27,.78),rgba(5,19,11,.9));
  transition:transform .18s ease,border-color .18s ease;
}
.profile-stats-row button:active{transform:scale(.98)}
.profile-stats-row button:last-child{border:1px solid rgba(104,226,151,.17)!important}
.profile-stats-row strong{font-size:26px;color:#effff4}
.profile-stats-row span{font-size:13px;color:#9ab4a3}
.profile-action-buttons{max-width:760px;margin:0 auto;gap:12px}
.profile-primary-action,.profile-secondary-action{min-height:58px;border-radius:17px;font-size:15px}
.profile-primary-action{
  background:linear-gradient(110deg,#9af8bd,#38df8d);
  color:#032213;
  box-shadow:0 7px 22px rgba(43,221,126,.16);
}
.profile-secondary-action{background:linear-gradient(145deg,#10271a,#09170f);border-color:rgba(113,226,157,.2)}
.profile-bio{margin:22px auto 0;color:#c2d5c8;font-size:15px}
.profile-extra-info{justify-content:center;gap:18px;margin-top:13px;color:#91b29d}
.profile-tabs{
  display:flex;
  justify-content:space-between;
  overflow-x:auto;
  overscroll-behavior-x:contain;
  scrollbar-width:none;
  padding:0 8px;
  background:#06130c;
}
.profile-tabs::-webkit-scrollbar{display:none}
.profile-tabs button{
  flex:0 0 auto;
  min-width:90px;
  padding:17px 12px 14px;
  font-size:13px;
  white-space:nowrap;
}
.profile-tabs button.active{color:#7af0a7;border-bottom-color:#48e78d}
.profile-posts-list{padding:18px}
.profile-post-card,.profile-follow-search{
  border:1px solid rgba(104,226,151,.15);
  border-radius:19px;
  background:linear-gradient(145deg,#0b1d12,#07130c);
}
.profile-empty{color:#7deba5}
.profile-about-panel{padding:22px}
.profile-about-panel .privacy-setting-card{
  border:1px solid rgba(104,226,151,.16);
  border-radius:20px;
  background:linear-gradient(145deg,#0c2115,#06120b);
}
@media(max-width:700px){
  .profile-page{margin:0 auto 22px;border-radius:20px}
  .profile-cover{height:185px}
  .profile-header-card{padding:0 14px 20px}
  .profile-identity{margin-top:-76px;gap:11px}
  .profile-avatar-wrap{width:132px;height:132px;flex-basis:132px}
  .profile-name-block h2{font-size:22px}
  .profile-stats-row{gap:7px;margin:23px auto 17px}
  .profile-stats-row button{min-height:82px;border-radius:14px}
  .profile-stats-row strong{font-size:22px}
  .profile-stats-row span{font-size:11px}
  .profile-action-buttons{gap:8px}
  .profile-primary-action,.profile-secondary-action{min-height:53px;padding:0 8px;font-size:13px;gap:6px}
  .profile-bio{margin-top:17px;font-size:14px}
  .profile-tabs{padding:0 3px}
  .profile-tabs button{min-width:76px;padding:15px 8px 12px;font-size:12px}
  .profile-posts-list{padding:12px}
  .profile-about-panel{padding:15px}
}

.story-audio-toggle .story-audio-icon{position:relative;display:inline-flex;align-items:center;justify-content:center}.story-audio-toggle .story-audio-icon i{position:absolute;width:25px;height:2.5px;border-radius:3px;background:#ff7777;transform:rotate(-45deg);box-shadow:0 0 0 1px #06100a}.story-audio-toggle.is-muted{color:#ff9b9b!important;background:rgba(255,95,95,.13)!important}


/* LIVORA profile refresh — Instagram-inspired responsive layout */
.profile-page{max-width:980px;border-radius:24px;background:linear-gradient(180deg,#07160e 0%,#050e09 100%);box-shadow:0 18px 55px rgba(0,0,0,.22)}
.profile-cover{height:260px!important}
.profile-cover-mark{z-index:1}
.profile-header-pro{padding:0 30px 26px!important}
.profile-identity-pro{display:flex!important;flex-direction:column!important;align-items:center!important;gap:13px!important;margin-top:-86px!important;text-align:center}
.profile-avatar-pro{width:148px!important;height:148px!important;flex-basis:148px!important;border:6px solid #07160e!important;outline:3px solid #4de995!important;box-shadow:0 0 0 8px rgba(66,226,137,.10),0 15px 35px #0009!important}
.profile-name-pro{display:flex!important;flex-direction:column!important;align-items:center!important;padding:0!important}
.profile-name-pro h2{font-size:25px!important;gap:8px}
.profile-name-pro>span{font-size:14px!important;color:#91a99a!important}
.profile-member-label{display:inline-flex;align-items:center;gap:6px;margin-top:9px;padding:6px 11px;border:1px solid rgba(89,232,151,.18);border-radius:30px;background:rgba(69,208,125,.08);color:#8feab1;font-size:11px}
.profile-bio-pro{max-width:560px;margin:17px auto 0!important;font-size:15px!important}
.profile-extra-pro{justify-content:center;margin-top:10px}
.profile-stats-pro{max-width:600px!important;margin:24px auto 19px!important;padding:17px 0!important;border:1px solid rgba(130,190,150,.13)!important;border-radius:17px;background:rgba(13,37,23,.58)}
.profile-stats-pro button{gap:7px}
.profile-stats-pro strong{font-size:25px!important}
.profile-stats-pro span{font-size:12px!important}
.profile-actions-pro{max-width:600px;margin:0 auto;gap:10px}
.profile-actions-pro .profile-primary-action,.profile-actions-pro .profile-secondary-action{min-height:49px;font-size:14px;border-radius:13px}
.profile-actions-pro .profile-primary-action{box-shadow:0 8px 24px rgba(51,215,131,.14)}
.profile-tabs-pro{position:sticky;top:0;z-index:5;justify-content:flex-start;overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:none;background:rgba(5,17,10,.96);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);padding:0 10px}
.profile-tabs-pro::-webkit-scrollbar{display:none}
.profile-tabs-pro button{display:inline-flex;align-items:center;justify-content:center;gap:7px;flex:0 0 auto;min-width:112px;padding:17px 13px 14px;font-size:13px;white-space:nowrap}
.profile-posts-list{padding:18px 20px 24px}
.profile-post-card{border-radius:19px;background:linear-gradient(145deg,#0b1c12,#07130c);border-color:rgba(130,190,150,.13);padding:19px}
.profile-post-card>p{font-size:15px}
.profile-post-stats{align-items:center;flex-wrap:wrap}
.profile-empty{margin:18px;border:1px dashed rgba(110,220,150,.18);border-radius:20px;background:rgba(13,37,23,.25)}
.profile-about-panel{padding:22px}
.profile-editor-modal{max-height:min(88dvh,820px);overflow-y:auto;border:1px solid rgba(102,230,155,.2);box-shadow:0 25px 90px #000b}
@media(max-width:700px){
 .profile-page{border-radius:18px;margin-inline:0}
 .profile-cover{height:190px!important}
 .profile-header-pro{padding:0 15px 20px!important}
 .profile-identity-pro{margin-top:-73px!important;gap:10px!important}
 .profile-avatar-pro{width:122px!important;height:122px!important;flex-basis:122px!important}
 .profile-name-pro h2{font-size:21px!important}
 .profile-bio-pro{font-size:14px!important;line-height:1.8}
 .profile-stats-pro{margin:19px auto 15px!important;padding:13px 0!important}
 .profile-stats-pro strong{font-size:21px!important}
 .profile-stats-pro span{font-size:11px!important}
 .profile-actions-pro{gap:8px}
 .profile-actions-pro .profile-primary-action,.profile-actions-pro .profile-secondary-action{min-height:46px;padding-inline:8px;font-size:12px;gap:6px}
 .profile-tabs-pro button{min-width:100px;padding:15px 10px 12px;font-size:12px}
 .profile-posts-list{padding:12px}
 .profile-post-card{padding:15px}
}


/* LIVORA profile — refined social profile layout */
.profile-page{max-width:760px;border-radius:20px;background:#050f09;border:1px solid rgba(104,226,151,.15);box-shadow:0 16px 46px rgba(0,0,0,.24)}
.profile-cover{height:205px!important}
.profile-header-pro{padding:0 26px 24px!important}
.profile-identity-pro{margin-top:-78px!important;gap:12px!important}
.profile-avatar-pro{width:136px!important;height:136px!important;flex-basis:136px!important;border-width:5px!important;outline:2px solid #45e995!important;box-shadow:0 0 0 6px rgba(69,233,149,.08),0 12px 32px #0009!important}
.profile-name-pro h2{font-size:23px!important;font-weight:850;letter-spacing:-.3px}
.profile-member-label{margin-top:8px}
.profile-bio-pro{max-width:520px;margin:16px auto 0!important;font-size:14px!important;line-height:1.8}
.profile-extra-pro{display:flex;flex-wrap:wrap;justify-content:center;gap:15px;margin-top:10px;font-size:12px}
.profile-stats-pro{max-width:560px!important;margin:22px auto 18px!important;padding:0!important;border:0!important;border-radius:0!important;background:transparent!important;display:flex;justify-content:space-around}
.profile-stats-pro button{min-height:unset!important;flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;padding:8px 4px;border:0!important;border-inline-end:1px solid rgba(145,181,155,.16)!important;border-radius:0!important;background:transparent!important}
.profile-stats-pro button:last-child{border-inline-end:0!important}
.profile-stats-pro strong{font-size:22px!important;font-weight:850}
.profile-stats-pro span{font-size:12px!important}
.profile-actions-pro{max-width:560px!important;display:flex}
.profile-actions-pro .profile-primary-action,.profile-actions-pro .profile-secondary-action{min-height:46px!important;border-radius:11px!important;font-size:13px!important}
.profile-tabs-pro{border-top:1px solid rgba(145,181,155,.13);border-bottom:1px solid rgba(145,181,155,.13);justify-content:space-around!important;padding:0 5px!important}
.profile-tabs-pro button{min-width:0!important;flex:1 0 auto!important;padding:15px 10px 12px!important;font-size:12px!important}
.profile-posts-list{padding:16px!important}
.profile-post-card{border-radius:15px!important;padding:16px!important}
.profile-post-media{display:block;width:100%;max-height:560px;object-fit:contain;margin:12px 0 15px;border-radius:12px;background:#020704}
.profile-media-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3px;padding:3px}
.profile-media-tile{position:relative;display:block;aspect-ratio:1/1;min-width:0;overflow:hidden;background:#0b1a11}
.profile-media-tile img,.profile-media-tile video{display:block;width:100%;height:100%;object-fit:cover;transition:transform .22s ease}
.profile-media-tile:active img,.profile-media-tile:active video{transform:scale(.97)}
.profile-media-video{position:absolute;right:9px;top:9px;display:grid;place-items:center;width:29px;height:29px;border-radius:50%;background:rgba(0,0,0,.58);color:white;backdrop-filter:blur(8px)}
.profile-media-grid .profile-empty{grid-column:1/-1;margin:16px}
.profile-empty{min-height:210px}
.profile-about-panel{gap:13px}
@media(max-width:700px){
 .profile-page{max-width:none;border-radius:16px;margin-inline:0}
 .profile-cover{height:175px!important}
 .profile-header-pro{padding:0 13px 18px!important}
 .profile-identity-pro{margin-top:-67px!important;gap:9px!important}
 .profile-avatar-pro{width:116px!important;height:116px!important;flex-basis:116px!important}
 .profile-name-pro h2{font-size:20px!important}
 .profile-member-label{font-size:10px;padding:5px 9px}
 .profile-bio-pro{font-size:13px!important;margin-top:13px!important}
 .profile-stats-pro{margin:18px auto 14px!important}
 .profile-stats-pro strong{font-size:20px!important}
 .profile-stats-pro span{font-size:11px!important}
 .profile-actions-pro{gap:7px!important}
 .profile-actions-pro .profile-primary-action,.profile-actions-pro .profile-secondary-action{min-height:43px!important;padding-inline:7px!important;font-size:11px!important}
 .profile-tabs-pro button{padding:14px 7px 11px!important;font-size:11px!important}
 .profile-posts-list{padding:10px!important}
 .profile-media-grid{gap:2px;padding:2px}
}


/* Instagram-native mobile profile composition */
.profile-page{max-width:680px;margin:0 auto 24px;border:0;border-radius:0;background:#050e09;box-shadow:none;overflow:hidden}
.profile-header-card.profile-header-pro{padding:18px 16px 15px!important;background:transparent}
.profile-identity-pro{display:grid!important;grid-template-columns: minmax(112px,1fr) 2fr!important;align-items:center!important;justify-content:stretch!important;gap:12px!important;margin:0!important;text-align:initial!important}
.profile-avatar-pro{width:104px!important;height:104px!important;flex-basis:104px!important;justify-self:start;border:3px solid #07150d!important;outline:2px solid #45df8d!important;box-shadow:0 0 0 3px rgba(69,223,141,.08)!important}
.profile-stats-pro{display:flex!important;align-items:center;justify-content:space-around!important;gap:0!important;width:100%;max-width:none!important;margin:0!important;padding:0!important;border:0!important;background:transparent!important}
.profile-stats-pro button{display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:4px!important;min-height:58px!important;flex:1!important;padding:4px 2px!important;border:0!important;border-radius:0!important;background:transparent!important}
.profile-stats-pro strong{font-size:19px!important;line-height:1.2;color:#f4fff7!important}
.profile-stats-pro span{font-size:11px!important;color:#b5c5ba!important}
.profile-name-pro{display:flex!important;flex-direction:column!important;align-items:flex-start!important;margin:13px 0 0!important;padding:0!important;text-align:start!important}
.profile-name-pro h2{justify-content:flex-start!important;gap:6px!important;margin:0!important;font-size:15px!important;font-weight:800!important}
.profile-name-pro>span{display:none!important}
.profile-bio-pro{max-width:none!important;margin:4px 0 0!important;text-align:start!important;font-size:13px!important;line-height:1.55!important;color:#edf5ef!important}
.profile-extra-pro{display:flex!important;justify-content:flex-start!important;gap:12px!important;margin-top:6px!important;font-size:12px!important}
.profile-actions-pro{display:flex!important;max-width:none!important;gap:7px!important;margin:14px 0 0!important}
.profile-actions-pro .profile-primary-action,.profile-actions-pro .profile-secondary-action{display:flex!important;align-items:center!important;justify-content:center!important;min-height:36px!important;flex:1!important;padding:0 9px!important;border-radius:8px!important;font-size:12px!important;font-weight:750!important;box-shadow:none!important}
.profile-actions-pro .profile-primary-action{background:#173c27!important;color:#e8fff0!important}
.profile-actions-pro .profile-secondary-action{background:#183321!important;border:0!important;color:#e8fff0!important}
.profile-tabs-pro{position:sticky;top:0;z-index:5;display:flex!important;justify-content:space-around!important;gap:0!important;padding:0!important;border-top:1px solid rgba(190,220,198,.13);border-bottom:1px solid rgba(190,220,198,.13);background:#050e09!important}
.profile-tabs-pro button{display:flex!important;align-items:center!important;justify-content:center!important;gap:5px!important;min-width:0!important;flex:1 1 0!important;padding:13px 3px!important;border:0!important;border-bottom:2px solid transparent!important;font-size:10px!important;color:#9aaba0!important}
.profile-tabs-pro button.active{color:#eaffef!important;border-bottom-color:#45df8d!important}
.profile-posts-list{padding:10px 0!important}
.profile-post-card{margin:0 10px 10px!important;padding:13px!important;border-radius:12px!important;background:#09170f!important}
.profile-post-media{max-height:560px;margin:10px 0 12px!important;border-radius:4px!important}
.profile-media-grid{grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:2px!important;padding:2px!important}
.profile-media-tile{aspect-ratio:1/1!important}
.profile-empty{min-height:190px!important}
@media(max-width:700px){
 .profile-page{width:100%;max-width:none;margin:0 0 18px!important;border-radius:0!important}
 .profile-header-card.profile-header-pro{padding:14px 13px 13px!important}
 .profile-avatar-pro{width:88px!important;height:88px!important;flex-basis:88px!important}
 .profile-identity-pro{grid-template-columns:100px minmax(0,1fr)!important;gap:8px!important}
 .profile-stats-pro strong{font-size:18px!important}
 .profile-stats-pro span{font-size:10px!important}
 .profile-name-pro{margin-top:11px!important}
 .profile-actions-pro .profile-primary-action,.profile-actions-pro .profile-secondary-action{min-height:35px!important;font-size:11px!important}
 .profile-tabs-pro button{font-size:9px!important;padding:12px 1px!important}
 .profile-post-card{margin-inline:8px!important}
}


/* Mobile settings shortcut: anchored below the left account badge */
@media(max-width:700px){
 .topbar .mobile-menu-button{
   position:fixed!important;
   left:10px!important;
   right:auto!important;
   top:72px!important;
   z-index:75!important;
   width:34px!important;
   height:34px!important;
   display:grid!important;
   flex:0 0 34px!important;
   border-radius:10px!important;
   color:#9df4bd!important;
   background:rgba(8,27,16,.96)!important;
   border:1px solid rgba(91,222,143,.28)!important;
   box-shadow:0 5px 18px rgba(0,0,0,.25)!important;
 }
 .topbar{padding-inline:10px 10px}
 .mobile-menu-panel.settings-menu-panel{
   top:116px!important;
   left:10px!important;
   right:auto!important;
   width:min(285px,calc(100vw - 20px))!important;
   padding:10px!important;
   gap:4px!important;
   border-radius:14px!important;
   background:#08170e!important;
   border:1px solid rgba(91,222,143,.22)!important;
 }
 .settings-menu-heading{
   display:flex;align-items:center;gap:9px;
   padding:9px 11px 12px;
   margin-bottom:3px;
   color:#a6f2c0;
   border-bottom:1px solid rgba(190,220,198,.12);
   font-size:14px;
 }
 .settings-menu-panel button{
   min-height:45px!important;
   display:flex!important;
   align-items:center!important;
   gap:11px!important;
   padding:9px 11px!important;
   border-radius:9px!important;
   color:#e4f3e9!important;
   font-size:12px!important;
   text-align:start!important;
 }
 .settings-menu-panel button:disabled{opacity:.5}
 .settings-menu-value{
   margin-inline-start:auto;
   color:#82dba4;
   font-size:10px;
 }
}


/* Dedicated LIVORA settings screen */
.settings-page{width:min(760px,100%);margin:18px auto 30px;padding:clamp(16px,3vw,28px);border:1px solid rgba(117,213,151,.16);border-radius:20px;background:linear-gradient(160deg,rgba(10,29,17,.98),rgba(5,16,9,.98));box-shadow:0 18px 50px rgba(0,0,0,.2)}
.settings-page-heading{display:flex;align-items:center;justify-content:space-between;gap:15px;padding-bottom:20px;border-bottom:1px solid rgba(190,220,198,.12)}
.settings-page-heading h2{margin:5px 0 4px;font-size:25px;font-weight:850;color:#effff3}
.settings-page-heading p{margin:0;color:#91a99a;font-size:13px}
.settings-back-button{display:flex;align-items:center;gap:7px;padding:10px 13px;border:1px solid rgba(119,220,157,.2);border-radius:10px;background:#10291a;color:#c8f7d7;font-size:12px;font-weight:700;white-space:nowrap}
.settings-page-list{display:grid;gap:9px;padding-top:17px}
.settings-page-item{width:100%;min-height:82px;display:flex;align-items:center;gap:13px;padding:14px;border:1px solid rgba(164,205,177,.1);border-radius:13px;background:rgba(12,31,19,.72);color:#edf8f0;text-align:start;transition:border-color .18s,background .18s}
.settings-page-item:active{background:#112d1b;border-color:rgba(84,222,137,.38)}
.settings-page-item:disabled{opacity:.55}
.settings-page-icon{width:43px;height:43px;flex:0 0 43px;display:grid;place-items:center;border-radius:12px;background:rgba(73,202,125,.11);color:#79e5a2}
.settings-page-copy{display:grid;gap:5px;flex:1;min-width:0}
.settings-page-copy strong{font-size:14px;font-weight:800}
.settings-page-copy small{font-size:11px;color:#8fa797;line-height:1.5}
.settings-page-value{font-size:11px;color:#7ee2a0;white-space:nowrap}
.settings-page-chevron{flex:0 0 auto;color:#789584}
.settings-status-pill{padding:5px 9px;border-radius:20px;background:rgba(190,200,190,.1);color:#aab9ae;font-size:10px;white-space:nowrap}
.settings-status-pill.enabled{background:rgba(66,205,125,.12);color:#7be4a1}
@media(max-width:700px){
 .settings-page{width:100%;margin:10px auto 24px;padding:16px 12px;border-radius:15px}
 .settings-page-heading{align-items:flex-start;padding-bottom:16px}
 .settings-page-heading h2{font-size:22px}
 .settings-page-heading p{font-size:11px;line-height:1.6}
 .settings-back-button{padding:8px 9px;font-size:10px}
 .settings-page-list{gap:8px;padding-top:13px}
 .settings-page-item{min-height:76px;padding:11px 10px;gap:10px;border-radius:11px}
 .settings-page-icon{width:39px;height:39px;flex-basis:39px}
 .settings-page-copy strong{font-size:12px}
 .settings-page-copy small{font-size:10px}
}


/* Instagram-style connections page */
.follow-page{max-width:900px;margin:18px auto 30px;padding:22px 20px;border:1px solid rgba(125,190,145,.16);border-radius:20px;background:linear-gradient(145deg,rgba(9,28,17,.94),rgba(4,17,10,.96))}
.follow-page-heading{margin-bottom:0}
.follow-page-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;margin:18px 0 8px;padding:5px;border:1px solid rgba(143,190,156,.12);border-radius:14px;background:rgba(0,0,0,.2)}
.follow-page-tabs button{min-height:44px;padding:9px 7px;border:0;border-radius:10px;background:transparent;color:#91a99a;font:inherit;font-size:13px;font-weight:750;cursor:pointer;transition:background .18s,color .18s}
.follow-page-tabs button span{margin-inline-start:5px;color:#75d99b;font-size:11px}
.follow-page-tabs button.active{background:rgba(65,195,119,.15);color:#9af0b8;box-shadow:inset 0 0 0 1px rgba(83,216,135,.18)}
.follow-page-list{display:grid;gap:0;min-height:170px}
.follow-page-person{display:flex;align-items:center;gap:13px;min-height:78px;padding:12px 5px;border-bottom:1px solid rgba(145,190,155,.1)}
.follow-page-person:last-child{border-bottom:0}
.follow-page-avatar{width:49px;height:49px;flex:0 0 49px;display:grid;place-items:center;overflow:hidden;border-radius:15px;background:linear-gradient(145deg,#a1f4c1,#36c985);color:#062412;font-size:18px;font-weight:900}
.follow-page-avatar img{width:100%;height:100%;object-fit:cover}
.follow-page-person-name{display:grid;gap:5px;flex:1;min-width:0}
.follow-page-person-name strong{overflow:hidden;color:#effaf2;font-size:14px;font-weight:800;text-overflow:ellipsis;white-space:nowrap}
.follow-page-person-name small{color:#8da396;font-size:11px}
.follow-page-action{min-width:104px;min-height:37px;padding:8px 12px;border:1px solid rgba(74,211,132,.32);border-radius:11px;background:linear-gradient(135deg,#168b58,#116b45);color:#f0fff5;font:inherit;font-size:11px;font-weight:800;cursor:pointer}
.follow-page-action.is-following{border-color:rgba(145,180,153,.2);background:rgba(125,160,135,.1);color:#b4c7ba}
.follow-page-action:disabled{opacity:.55;cursor:wait}
@media(max-width:700px){
 .follow-page{width:100%;margin:10px auto 24px;padding:16px 12px;border-radius:15px}
 .follow-page-tabs{margin-top:14px}
 .follow-page-tabs button{font-size:11px;min-height:42px}
 .follow-page-person{gap:10px;min-height:72px;padding:10px 2px}
 .follow-page-avatar{width:43px;height:43px;flex-basis:43px;border-radius:13px}
 .follow-page-person-name strong{font-size:12px}
 .follow-page-person-name small{font-size:10px}
 .follow-page-action{min-width:88px;min-height:34px;padding:7px 8px;font-size:10px}
}


.follow-page-person-identity{display:flex;align-items:center;gap:12px;flex:1;min-width:0;padding:0;border:0;background:transparent;color:inherit;text-align:start;cursor:pointer}
.follow-page-person-identity .follow-page-person-name{flex:1}
.follow-page-person-identity:focus-visible{outline:2px solid #68dfa0;outline-offset:4px;border-radius:10px}


.profile-avatar-pro{touch-action:pan-y;user-select:none;-webkit-user-select:none;cursor:zoom-in}
.profile-avatar-pro .profile-avatar-image{-webkit-user-drag:none;pointer-events:none}
.profile-image-preview-overlay{position:fixed;inset:0;z-index:10050;background:rgba(0,0,0,.88);backdrop-filter:blur(12px);display:flex;align-items:center;justify-content:center;padding:24px;animation:profilePreviewFade .18s ease-out}
.profile-image-preview-overlay>img{display:block;max-width:min(92vw,560px);max-height:82vh;width:auto;height:auto;object-fit:contain;border-radius:18px;box-shadow:0 18px 70px rgba(0,0,0,.5)}
.profile-image-preview-close{position:absolute;top:max(22px,env(safe-area-inset-top));right:22px;width:44px;height:44px;border:1px solid rgba(255,255,255,.2);border-radius:50%;background:rgba(15,35,25,.85);color:#fff;display:grid;place-items:center;cursor:pointer}
@keyframes profilePreviewFade{from{opacity:0}to{opacity:1}}


/* Instagram-like profile photo viewer */
.profile-image-preview-overlay{position:fixed;inset:0;z-index:10050;display:flex;align-items:stretch;justify-content:center;padding:0;background:rgba(8,12,18,.91);backdrop-filter:blur(15px);-webkit-backdrop-filter:blur(15px);animation:profilePreviewFade .2s ease-out}
.profile-image-preview-content{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;width:min(100%,680px);min-height:100%;padding:76px 20px 28px}
.profile-image-preview-close{position:absolute;top:max(22px,env(safe-area-inset-top));right:20px;z-index:3;width:44px;height:44px;border:1px solid rgba(255,255,255,.18);border-radius:50%;background:rgba(20,27,34,.76);color:#fff;display:grid;place-items:center;cursor:pointer}
.profile-image-preview-photo-wrap{position:relative;width:min(68vw,390px);aspect-ratio:1/1;overflow:hidden;border-radius:50%;background:#18211d;box-shadow:0 18px 65px rgba(0,0,0,.42)}
.profile-image-preview-photo-wrap{isolation:isolate;background:#0b1710}
.profile-image-preview-photo-wrap img{position:absolute;inset:0;width:100%;height:100%;border-radius:50%}

.profile-image-preview-photo-wrap .profile-image-preview-backdrop{z-index:0;object-fit:cover;filter:blur(22px) brightness(.48);transform:scale(1.12)}
.profile-image-preview-photo-wrap .profile-image-preview-foreground{z-index:1;object-fit:contain;object-position:center;background:transparent;border-radius:50%;transform-origin:center;will-change:transform;pointer-events:none}
.profile-image-preview-edit{position:absolute;left:calc(50% - min(34vw,195px) + 12px);top:calc(50% + min(34vw,195px) - 78px);z-index:2;width:54px;height:54px;border:1px solid rgba(255,255,255,.16);border-radius:50%;background:#080d12;color:#fff;display:grid;place-items:center;cursor:pointer;box-shadow:0 5px 20px rgba(0,0,0,.4)}
.profile-image-preview-actions{position:absolute;left:18px;right:18px;bottom:max(28px,env(safe-area-inset-bottom));display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;align-items:start}
.profile-image-preview-actions button{display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:9px;min-width:0;padding:0 2px;border:0;background:transparent;color:#f4f7fa;font:inherit;cursor:pointer}
.profile-image-preview-actions button span{width:62px;height:62px;display:grid;place-items:center;border:1px solid rgba(255,255,255,.15);border-radius:50%;background:rgba(15,22,29,.62);color:#f7fbff}
.profile-image-preview-actions button strong{max-width:100%;font-size:11px;line-height:1.4;font-weight:750;text-align:center;color:#f4f7fa}
.profile-qr-overlay{position:fixed;inset:0;z-index:10060;display:grid;place-items:center;padding:22px;background:rgba(0,0,0,.82);backdrop-filter:blur(12px)}
.profile-qr-card{position:relative;width:min(100%,340px);padding:34px 22px 24px;border:1px solid rgba(255,255,255,.13);border-radius:24px;background:#111a17;color:#f4fff7;text-align:center}
.profile-qr-card h3{margin:8px 0 20px;font-size:17px}
.profile-qr-card img{display:block;width:220px;height:220px;max-width:100%;margin:0 auto;padding:10px;border-radius:14px;background:#fff;object-fit:contain}
.profile-qr-card p{margin:16px 0 0;color:#aabbb0;font-size:12px}
@media(max-width:480px){
 .profile-image-preview-content{padding:70px 12px 24px}
 .profile-image-preview-photo-wrap{width:min(70vw,330px)}
 .profile-image-preview-edit{left:calc(50% - min(35vw,165px) + 8px);top:calc(50% + min(35vw,165px) - 68px);width:48px;height:48px}
 .profile-image-preview-actions{left:8px;right:8px;gap:2px}
 .profile-image-preview-actions button span{width:54px;height:54px}
 .profile-image-preview-actions button strong{font-size:10px}
}


/* Keep the profile viewer above every app layer and the mobile navigation */
.profile-image-preview-overlay{position:fixed!important;inset:0!important;width:100vw;height:100vh;height:100dvh;z-index:2147483000!important;overflow:hidden;isolation:isolate}
.profile-image-preview-content{width:100%;height:100%;min-height:100vh;min-height:100dvh;padding-top:max(76px,env(safe-area-inset-top));padding-bottom:max(24px,env(safe-area-inset-bottom))}
.profile-image-preview-actions{bottom:max(30px,env(safe-area-inset-bottom));z-index:4}
.profile-image-preview-close{z-index:5}
.profile-image-preview-edit{z-index:5}


/* QR dialog must sit above profile tabs, app header and bottom navigation */
.profile-qr-overlay{position:fixed!important;inset:0!important;width:100vw;height:100vh;height:100dvh;z-index:2147483600!important;isolation:isolate}
.profile-qr-card{z-index:1}


/* Friend profile photos in search, conversations and chat header */
.chat-avatar img,.chat-contact-avatar img{width:100%;height:100%;display:block;object-fit:cover;border-radius:inherit}
.chat-avatar,.chat-contact-avatar{overflow:hidden;padding:0}

/* Circular crop editor: fill the circle, then allow drag/pinch framing */
.profile-image-preview-photo-wrap{touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none}
.profile-image-preview-photo-wrap:active{cursor:grabbing}

/* Post photos: 450px on mobile and 550px on desktop, fully visible */
.post-media-image,
.profile-post-media:not(video){
  display:block!important;
  width:min(100%,550px)!important;
  height:auto!important;
  max-width:550px!important;
  max-height:550px!important;
  object-fit:contain!important;
  margin:14px auto 8px!important;
  border-radius:15px!important;
}
@media(max-width:700px){
  .post-media-image,
  .profile-post-media:not(video){
    width:min(100%,450px)!important;
    max-width:450px!important;
    max-height:450px!important;
    margin:12px auto 8px!important;
    border-radius:13px!important;
  }
}


/* LIVORA Reels page */
.reels-page{width:100%;max-width:920px;margin:0 auto;padding:8px 0 36px}
.reels-heading{display:flex;align-items:center;justify-content:space-between;gap:16px;margin:0 0 22px}
.reels-heading h2{margin:5px 0;font-size:clamp(24px,4vw,32px);font-weight:900}
.reels-heading p{margin:0;color:var(--muted,#91a79b)}
.reels-list{display:flex;flex-direction:column;align-items:center;gap:24px;scroll-snap-type:y proximity}
.reel-card{width:min(100%,520px);scroll-snap-align:start;overflow:hidden;border:1px solid rgba(116,222,164,.16);border-radius:22px;background:rgba(7,25,17,.88);box-shadow:0 12px 34px rgba(0,0,0,.18)}
.reel-video{display:block;width:100%;height:min(68dvh,680px);max-height:680px;aspect-ratio:9/14;background:#020805;object-fit:contain}
.reel-details{padding:15px 17px 17px}
.reel-author{display:flex;align-items:center;gap:10px}
.reel-avatar{width:40px;height:40px;display:grid;place-items:center;flex:0 0 40px;border-radius:50%;background:linear-gradient(135deg,#9bf4c1,#27c98b);color:#07321f;font-weight:900}
.reel-author strong,.reel-author small{display:block}
.reel-author small{margin-top:3px;color:var(--muted,#91a79b);font-size:12px}
.reel-details>p{margin:12px 0;color:#edf7f0;white-space:pre-wrap}
.reel-actions{display:flex;align-items:center;flex-wrap:wrap;gap:9px;margin-top:13px}
.reel-actions button{display:inline-flex;align-items:center;gap:6px;padding:9px 11px;border:1px solid rgba(127,215,164,.12);border-radius:12px;background:rgba(17,49,33,.62);color:#d9eee1;font:inherit;font-size:13px;cursor:pointer}
.reel-actions button.liked{color:#ff6d91}
.reel-actions button.reposted{color:#7fe0ad}
.reels-empty{width:min(100%,520px);padding:46px 20px;border:1px dashed rgba(126,225,170,.24);border-radius:22px;text-align:center;color:#a9c4b3;background:rgba(7,25,17,.55)}
.reels-empty>svg{color:#7ce5ad}
.reels-empty h3{margin:12px 0 6px;color:#effaf2}
.reels-empty p{margin:0 0 18px}
@media(max-width:700px){
 .reels-page{padding-top:2px}
 .reels-heading{align-items:flex-start}
 .reels-heading .primary-button{white-space:nowrap;padding:10px 12px;font-size:13px}
 .reel-card{width:100%;border-radius:17px}
 .reel-video{height:62dvh;max-height:620px}
 .reel-details{padding:13px}
 .reel-actions{gap:6px}
 .reel-actions button{padding:8px 9px}
}


/* Publish exported editor video directly as a LIVORA Reel */
.reel-publish-modal{width:min(94vw,560px);max-height:88dvh;overflow:auto}
.reel-publish-preview{display:block;width:100%;max-height:48dvh;aspect-ratio:9/16;object-fit:contain;background:#020805;border-radius:16px;margin:4px 0 18px}
.reel-publish-progress{margin:14px 0;color:#9ce9bd;font-size:13px}
.reel-publish-progress>div{display:flex;justify-content:space-between;margin-bottom:8px}
.reel-publish-progress>span{display:block;height:7px;border-radius:20px;background:rgba(125,220,165,.14);overflow:hidden}
.reel-publish-progress i{display:block;height:100%;border-radius:20px;background:linear-gradient(90deg,#25b879,#8cf3b6);transition:width .2s}
.reel-publish-modal .modal-footer{gap:12px;flex-wrap:wrap}
.ve-publish-reel{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:12px 16px;border:1px solid rgba(111,232,165,.3);border-radius:14px;background:linear-gradient(135deg,#29b77b,#68e5a8);color:#042b1a;font-weight:850;cursor:pointer}
@media(max-width:700px){.reel-publish-modal{width:calc(100vw - 24px);padding:16px}.reel-publish-modal .modal-footer{align-items:stretch}.reel-publish-modal .modal-footer .primary-button{width:100%;justify-content:center}}


/* LIVORA Reels — immersive, balanced mobile-first presentation */
.reels-page{width:100%;max-width:760px;margin:0 auto;padding:12px 12px 120px}
.reels-heading{max-width:560px;margin:0 auto 20px;padding:8px 2px 18px;border-bottom:1px solid rgba(133,205,160,.12)}
.reels-heading h2{font-size:clamp(23px,4vw,30px);letter-spacing:-.6px}
.reels-heading p{font-size:13px;margin-top:5px}
.reels-heading .primary-button{min-height:46px;padding:0 17px;border-radius:15px;box-shadow:0 8px 22px rgba(46,208,132,.14)}
.reels-list{gap:30px;padding:0 0 24px;scroll-padding-bottom:110px}
.reel-card{width:min(100%,430px);border:1px solid rgba(135,220,170,.2);border-radius:24px;background:#06110b;box-shadow:0 20px 55px rgba(0,0,0,.3)}
.reel-media-stage{position:relative;width:100%;overflow:hidden;isolation:isolate;background:#020805;border-radius:23px;aspect-ratio:9/16}
.reel-video{position:absolute;inset:0;display:block;width:100%;height:100%;max-height:none;aspect-ratio:auto;object-fit:contain;background:#020805}
.reel-overlay-shade{position:absolute;inset:0;z-index:1;pointer-events:none;background:linear-gradient(180deg,rgba(0,0,0,.22),transparent 22%,transparent 58%,rgba(0,0,0,.72))}
.reel-overlay-author{position:absolute;z-index:2;left:14px;right:14px;bottom:18px;display:flex;align-items:center;gap:10px;color:#fff;text-shadow:0 1px 8px #000}
.reel-overlay-author>div{min-width:0;flex:1}
.reel-overlay-author strong,.reel-overlay-author small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.reel-overlay-author strong{font-size:14px;font-weight:850}
.reel-overlay-author small{font-size:11px;color:rgba(255,255,255,.75);margin-top:3px}
.reel-avatar{width:38px;height:38px;flex-basis:38px;border:2px solid rgba(255,255,255,.85);box-shadow:0 3px 12px #0007}
.reel-follow{padding:7px 11px;border:1px solid rgba(255,255,255,.5);border-radius:999px;background:rgba(6,22,13,.56);color:#fff;font-size:11px;font-weight:800;backdrop-filter:blur(12px)}
.reel-overlay-caption{position:absolute;z-index:2;left:16px;right:72px;bottom:68px;color:#fff;text-shadow:0 1px 8px #000}
.reel-overlay-caption p{margin:0;max-height:76px;overflow:hidden;font-size:13px;line-height:1.6;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical}
.reel-overlay-actions{position:absolute;z-index:3;right:12px;bottom:76px;display:flex;flex-direction:column;align-items:center;gap:15px}
.reel-overlay-actions button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-width:42px;padding:5px 3px;border:0;background:transparent;color:#fff;font:inherit;font-size:10px;font-weight:750;text-shadow:0 1px 8px #000;cursor:pointer;filter:drop-shadow(0 2px 5px rgba(0,0,0,.6))}
.reel-overlay-actions button.liked{color:#ff6689}
.reel-overlay-actions button.saved,.reel-overlay-actions button.reposted{color:#8af0b6}
.reels-empty{margin:0 auto}
@media(max-width:700px){
 .reels-page{padding:8px 12px calc(112px + env(safe-area-inset-bottom))}
 .reels-heading{margin-bottom:16px;padding-bottom:14px;gap:10px}
 .reels-heading h2{font-size:22px}
 .reels-heading p{font-size:11px}
 .reels-heading .primary-button{min-height:42px;padding:0 12px;font-size:11px}
 .reel-card{width:min(100%,420px);border-radius:21px}
 .reel-media-stage{border-radius:20px}
 .reel-overlay-actions{right:9px;bottom:72px;gap:13px}
 .reel-overlay-author{left:12px;right:12px;bottom:14px}
 .reel-overlay-caption{left:13px;right:66px;bottom:62px}
}


/* Immersive Instagram-style LIVORA Reels */
.reels-topline{display:none}
@media(max-width:700px){
  .app:has(.reels-page){padding-bottom:0}
  .reels-page{
    position:fixed;z-index:45;top:62px;right:0;bottom:calc(max(72px,env(safe-area-inset-bottom)) + 65px);left:0;
    width:100%;max-width:none;height:auto;margin:0;padding:0;overflow:hidden;background:#050709;
  }
  .reels-topline{
    position:absolute;z-index:5;top:0;left:0;right:0;height:48px;padding:0 17px;
    display:flex;align-items:center;justify-content:space-between;
    color:#fff;background:linear-gradient(180deg,rgba(0,0,0,.52),transparent);pointer-events:none
  }
  .reels-topline strong{font-size:18px;font-weight:900;letter-spacing:.2px;text-shadow:0 1px 8px #000}
  .reels-topline button{width:38px;height:38px;display:grid;place-items:center;border:1px solid rgba(255,255,255,.35);border-radius:50%;background:rgba(0,0,0,.25);color:#fff;pointer-events:auto}
  .reels-list{
    width:100%;height:100%;min-height:0;margin:0;padding:0;gap:0;display:flex;flex-direction:column;
    align-items:stretch;overflow-y:auto;overflow-x:hidden;overscroll-behavior-y:contain;
    scroll-snap-type:y mandatory;scrollbar-width:none;-webkit-overflow-scrolling:touch;
    touch-action:pan-y;
  }
  .reels-list::-webkit-scrollbar{display:none}
  .reel-card{
    position:relative;flex:0 0 100%;width:100%;height:100%;min-height:100%;margin:0;padding:0;
    overflow:hidden;border:0;border-radius:0;background:#020304;box-shadow:none;scroll-snap-align:start;scroll-snap-stop:normal
  }
  .reel-media-stage{position:absolute;inset:0;width:100%;height:100%;aspect-ratio:auto;overflow:hidden;border:0;border-radius:0;background:#020304}
  .reel-video{position:absolute;inset:0;width:100%;height:100%;max-height:none;object-fit:cover;object-position:center;background:#020304}
  .reel-overlay-shade{background:linear-gradient(180deg,rgba(0,0,0,.32),transparent 18%,transparent 55%,rgba(0,0,0,.78))}
  .reel-overlay-author{left:16px;right:78px;bottom:17px;gap:10px;min-height:45px}
  .reel-overlay-author strong{font-size:14px}
  .reel-overlay-author small{font-size:11px}
  .reel-avatar{width:42px;height:42px;flex:0 0 42px;border:2px solid #f7fff9;box-shadow:0 0 0 2px rgba(65,225,145,.5)}
  .reel-follow{padding:7px 13px;border-color:rgba(255,255,255,.7);font-size:12px;font-weight:800}
  .reel-overlay-caption{left:16px;right:78px;bottom:72px;max-width:calc(100% - 100px)}
  .reel-overlay-caption p{max-height:66px;font-size:13px;line-height:1.55;-webkit-line-clamp:3}
  .reel-overlay-actions{left:13px;right:auto;bottom:116px;gap:18px}
  .reel-overlay-actions button{min-width:48px;gap:5px;color:#fff;text-shadow:0 1px 6px #000}
  .reel-overlay-actions button svg{filter:drop-shadow(0 1px 5px #000)}
  .reel-overlay-actions button span{font-size:10px;font-weight:800;color:#fff;text-shadow:0 1px 5px #000}
  .reel-overlay-actions button.liked{color:#ff6685}
  .reel-overlay-actions button.saved{color:#82efb0}
  .reels-empty{width:calc(100% - 32px);margin:auto;align-self:center;border-radius:18px}
  .mobile-nav{z-index:110}
}
@media(min-width:701px){
  .reels-topline{display:none}
}


/* Reels finishing pass: balanced controls, desktop heading and sound control */
.reels-topline{
  display:flex;align-items:center;justify-content:space-between;
  min-height:52px;margin:0 0 16px;color:var(--text,#effaf2)
}
.reels-topline strong{font-size:24px;font-weight:900}
.reels-topline button{
  width:42px;height:42px;display:grid;place-items:center;
  border:1px solid rgba(126,225,170,.24);border-radius:50%;
  background:rgba(15,43,29,.8);color:#8df0b6;cursor:pointer
}
.reels-topline .reels-sound-toggle{margin-inline-start:8px}
@media(max-width:700px){
  .reels-page{top:62px}
  .reels-topline{
    position:absolute;z-index:6;top:0;left:0;right:0;
    height:52px;min-height:52px;margin:0;padding:0;
    display:block;background:linear-gradient(180deg,rgba(0,0,0,.58),transparent);
    pointer-events:none
  }
  .reels-topline strong{
    position:absolute;top:13px;right:18px;left:auto;
    font-size:19px;line-height:26px;color:#fff
  }
  .reels-topline button{
    position:absolute;top:7px;left:17px;width:39px;height:39px;
    border-color:rgba(255,255,255,.5);background:rgba(0,0,0,.28);
    color:#fff;pointer-events:auto
  }
  .reels-topline .reels-sound-toggle{left:65px;margin:0}
  /* Keep creator identity above the fixed bottom navigation while the video fills behind it. */
  .reel-overlay-author{bottom:calc(max(48px,env(safe-area-inset-bottom)) + 65px + 16px);right:17px;left:16px}
  .reel-overlay-caption{bottom:77px}
  .reel-overlay-actions{bottom:100px;left:7px}
}


/* Use real creator profile photos in the Reels identity badge */
.reel-avatar{overflow:hidden;display:inline-flex;align-items:center;justify-content:center;border-radius:50%;background:linear-gradient(135deg,#8df0b6,#16a66c);color:#062416;font-weight:900}
.reel-avatar img{display:block;width:100%;height:100%;border-radius:inherit;object-fit:cover;object-position:center}

.reel-avatar{padding:0;border:0;appearance:none;-webkit-appearance:none;cursor:pointer;flex:0 0 auto}
.reel-avatar:focus-visible{outline:2px solid #8df0b6;outline-offset:3px}

/* Instagram-style playback controls on Reels */
.reels-topline .reels-sound-toggle{display:none!important}
.reel-center-controls{position:absolute;z-index:5;left:50%;top:50%;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:16px;pointer-events:none}
.reel-center-controls button{display:grid;place-items:center;border:0;color:#fff;background:rgba(20,20,20,.58);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);border-radius:50%;pointer-events:auto;cursor:pointer}
.reel-mute-button{width:46px;height:46px}
.reel-play-button{width:88px;height:88px}
.reel-play-button svg{margin-left:2px}
.reel-center-controls button:active{transform:scale(.94)}
@media(max-width:600px){.reel-mute-button{width:44px;height:44px}.reel-play-button{width:82px;height:82px}}

/* Double-tap like animation for Reels */
.reel-double-tap-heart{position:absolute;z-index:8;left:50%;top:50%;transform:translate(-50%,-50%) scale(.35);display:grid;place-items:center;pointer-events:none;filter:drop-shadow(0 5px 18px rgba(0,0,0,.35));animation:reel-heart-pop .85s ease-out forwards}
@keyframes reel-heart-pop{0%{opacity:0;transform:translate(-50%,-50%) scale(.25)}18%{opacity:1;transform:translate(-50%,-50%) scale(1.12)}35%{transform:translate(-50%,-50%) scale(.96)}65%{opacity:1;transform:translate(-50%,-50%) scale(1)}100%{opacity:0;transform:translate(-50%,-50%) scale(1.12)}}


/* Reels content search */
@media(max-width:700px){
  .reels-topline{gap:10px;pointer-events:none}
  .reels-topline-actions{position:absolute;left:17px;top:5px;display:flex!important;flex-direction:row!important;align-items:center;justify-content:flex-start;gap:10px;width:auto;height:38px;pointer-events:auto}
  .reels-topline-actions button{position:relative!important;inset:auto!important;display:grid!important;flex:0 0 38px!important;width:38px!important;min-width:38px!important;height:38px!important;margin:0!important;padding:0!important;transform:none!important;opacity:1!important;visibility:visible!important;place-items:center;border:1px solid rgba(255,255,255,.38);border-radius:50%;background:rgba(0,0,0,.45);color:#fff;pointer-events:auto}
  .reels-topline .reel-search-input{position:absolute;left:104px;top:6px;width:calc(100% - 166px);height:36px;padding:0 13px;border:1px solid rgba(125,230,170,.5);border-radius:22px;background:rgba(0,12,7,.92);color:#fff;font:inherit;font-size:13px;outline:none;pointer-events:auto}
  .reels-topline .reel-search-input::placeholder{color:rgba(255,255,255,.68)}
}


/* Reels hashtag styling */
.reel-hashtag{display:inline;border:0;padding:0;margin:0 2px;background:transparent;color:#79e6ad;font:inherit;font-weight:800;text-decoration:none;cursor:pointer;text-shadow:0 0 10px rgba(74,220,145,.18)}
.reel-hashtag:active{opacity:.72}
.reel-hashtag-hint{display:block;margin-top:7px;color:var(--muted,#91a79b);font-size:12px;line-height:1.6}


/* Ensure Reel hashtags are actually tappable above the video layer */
.reel-overlay-caption{z-index:7!important;pointer-events:auto!important}
.reel-overlay-caption p{display:block!important;-webkit-line-clamp:unset!important;-webkit-box-orient:initial!important;overflow:visible!important;max-height:76px}
.reel-overlay-caption .reel-hashtag{position:relative;z-index:8;display:inline!important;pointer-events:auto!important;touch-action:manipulation;color:#79e6ad!important;font-weight:900;text-decoration:underline;text-underline-offset:3px;text-shadow:0 1px 7px #000}


/* Keep the Reel publishing dialog above the fixed mobile navigation */
.reel-publish-backdrop{z-index:300!important;isolation:isolate;padding:12px 12px calc(12px + env(safe-area-inset-bottom))!important;overflow-y:auto;align-items:center}
.reel-publish-backdrop .reel-publish-modal{position:relative;z-index:301;width:min(620px,calc(100vw - 24px));max-height:calc(100dvh - 24px - env(safe-area-inset-bottom));overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;margin:auto}
@media(max-width:700px){.reel-publish-backdrop{align-items:center!important}.reel-publish-backdrop .reel-publish-modal{max-height:calc(100dvh - 24px - env(safe-area-inset-bottom));padding:14px;border-radius:18px}.reel-publish-backdrop .reel-publish-preview{max-height:32dvh;object-fit:contain}}


/* Dedicated Reels discovery screen */
.reel-discovery-page{width:100%;max-width:760px;min-height:calc(100dvh - 190px);margin:0 auto;padding:18px 16px 120px;direction:rtl;color:#effaf3}
.reel-discovery-header{display:flex;align-items:center;gap:14px;margin:4px 0 22px}
.reel-discovery-header h2{margin:0;font-size:23px;font-weight:900}
.reel-discovery-back{width:42px;height:42px;display:grid;place-items:center;border:1px solid rgba(126,225,170,.22);border-radius:50%;background:#10251a;color:#8af5b6}
.reel-discovery-search{height:52px;display:flex;align-items:center;gap:11px;padding:0 16px;border:1px solid rgba(126,225,170,.35);border-radius:18px;background:#0b1a11;color:#8af5b6}
.reel-discovery-search input{flex:1;min-width:0;border:0;outline:0;background:transparent;color:#fff;font:inherit;font-size:15px}
.reel-discovery-search input::placeholder{color:#84998b}
.reel-discovery-search button{display:grid;place-items:center;color:#a8c5b3}
.reel-trending-tags,.reel-discovery-results{margin-top:25px}
.reel-trending-tags h3,.reel-discovery-results h3{margin:0 0 13px;font-size:16px;font-weight:850}
.reel-trending-tags>div{display:flex;flex-wrap:wrap;gap:9px}
.reel-trending-tags button{padding:9px 13px;border:1px solid rgba(111,232,165,.2);border-radius:999px;background:rgba(28,92,57,.28);color:#8af5b6;font-weight:800}
.reel-discovery-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.reel-discovery-tile{position:relative;min-width:0;aspect-ratio:3/4;overflow:hidden;border:1px solid rgba(126,225,170,.15);border-radius:12px;background:#08120c;text-align:right}
.reel-discovery-tile video{width:100%;height:100%;object-fit:cover}
.reel-discovery-tile span{position:absolute;inset:auto 0 0;padding:25px 8px 8px;overflow:hidden;color:#fff;font-size:11px;line-height:1.4;text-shadow:0 1px 6px #000;background:linear-gradient(transparent,rgba(0,0,0,.8));display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
@media(max-width:700px){.reel-discovery-page{padding:15px 13px calc(115px + env(safe-area-inset-bottom));min-height:calc(100dvh - 160px)}.reel-discovery-grid{gap:6px}.reel-discovery-tile{border-radius:9px}}


.reel-search-history{margin-top:22px;padding:14px;border:1px solid rgba(126,225,170,.16);border-radius:16px;background:rgba(11,26,17,.72)}
.reel-search-history-heading{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:9px}
.reel-search-history-heading h3{display:flex;align-items:center;gap:7px;margin:0;color:#eaf8ef;font-size:14px;font-weight:850}
.reel-search-history-heading h3 svg{color:#86e8ae}
.reel-search-history-heading>button{border:0;background:transparent;color:#86e8ae;font:inherit;font-size:12px;font-weight:750}
.reel-search-history-list{display:flex;flex-direction:column}
.reel-search-history-item{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:42px;border-top:1px solid rgba(255,255,255,.055)}
.reel-search-history-query{display:flex;align-items:center;gap:10px;flex:1;min-width:0;padding:8px 2px;border:0;background:transparent;color:#d9e9df;text-align:right;font:inherit;font-size:13px}
.reel-search-history-query svg{flex:0 0 auto;color:#829b8b}
.reel-search-history-query span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.reel-search-history-remove{display:grid;place-items:center;width:30px;height:30px;border:0;border-radius:9px;background:rgba(255,255,255,.045);color:#9bb2a3}
.reel-search-history-remove:active,.reel-search-history-heading>button:active{opacity:.65}


/* Reels discovery layout inspired by the supplied two-column search reference */
.reel-discovery-reference{max-width:100%;min-height:calc(100dvh - 70px);padding:22px 0 110px;background:#0b0e11}
.reel-discovery-reference .reel-discovery-header{display:flex;align-items:center;gap:14px;margin:4px 18px 22px}
.reel-discovery-reference .reel-discovery-back{flex:0 0 42px;border:0;background:transparent;color:#f4f7f5}
.reel-discovery-reference .reel-discovery-search{height:54px;flex:1;min-width:0;display:flex;align-items:center;gap:10px;padding:0 16px;border:0;border-radius:15px;background:#24282e;color:#8b929b}
.reel-discovery-reference .reel-discovery-search input{order:1;text-align:right;font-size:16px}
.reel-discovery-reference .reel-discovery-search>svg{order:2;flex:0 0 auto}
.reel-discovery-reference .reel-discovery-search button{order:3}
.reel-discovery-tabs{height:68px;display:grid;grid-template-columns:repeat(4,1fr);align-items:stretch;border-bottom:1px solid rgba(255,255,255,.12);margin-bottom:30px}
.reel-discovery-tabs button{position:relative;display:grid;place-items:center;border:0;background:transparent;color:#777e86}
.reel-discovery-tabs button.active{color:#fff}
.reel-discovery-tabs button.active:after{content:"";position:absolute;bottom:0;left:0;right:0;height:3px;background:#f4f6f5}
.reel-discovery-reference .reel-discovery-results{margin:0}
.reel-discovery-reference .reel-discovery-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:3px}
.reel-discovery-reference .reel-discovery-tile{aspect-ratio:0.82;border:0;border-radius:0;background:#171a1e}
.reel-discovery-reference .reel-discovery-tile video{object-fit:cover}
.reel-discovery-reference .reel-discovery-tile span{font-size:12px}
.reel-discovery-reference .reel-trending-tags,.reel-discovery-reference .reel-search-history{margin:0 14px 18px}
.reel-discovery-reference .reel-trending-tags h3,.reel-discovery-reference .reel-discovery-results>h3{display:none}
.reel-discovery-reference .reel-discovery-more{padding:0 16px 20px}
.reel-discovery-reference .reel-discovery-more h3{margin:0 0 12px;font-size:15px}
.reel-discovery-reference .reel-discovery-more>div{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
.reel-discovery-reference .reel-discovery-more button{padding:14px;border:1px solid rgba(255,255,255,.1);border-radius:12px;background:#1b2025;color:#edf4ef;text-align:right;font:inherit}
.reel-discovery-people{padding:0 16px}
.reel-discovery-people>p{color:#a4adb5;text-align:center;padding:26px 8px}
.reel-discovery-people>button{width:100%;display:flex;align-items:center;gap:12px;padding:12px 4px;border:0;border-bottom:1px solid rgba(255,255,255,.08);background:transparent;color:#f4f7f5;text-align:right}
.reel-discovery-person-avatar{width:48px;height:48px;flex:0 0 48px;display:grid;place-items:center;overflow:hidden;border-radius:50%;background:#202a25;color:#8ce5b0}
.reel-discovery-person-avatar img{width:100%;height:100%;object-fit:cover}
.reel-discovery-people>button>span:nth-child(2){display:flex;flex:1;min-width:0;flex-direction:column;gap:3px}
.reel-discovery-people small{color:#8d9b92}
@media(max-width:700px){.reel-discovery-reference{padding-top:18px}.reel-discovery-reference .reel-discovery-header{margin:4px 13px 20px}.reel-discovery-tabs{margin-bottom:28px}.reel-discovery-reference .reel-discovery-grid{gap:3px}}


.reel-overlay-actions .reel-delete-button{color:#ff7777!important}
.reel-overlay-actions .reel-delete-button:active{transform:scale(.94);opacity:.8}


.reel-more-wrap{position:relative;z-index:12;display:flex;flex-direction:column;align-items:center;pointer-events:auto}

/* Fix mobile Reels action hit-area and stacking above captions/video */
.reel-overlay-actions{z-index:30!important;pointer-events:auto!important;isolation:isolate}
.reel-overlay-actions>*{position:relative;z-index:31;pointer-events:auto!important}
.reel-overlay-actions .reel-more-wrap{z-index:40!important;pointer-events:auto!important;touch-action:manipulation}
.reel-overlay-actions .reel-more-trigger{position:relative;z-index:41;min-width:52px;min-height:52px;pointer-events:auto!important;touch-action:manipulation;cursor:pointer}
.reel-more-menu{z-index:10000!important;pointer-events:auto!important;touch-action:pan-y}
.reel-more-menu button{pointer-events:auto!important;touch-action:manipulation}

.reel-overlay-actions .reel-more-trigger{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;border:0;background:transparent;color:inherit;padding:4px 2px;font:inherit}
.reel-more-trigger>span{font-size:11px;line-height:1.2}
.reel-more-menu{position:absolute;right:calc(100% + 10px);bottom:0;z-index:1000;pointer-events:auto;min-width:176px;padding:6px;border:1px solid rgba(255,255,255,.13);border-radius:14px;background:rgba(17,22,20,.97);box-shadow:0 12px 34px rgba(0,0,0,.42);backdrop-filter:blur(16px);display:flex;flex-direction:column;gap:2px}
.reel-more-menu button{width:100%;display:flex;align-items:center;gap:10px;padding:11px 10px;border:0;border-radius:9px;background:transparent;color:#eef7f0;text-align:right;font:inherit;font-size:13px;white-space:nowrap}
.reel-more-menu button:active{background:rgba(255,255,255,.08)}
.reel-more-menu button.saved{color:#8ce5b0}
.reel-more-menu .reel-delete-menu-item{color:#ff7777}


/* Reels More menu is rendered inside its own action rail (no portal/backdrop).
   This avoids touch interception and stacking-context issues in mobile Pi Browser. */
.reel-more-wrap{position:relative!important;z-index:60!important;overflow:visible!important}
.reel-more-menu{position:absolute;left:calc(100% + 10px);right:auto;bottom:0;z-index:10000;min-width:190px;max-width:calc(100vw - 90px);max-height:55vh;overflow-y:auto;padding:8px;border:1px solid rgba(255,255,255,.16);border-radius:15px;background:rgba(9,18,13,.99);box-shadow:0 14px 40px rgba(0,0,0,.72);display:flex;flex-direction:column;gap:3px;pointer-events:auto;direction:rtl;overscroll-behavior:contain}
.reel-more-menu button{width:100%;min-height:48px;display:flex;align-items:center;gap:12px;padding:10px 12px;border:0;border-radius:10px;background:transparent;color:#f2fff6;text-align:right;font-family:inherit;font-size:14px;cursor:pointer;pointer-events:auto;touch-action:manipulation}
.reel-more-menu button:active{background:rgba(255,255,255,.1)}
.reel-more-menu button.saved{color:#8ce5b0}
.reel-more-menu .reel-delete-menu-item{color:#ff7777}
@media(max-width:700px){
  .reel-more-menu{left:calc(100% + 8px);right:auto;bottom:0;min-width:190px;max-width:calc(100vw - 82px);max-height:48vh}
}


/* In-app Reels sharing with friends */
.reel-friends-share-backdrop{position:fixed;inset:0;z-index:21000;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(0,0,0,.72);backdrop-filter:blur(9px);-webkit-backdrop-filter:blur(9px)}
.reel-friends-share-modal{width:min(440px,100%);max-height:min(78dvh,620px);display:flex;flex-direction:column;overflow:hidden;border:1px solid rgba(128,231,169,.22);border-radius:20px;background:#09130d;color:#f2fff6;box-shadow:0 22px 70px rgba(0,0,0,.58)}
.reel-friends-share-modal header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:18px;border-bottom:1px solid rgba(255,255,255,.09)}
.reel-friends-share-modal header strong,.reel-friends-share-modal header small{display:block}
.reel-friends-share-modal header strong{font-size:17px;font-weight:900}
.reel-friends-share-modal header small{margin-top:4px;color:#9aafa1;font-size:12px}
.reel-friends-share-modal header>button{width:36px;height:36px;display:grid;place-items:center;border:1px solid rgba(255,255,255,.12);border-radius:50%;background:#14231a;color:#fff}
.reel-friends-share-list{overflow:auto;padding:8px 12px 14px}
.reel-friends-share-list>p{padding:24px 10px;text-align:center;color:#aabbb0;font-size:13px;line-height:1.8}
.reel-friends-share-list>button{width:100%;display:flex;align-items:center;gap:12px;padding:12px 8px;border:0;border-bottom:1px solid rgba(255,255,255,.06);background:transparent;color:#f2fff6;text-align:inherit}
.reel-friend-avatar{width:43px;height:43px;flex:0 0 43px;display:grid;place-items:center;overflow:hidden;border-radius:50%;background:#17452c;color:#a5f2c1;font-weight:900}
.reel-friend-avatar img{width:100%;height:100%;object-fit:cover}
.reel-friend-name{min-width:0;flex:1}
.reel-friend-name strong,.reel-friend-name small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.reel-friend-name small{margin-top:3px;color:#91a497;font-size:11px}
.reel-friend-send{min-width:34px;display:flex;justify-content:center;color:#83e9ad;font-size:12px;font-weight:800}
.reel-friends-share-list>button:disabled{opacity:.55}


/* Premium friend-share action in the Reels rail */
.reel-overlay-actions .reel-share-friends-action{
  min-width:58px;gap:6px;padding:2px 0;background:transparent;
  color:#eafff1;text-shadow:none;filter:none
}
.reel-share-icon{
  width:43px;height:43px;display:grid;place-items:center;border-radius:50%;
  color:#9af2bb;background:linear-gradient(145deg,rgba(27,77,49,.92),rgba(7,20,13,.94));
  border:1px solid rgba(139,240,177,.55);
  box-shadow:0 5px 18px rgba(0,0,0,.42),inset 0 1px 0 rgba(255,255,255,.12);
  backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);
  transition:transform .18s ease,box-shadow .18s ease,background .18s ease
}
.reel-share-label{
  min-width:52px;padding:4px 7px;border:1px solid rgba(154,242,187,.2);
  border-radius:999px;background:rgba(4,15,9,.78);color:#d9f9e4;
  font-size:10px!important;font-weight:800;line-height:1.2;
  text-shadow:none!important;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)
}
.reel-overlay-actions .reel-share-friends-action:active .reel-share-icon{
  transform:scale(.92);background:linear-gradient(145deg,#28784b,#10291b);
  box-shadow:0 0 0 4px rgba(139,240,177,.12),0 5px 18px rgba(0,0,0,.42)
}


/* Unified LIVORA black and green controls for the complete Reels action rail */
.reel-overlay-actions{gap:13px!important;align-items:center}
.reel-overlay-actions .reel-action-button{
  width:58px;min-width:58px;min-height:58px;padding:0;
  display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;
  border:0;background:transparent;color:#8ff0b4;text-shadow:none;filter:none;
  font:inherit;cursor:pointer
}
.reel-action-icon{
  width:43px;height:43px;flex:0 0 43px;display:grid;place-items:center;
  border:1px solid rgba(105,224,151,.48);border-radius:50%;
  color:#91efb4;background:linear-gradient(145deg,#102d1d 0%,#050b07 78%);
  box-shadow:0 5px 18px rgba(0,0,0,.48),inset 0 1px 0 rgba(142,244,181,.13);
  backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);
  transition:transform .18s ease,background .18s ease,border-color .18s ease,box-shadow .18s ease
}
.reel-action-label{
  min-width:42px;max-width:66px;padding:4px 7px;border:1px solid rgba(105,224,151,.25);
  border-radius:999px;background:rgba(3,13,7,.92);color:#a8edc1;
  font-size:10px!important;font-weight:800;line-height:1.2;text-align:center;
  text-shadow:none!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
  backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)
}
.reel-overlay-actions .reel-action-button:active .reel-action-icon{
  transform:scale(.92);background:linear-gradient(145deg,#1b5734,#030805);
  box-shadow:0 0 0 4px rgba(89,224,143,.16),0 5px 18px rgba(0,0,0,.48)
}
.reel-overlay-actions .reel-like-action.liked .reel-action-icon{
  color:#9af2bb;border-color:rgba(105,240,159,.8);background:linear-gradient(145deg,#17683b,#06130b)
}
.reel-overlay-actions .reel-repost-action.reposted .reel-action-icon{
  color:#b0f7c8;border-color:rgba(139,240,177,.8);background:linear-gradient(145deg,#17683b,#06130b)
}
.reel-overlay-actions .reel-share-friends-action .reel-share-icon{
  color:#a4f4bf;border-color:rgba(105,240,159,.8);
  background:linear-gradient(145deg,#17683b,#06130b)
}
.reel-overlay-actions .reel-share-friends-action .reel-share-label{
  min-width:52px;border-color:rgba(105,224,151,.38);color:#b6f5cb;background:rgba(3,16,8,.96)
}
.reel-overlay-actions .reel-share-friends-action .reel-share-count{
  color:#8fe6ad;font-weight:800
}
.reel-overlay-actions .reel-more-trigger{min-width:58px;min-height:58px;gap:5px;padding:0}
.reel-overlay-actions .reel-more-trigger .reel-action-icon{color:#a4efbd}
@media(max-width:700px){
  /* Lift the complete action rail clear of the creator row and Follow button. */
  .reel-overlay-actions{left:10px;right:auto;bottom:205px!important;gap:10px!important}
}
@media(min-width:701px){
  .reel-overlay-actions{gap:12px!important}
}


/* LIVORA premium comments panel */
.comments-overlay{padding:16px!important;align-items:center!important}
.comments-dialog{border-color:rgba(105,224,151,.28)!important;background:linear-gradient(160deg,#07160e 0%,#030906 100%)!important;border-radius:24px!important;box-shadow:0 26px 90px rgba(0,0,0,.72),inset 0 1px 0 rgba(145,244,181,.06)!important}
.comments-dialog-header{min-height:66px!important;background:linear-gradient(90deg,rgba(13,48,28,.72),rgba(4,15,9,.88));border-bottom:1px solid rgba(115,226,165,.15)!important}
.comments-dialog-header strong{font-size:18px!important;font-weight:900;letter-spacing:.1px}
.comments-dialog-header button{background:rgba(102,218,145,.12)!important;border:1px solid rgba(105,224,151,.18)!important;color:#a4f1bd!important;transition:transform .18s ease,background .18s ease}
.comments-dialog-header button:active{transform:scale(.94);background:rgba(102,218,145,.22)!important}
.comments-list-scroll{scrollbar-width:thin;scrollbar-color:rgba(105,224,151,.28) transparent;background:linear-gradient(180deg,rgba(7,25,15,.3),rgba(1,7,4,.12))}
.comments-items{display:flex;flex-direction:column;gap:0}
.comment-item{display:flex;align-items:flex-start;gap:12px;padding:16px 2px;border-bottom:1px solid rgba(125,205,153,.11)}
.comment-author-avatar{width:42px!important;height:42px!important;min-width:42px;display:grid!important;place-items:center;border:1px solid rgba(105,224,151,.48)!important;background:linear-gradient(145deg,#1b6840,#071a0e)!important;color:#b6f5ca!important;font-weight:900;box-shadow:0 4px 14px rgba(0,0,0,.25)}
.comment-item>div:nth-child(2){padding-top:2px}
.comment-item>div:nth-child(2)>div strong{color:#a8efbf;font-size:13px}
.comment-item>div:nth-child(2)>div small{font-size:10px;color:#718b7a!important}
.comment-item>div:nth-child(2)>p{margin-top:7px!important;color:#effaf2!important;font-size:14px!important;line-height:1.75!important}
.comment-item>button[aria-label="Like comment"],.comment-item>button[aria-label="Unlike comment"]{color:#8de8ad!important}
.comment-item>button[aria-label="Like comment"]:active,.comment-item>button[aria-label="Unlike comment"]:active{transform:scale(.92)}
.comments-composer{padding:13px 15px calc(13px + env(safe-area-inset-bottom))!important;background:linear-gradient(180deg,#07180e,#041008)!important;border-top:1px solid rgba(105,224,151,.18)!important}
.comments-composer input{background:#0b2114!important;border-color:rgba(105,224,151,.3)!important;box-shadow:inset 0 1px 5px rgba(0,0,0,.22)}
.comments-composer input:focus{border-color:#63d98f!important;box-shadow:0 0 0 3px rgba(99,217,143,.1)}
.comments-composer button[type="submit"]{background:linear-gradient(145deg,#1d7544,#0b3a20)!important;color:#baf7cf!important;border:1px solid rgba(126,240,164,.35)!important;box-shadow:0 5px 16px rgba(0,0,0,.3)}
@media(max-width:700px){.comments-overlay{padding:12px!important;align-items:flex-end!important}.comments-dialog{width:100%!important;max-width:none!important;height:min(76dvh,680px)!important;max-height:calc(100dvh - 100px);border-radius:24px 24px 18px 18px!important}.comments-list-scroll{padding:12px 16px!important}.comment-item{padding:14px 0}}


/* Correct RTL comment row layout: avatar, content and reactions stay aligned */
.comments-items{width:100%;direction:rtl}
.comment-item{width:100%;display:grid!important;grid-template-columns:42px minmax(0,1fr) 36px;grid-template-rows:auto;column-gap:11px;row-gap:0;align-items:start;padding:16px 0!important;direction:rtl;text-align:right;box-sizing:border-box}
.comment-item>.comment-author-avatar{grid-column:1;grid-row:1;width:42px!important;height:42px!important}
.comment-item>.comment-content{grid-column:2;grid-row:1;min-width:0;width:100%;text-align:right;direction:rtl}
.comment-item .comment-meta{display:flex!important;align-items:center;justify-content:flex-start;gap:8px;flex-wrap:wrap;direction:rtl}
.comment-item .comment-meta strong{font-size:13px!important;color:#b7f4cb!important}
.comment-item .comment-meta small{font-size:10px!important;color:#7f9b89!important;white-space:normal}
.comment-item .comment-content>p{margin:7px 0 0!important;text-align:right;line-height:1.8!important;overflow-wrap:anywhere}
.comment-item>.comment-like-action{grid-column:3;grid-row:1;justify-self:center;align-self:center;min-width:32px!important;padding:4px!important;color:#8de8ad!important}
.comment-item>.comment-delete-action{grid-column:3;grid-row:1;justify-self:center;align-self:start;width:30px!important;height:30px!important;margin-top:44px}
.comment-item>.comment-delete-action+.comment-like-action{margin-top:78px}
@media(max-width:700px){.comment-item{grid-template-columns:40px minmax(0,1fr) 34px;column-gap:9px}.comment-item>.comment-author-avatar{width:40px!important;height:40px!important;min-width:40px}}


/* Real profile photos for every comment author */
.comment-item>.comment-author-avatar{
  appearance:none;-webkit-appearance:none;flex:0 0 42px;
  padding:0!important;overflow:hidden!important;cursor:pointer;
  border-radius:50%!important;line-height:1
}
.comment-author-avatar img{
  display:block;width:100%;height:100%;object-fit:cover;border-radius:inherit
}
.comment-author-avatar span{
  display:grid;width:100%;height:100%;place-items:center;
  font-size:15px;font-weight:900
}
@media(max-width:700px){
  .comment-item>.comment-author-avatar{flex-basis:40px}
}


/* Comment author label, pin status and owner moderation actions */
.comment-item{
  grid-template-columns:42px minmax(0,1fr) 38px!important;
  align-items:start!important;
}
.comment-item>.comment-content{grid-column:2!important;grid-row:1!important;min-width:0}
.comment-item>.comment-side-actions{
  grid-column:3!important;grid-row:1!important;
  display:flex;flex-direction:column;align-items:center;justify-content:flex-start;
  gap:7px;min-width:34px
}
.comment-side-actions button{
  display:grid;place-items:center;width:32px;height:32px;flex:0 0 32px;
  padding:0;border:0;border-radius:10px;background:transparent;
  cursor:pointer;transition:transform .16s ease,background .16s ease
}
.comment-side-actions button:active{transform:scale(.92)}
.comment-side-actions .comment-pin-action{
  color:#9debb8;background:rgba(105,224,151,.10);
  border:1px solid rgba(105,224,151,.16)
}
.comment-side-actions .comment-pin-action.active{
  color:#06190d;background:linear-gradient(145deg,#9af0b8,#49c982);
  box-shadow:0 3px 12px rgba(73,201,130,.2)
}
.comment-side-actions .comment-delete-action{
  color:#ff8ca2;background:rgba(255,95,125,.10);
  border:1px solid rgba(255,95,125,.12);margin:0!important
}
.comment-side-actions .comment-like-action{
  display:flex;flex-direction:column;align-items:center;justify-content:center;
  gap:2px;width:34px;height:auto;min-height:36px;padding:2px!important;
  color:#8de8ad!important
}
.comment-author-badge,.comment-pinned-badge{
  display:inline-flex;align-items:center;gap:4px;
  padding:3px 7px;border-radius:999px;font-size:10px;font-weight:850;
  line-height:1.3;white-space:nowrap
}
.comment-author-badge{
  color:#9af0b8;background:rgba(57,168,103,.16);
  border:1px solid rgba(105,224,151,.24)
}
.comment-pinned-badge{
  color:#c5f6d5;background:rgba(105,224,151,.10);
  border:1px solid rgba(105,224,151,.2)
}
@media(max-width:700px){
  .comment-item{grid-template-columns:40px minmax(0,1fr) 36px!important;column-gap:9px!important}
  .comment-item>.comment-side-actions{min-width:32px;gap:6px}
  .comment-side-actions button{width:30px;height:30px;flex-basis:30px}
}


/* Compact overflow menu for comment moderation */
.comment-side-actions{
  position:relative;
  display:flex!important;
  flex-direction:column!important;
  align-items:center!important;
  gap:8px!important;
}
.comment-options-wrap{position:relative;z-index:12;display:flex;justify-content:center}
.comment-side-actions .comment-options-trigger{
  display:grid;place-items:center;width:32px;height:32px;flex:0 0 32px;
  border:1px solid rgba(133,211,157,.2);border-radius:10px;
  color:#a8eabb;background:rgba(105,224,151,.09);
}
.comment-side-actions .comment-options-trigger:hover,
.comment-side-actions .comment-options-trigger[aria-expanded="true"]{
  color:#d8ffe3;background:rgba(105,224,151,.19);
  border-color:rgba(133,235,166,.4)
}
.comment-options-menu{
  position:absolute;top:0;right:calc(100% + 8px);z-index:30;
  min-width:158px;padding:6px;border-radius:13px;
  background:linear-gradient(155deg,#102b1b,#06150c);
  border:1px solid rgba(115,220,151,.28);
  box-shadow:0 12px 32px rgba(0,0,0,.48);
  display:flex;flex-direction:column;gap:3px;
  direction:rtl;animation:commentMenuIn .14s ease-out;
}
.comment-options-menu button{
  display:flex!important;align-items:center;justify-content:flex-start;
  gap:9px;width:100%!important;height:38px!important;flex:0 0 38px!important;
  padding:0 10px!important;border:0!important;border-radius:9px!important;
  background:transparent!important;color:#dff5e6!important;
  font-family:inherit;font-size:12px;font-weight:700;white-space:nowrap;
  text-align:right;cursor:pointer
}
.comment-options-menu button:hover{background:rgba(111,220,150,.12)!important}
.comment-options-menu .comment-menu-pin{color:#a9efbe!important}
.comment-options-menu .comment-menu-delete{color:#ff9aaa!important}
.comment-options-menu .comment-menu-delete:hover{background:rgba(255,95,125,.1)!important}
@keyframes commentMenuIn{
  from{opacity:0;transform:translateX(4px) scale(.97)}
  to{opacity:1;transform:translateX(0) scale(1)}
}
@media(max-width:700px){
  .comment-side-actions .comment-options-trigger{width:30px;height:30px;flex-basis:30px}
  .comment-options-menu{min-width:148px;right:calc(100% + 6px)}
}


/* Keep comment overflow menu inside the comments panel on RTL mobile layouts */
.comment-options-wrap{position:relative;overflow:visible!important}
.comment-options-menu{
  left:calc(100% + 8px)!important;
  right:auto!important;
  top:0!important;
  max-width:min(190px,calc(100vw - 110px));
  z-index:60!important;
}
.comment-side-actions{overflow:visible!important;position:relative;z-index:20}
.comment-item{overflow:visible!important}
.comments-items{overflow:visible!important}
@media(max-width:700px){
  .comment-options-menu{
    left:calc(100% + 6px)!important;
    right:auto!important;
    min-width:145px;
    max-width:calc(100vw - 105px);
  }
}


/* Nested comment replies - LIVORA dark green theme */
.comment-reply-trigger{
  display:inline-flex;align-items:center;gap:6px;margin-top:9px;
  padding:4px 8px;border:1px solid rgba(105,224,151,.16);
  border-radius:8px;background:rgba(105,224,151,.06);
  color:#9debb8;font-family:inherit;font-size:11px;font-weight:750;
  cursor:pointer
}
.comment-reply-trigger:hover{background:rgba(105,224,151,.13)}
.comment-reply-composer{
  display:flex;align-items:center;gap:7px;margin-top:9px;
  padding:5px 6px 5px 10px;border-radius:14px;
  background:#07180e;border:1px solid rgba(105,224,151,.24)
}
.comment-reply-composer input{
  flex:1;min-width:0;border:0!important;outline:0!important;
  background:transparent!important;color:#e7f7ec!important;
  font:inherit;font-size:12px;padding:7px 2px
}
.comment-reply-composer input::placeholder{color:#789383}
.comment-reply-composer button{
  display:grid;place-items:center;width:30px;height:30px;flex:0 0 30px;
  border:0;border-radius:9px;background:linear-gradient(145deg,#25834e,#0c4827);
  color:#d8ffe4;cursor:pointer
}
.comment-reply-composer button:disabled{opacity:.4;cursor:not-allowed}
.comment-replies-list{
  display:flex;flex-direction:column;gap:12px;margin-top:12px;
  padding:10px 12px;border-right:2px solid rgba(105,224,151,.24);
  border-radius:0 10px 10px 0;background:rgba(4,19,10,.48)
}
.comment-reply-item{display:flex;align-items:flex-start;gap:9px;min-width:0}
.comment-reply-avatar{
  display:grid;place-items:center;width:29px;height:29px;flex:0 0 29px;
  overflow:hidden;padding:0;border:1px solid rgba(105,224,151,.34);
  border-radius:50%;background:#12351f;color:#b9f5cb;
  font-size:11px;font-weight:850;cursor:pointer
}
.comment-reply-avatar img{width:100%;height:100%;object-fit:cover}
.comment-reply-body{flex:1;min-width:0}
.comment-reply-meta{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
.comment-reply-meta strong{font-size:11px;color:#b7f4cb}
.comment-reply-meta small{font-size:9px;color:#789383}
.comment-reply-body>p{
  margin:4px 0 0;color:#e1eee5;font-size:12px;line-height:1.65;
  overflow-wrap:anywhere
}
.comment-reply-actions{display:flex;align-items:center;gap:12px;margin-top:5px}
.comment-reply-actions button{
  display:inline-flex;align-items:center;gap:4px;padding:2px 0;
  border:0;background:transparent;color:#8de8ad;font:inherit;
  font-size:10px;cursor:pointer
}
.comment-reply-actions .comment-reply-delete{color:#ff9aaa}
@media(max-width:700px){
  .comment-replies-list{padding:9px 9px;margin-top:10px}
  .comment-reply-composer{margin-top:8px}
}


/* Use actual profile photos in the comments post header and reply composer */
.comments-post-avatar,
.comments-current-user-avatar{
  overflow:hidden!important;padding:0!important;
  display:grid!important;place-items:center!important;flex:0 0 42px!important;
  border-radius:50%!important
}
.comments-post-avatar img,
.comments-current-user-avatar img{
  display:block;width:100%;height:100%;object-fit:cover;border-radius:inherit
}
.comments-current-user-avatar{width:42px;height:42px}


/* Precise sizing and RTL alignment for the comments post preview and composer avatar */
.comments-post-preview{
  display:flex!important;flex-direction:row!important;align-items:center!important;
  direction:rtl!important;gap:11px!important;
  padding:12px 16px!important;min-height:66px;box-sizing:border-box;
  border-bottom:1px solid rgba(255,255,255,.08)
}
.comments-post-preview>.comments-post-avatar{
  display:flex!important;align-items:center!important;justify-content:center!important;
  position:relative!important;box-sizing:border-box!important;
  width:42px!important;height:42px!important;min-width:42px!important;
  max-width:42px!important;min-height:42px!important;max-height:42px!important;
  flex:0 0 42px!important;padding:0!important;margin:0!important;
  overflow:hidden!important;border-radius:50%!important;
  border:1px solid rgba(112,231,157,.42)!important;
  background:#0c2b19!important;box-shadow:0 2px 9px rgba(0,0,0,.22)!important
}
.comments-post-preview>.comments-post-avatar img{
  position:absolute!important;inset:0!important;display:block!important;
  width:100%!important;height:100%!important;min-width:100%!important;
  max-width:100%!important;object-fit:cover!important;object-position:center!important;
  border-radius:50%!important
}
.comments-post-preview-copy{
  flex:1 1 auto!important;min-width:0!important;text-align:right!important;
  direction:rtl!important;display:flex;flex-direction:column;gap:3px
}
.comments-post-preview-copy>strong{font-size:13px!important;line-height:1.35;color:#e9f8ee}
.comments-post-preview-copy>p{
  margin:0!important;font-size:12px!important;line-height:1.55!important;
  overflow-wrap:anywhere;color:#c7d9ce
}
.comments-composer .comments-current-user-avatar{
  position:relative!important;box-sizing:border-box!important;
  width:42px!important;height:42px!important;min-width:42px!important;
  max-width:42px!important;min-height:42px!important;max-height:42px!important;
  flex:0 0 42px!important;margin:0!important;padding:0!important;
  overflow:hidden!important;border-radius:50%!important
}
.comments-composer .comments-current-user-avatar img{
  position:absolute!important;inset:0!important;display:block!important;
  width:100%!important;height:100%!important;object-fit:cover!important;
  border-radius:50%!important
}
@media(max-width:700px){
  .comments-post-preview{padding:11px 14px!important;gap:10px!important;min-height:62px}
  .comments-post-preview>.comments-post-avatar,
  .comments-composer .comments-current-user-avatar{
    width:40px!important;height:40px!important;min-width:40px!important;
    max-width:40px!important;min-height:40px!important;max-height:40px!important;
    flex-basis:40px!important
  }
}


/* Smoother one-Reel-at-a-time mobile browsing */
@media(max-width:700px){
  .reels-list{
    scroll-snap-type:y mandatory!important;
    scroll-snap-stop:always!important;
    scroll-behavior:auto!important;
    overscroll-behavior-y:contain!important;
    touch-action:pan-y!important;
    -webkit-overflow-scrolling:touch;
    scroll-padding-top:0!important
  }
  .reels-list>.reel-card{
    scroll-snap-align:start!important;
    scroll-snap-stop:always!important;
    flex:0 0 100%!important;
    min-height:100%!important;
    height:100%!important
  }
  .reel-video{
    backface-visibility:hidden;
    transform:translateZ(0);
  }
}


/* Repost counters */
.reel-repost-count,
.feed-repost-count{
  display:inline-flex;align-items:center;justify-content:center;
  min-width:14px;margin-top:1px;color:#a9b9ae;
  font-size:10px;font-weight:750;line-height:1.2;
  font-variant-numeric:tabular-nums
}
.reel-overlay-actions .reel-repost-action.reposted .reel-repost-count{
  color:#8fe6ad
}

.profile-repost-count{
  display:inline-flex;align-items:center;justify-content:center;
  min-width:14px;color:#a9b9ae;font-size:10px;font-weight:750;
  font-variant-numeric:tabular-nums
}


/* Rich playable video shares inside private messages */
.chat-bubble.chat-video-share-bubble{
  width:min(390px, min(76vw, 100%))!important;
  max-width:min(390px, 76vw)!important;
  padding:12px!important;
  overflow:hidden!important;
  background:linear-gradient(145deg,#10432b,#092719)!important;
  border:1px solid rgba(111,230,157,.24)!important;
}
.chat-shared-video{display:flex;flex-direction:column;gap:9px;min-width:0}
.chat-shared-video-heading{display:flex;align-items:center;gap:8px;color:#a9f0c1;font-size:13px}
.chat-shared-video-heading strong{font-weight:850}
.chat-shared-video-caption{margin:0!important;color:#e5f7eb;font-size:13px;line-height:1.6;overflow-wrap:anywhere}
.chat-shared-video video{
  display:block;width:100%;max-height:390px;aspect-ratio:9/16;
  object-fit:contain;background:#020604;border-radius:12px;
}
.chat-video-share-bubble>small{display:block;margin-top:9px}
@media(max-width:600px){
  .chat-bubble.chat-video-share-bubble{width:min(78vw,340px)!important;max-width:78vw!important}
  .chat-shared-video video{max-height:330px}
}


/* LIVORA premium shared-video preview */
.chat-shared-video-player{
  position:relative;isolation:isolate;overflow:hidden;width:100%;
  aspect-ratio:9/14;max-height:420px;border-radius:15px;
  background:radial-gradient(ellipse at 50% 38%,#183d2b 0%,#07120c 72%);
  border:1px solid rgba(116,239,164,.18);
  box-shadow:0 10px 28px rgba(0,0,0,.24);
}
.chat-shared-video-player video{
  display:block;width:100%;height:100%;max-height:none!important;
  object-fit:contain;background:#030805;border-radius:inherit;cursor:pointer;
}
.chat-shared-video-play{
  position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);
  width:68px;height:68px;border-radius:50%;display:grid;place-items:center;
  padding-left:5px;border:1px solid rgba(210,255,226,.72);
  color:#062516;background:linear-gradient(145deg,#a4f5c1,#43d98c);
  box-shadow:0 0 0 9px rgba(85,226,145,.14),0 12px 32px rgba(0,0,0,.4);
  cursor:pointer;transition:transform .2s,opacity .2s,background .2s;
}
.chat-shared-video-play:active{transform:translate(-50%,-50%) scale(.94)}
.chat-shared-video-hint{
  position:absolute;left:12px;right:12px;bottom:12px;text-align:center;
  padding:8px 12px;border-radius:999px;color:#eafff1;font-size:11px;font-weight:800;
  background:linear-gradient(90deg,transparent,rgba(2,16,9,.82),transparent);
  text-shadow:0 1px 4px #000;
  pointer-events:none;
}
.chat-shared-video-player.is-playing .chat-shared-video-play,
.chat-shared-video-player.is-playing .chat-shared-video-hint{display:none}
.chat-shared-video-player video[controls]{object-fit:contain}
@media(max-width:600px){
  .chat-shared-video-player{aspect-ratio:9/14;max-height:390px}
  .chat-shared-video-play{width:62px;height:62px}
}


/* Reply-to-message UI */
.chat-reply-action{
  display:inline-flex;align-items:center;gap:4px;margin-top:5px;padding:3px 7px;
  border:0;border-radius:8px;background:rgba(116,226,157,.08);
  color:#9de8b8;font:inherit;font-size:10px;font-weight:800;cursor:pointer;
}
.chat-reply-action:active{background:rgba(116,226,157,.18)}
.chat-quoted-message{
  display:flex;flex-direction:column;gap:3px;margin:0 0 9px;padding:7px 10px;
  border-inline-start:3px solid #55d98b;border-radius:8px;
  background:rgba(2,13,7,.34);min-width:0;max-width:100%;
}
.chat-quoted-message strong{font-size:10px;color:#8ce8ad}
.chat-quoted-message span{
  display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;
  overflow:hidden;overflow-wrap:anywhere;color:#c7e6d1;font-size:11px;line-height:1.5;
}
.chat-reply-preview{
  flex:1 0 100%;display:flex;align-items:center;justify-content:space-between;gap:10px;
  min-width:0;padding:8px 11px;border:1px solid rgba(106,224,151,.22);
  border-inline-start:3px solid #55d98b;border-radius:12px;
  background:rgba(20,67,39,.42);
}
.chat-reply-preview>div{display:flex;flex-direction:column;gap:3px;min-width:0}
.chat-reply-preview strong{font-size:11px;color:#91eab0}
.chat-reply-preview span{
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap;
  color:#d8eee0;font-size:11px;max-width:70vw;
}
.chat-reply-preview>button{
  flex:0 0 30px!important;width:30px;height:30px;min-height:30px!important;
  display:grid;place-items:center;padding:0!important;border-radius:9px!important;
  background:rgba(255,255,255,.07)!important;color:#d9f5e2!important;
}
.chat-page-conversation .chat-composer{flex-wrap:wrap}
.chat-page-conversation .chat-reply-preview{order:0}
.chat-page-conversation .chat-reply-preview+input{order:1}
.chat-page-conversation .chat-reply-preview+input+button{order:2}


/* Native-style swipe-left gesture for replying to chat messages */
.chat-page-conversation .chat-bubble-row{
  touch-action:pan-y;
  -webkit-user-select:none;
  user-select:none;
}
.chat-page-conversation .chat-bubble{
  transition:transform .16s ease;
}
.chat-page-conversation .chat-bubble-row:active .chat-bubble{
  transition-duration:.08s;
}


/* Keep the chat send button beside the message field; only wrap when replying */
.chat-page-conversation .chat-composer:not(:has(.chat-reply-preview)){
  flex-wrap:nowrap!important;
}
.chat-page-conversation .chat-composer:not(:has(.chat-reply-preview)) input{
  flex:1 1 0!important;
  width:0!important;
  min-width:0!important;
}
.chat-page-conversation .chat-composer:not(:has(.chat-reply-preview))>button{
  flex:0 0 48px!important;
  width:48px!important;
  min-width:48px!important;
}


/* Reply preview occupies its own line; input and send control stay together */
.chat-page-conversation .chat-composer{
  display:flex!important;
  flex-direction:row!important;
  flex-wrap:wrap!important;
  align-items:center!important;
  gap:10px!important;
}
.chat-page-conversation .chat-composer .chat-reply-preview{
  order:0!important;
  flex:0 0 100%!important;
  width:100%!important;
  min-width:100%!important;
}
.chat-page-conversation .chat-composer input{
  order:1!important;
  flex:1 1 0!important;
  width:0!important;
  min-width:0!important;
}
.chat-page-conversation .chat-composer>button{
  order:2!important;
  flex:0 0 48px!important;
  width:48px!important;
  min-width:48px!important;
  height:48px!important;
  align-self:center!important;
}


/* LIVORA privacy policy page */
.privacy-page{width:100%;max-width:900px;margin:0 auto;padding:26px 24px 48px}
.privacy-document{
  margin-top:18px;padding:clamp(18px,3vw,30px);
  border:1px solid rgba(111,220,150,.16);border-radius:20px;
  background:linear-gradient(155deg,rgba(13,43,26,.82),rgba(5,17,10,.94));
  color:#d5e8db;line-height:1.9;font-size:14px;
  box-shadow:0 16px 42px rgba(0,0,0,.16)
}
.privacy-document .privacy-lead{
  margin:0 0 22px;padding:14px 16px;border-inline-start:3px solid #55d98b;
  border-radius:10px;background:rgba(84,218,137,.07);
  color:#effff3;font-size:15px;font-weight:650
}
.privacy-document h3{
  margin:24px 0 8px;color:#9be9b5;font-size:15px;font-weight:850
}
.privacy-document h3:first-of-type{margin-top:0}
.privacy-document p{margin:0 0 13px}
.privacy-document ul{margin:0 0 14px;padding-inline-start:22px}
.privacy-document li{margin:7px 0;padding-inline-start:3px}
.privacy-document strong{color:#f0fff4}
.privacy-footer-link{
  border:0;background:transparent;color:#8fe6ad;font:inherit;
  font-size:11px;font-weight:750;cursor:pointer;padding:3px 0
}
.privacy-footer-link:hover{text-decoration:underline;color:#c4f7d3}
@media(max-width:700px){
  .privacy-page{padding:18px 12px 34px}
  .privacy-document{padding:17px 15px;border-radius:16px;font-size:13px}
  .privacy-document .privacy-lead{font-size:14px}
  .privacy-document h3{font-size:14px}
}


/* Keep the create-post action clear of the fixed mobile navigation. */
.create-post-backdrop {
  box-sizing: border-box;
  padding: 14px 12px calc(92px + env(safe-area-inset-bottom));
  overflow-y: auto;
  overscroll-behavior: contain;
}
.create-post-backdrop .create-modal {
  box-sizing: border-box;
  max-height: calc(100dvh - 112px - env(safe-area-inset-bottom));
  margin-block: auto;
  display: flex;
  flex-direction: column;
}
.create-post-backdrop .create-modal .modal-footer {
  position: sticky;
  bottom: 0;
  flex: 0 0 auto;
  padding-bottom: 3px;
  background: linear-gradient(180deg, rgba(8, 20, 12, 0.94), #08140c 32%);
}
@media (max-width: 560px) {
  .create-post-backdrop {
    align-items: flex-start;
    padding: 10px 9px calc(88px + env(safe-area-inset-bottom));
  }
  .create-post-backdrop .create-modal {
    width: 100%;
    max-height: calc(100dvh - 108px - env(safe-area-inset-bottom));
    margin-block: auto;
  }
}


/* Clear, live upload progress for story media and optional audio. */
.story-upload-progress {
  margin: 16px 0 12px;
  padding: 14px 15px;
  border: 1px solid rgba(91, 226, 151, .24);
  border-radius: 15px;
  background: linear-gradient(135deg, rgba(18, 67, 39, .72), rgba(5, 22, 13, .9));
  box-shadow: inset 0 1px 0 rgba(255,255,255,.025);
}
.story-upload-progress-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
  color: #dff9e8;
  font-size: 12px;
  font-weight: 750;
}
.story-upload-progress-heading strong {
  color: #68e6a0;
  font-size: 14px;
  font-variant-numeric: tabular-nums;
}
.story-upload-progress-track {
  width: 100%;
  height: 10px;
  overflow: hidden;
  border: 1px solid rgba(118, 222, 157, .16);
  border-radius: 999px;
  background: rgba(0, 0, 0, .42);
}
.story-upload-progress-track span {
  display: block;
  height: 100%;
  min-width: 0;
  border-radius: inherit;
  background: linear-gradient(90deg, #15945b, #45e99a, #9af4bd);
  box-shadow: 0 0 14px rgba(69, 233, 154, .35);
  transition: width .22s ease;
}
.story-upload-progress>small {
  display: block;
  margin-top: 8px;
  color: #8cae99;
  font-size: 10px;
  line-height: 1.6;
}
@media(max-width:600px) {
  .story-upload-progress { margin: 12px 0 9px; padding: 12px; }
  .story-upload-progress-heading { font-size: 11px; }
}

/* Story media loading state */
.story-viewer{position:relative}
.story-media-loading{position:absolute;z-index:3;inset:52px 0 0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;background:linear-gradient(180deg,rgba(2,7,4,.58),rgba(2,7,4,.82));color:#eaffef;pointer-events:none}
.story-media-loading small{font-size:12px;color:#b9d8c3}
.story-media-spinner{width:30px;height:30px;border:3px solid rgba(255,255,255,.22);border-top-color:#7ae6a3;border-radius:50%;animation:story-media-spin .75s linear infinite}
@keyframes story-media-spin{to{transform:rotate(360deg)}}

/* Prevent the document pull-to-refresh bounce while the full-screen Reels feed is active. */
@media(max-width:700px){
  html:has(.reels-page),
  body:has(.reels-page){
    height:100%;
    overflow:hidden!important;
    overscroll-behavior-y:none!important;
  }
  .app:has(.reels-page){
    height:100dvh;
    min-height:100dvh;
    overflow:hidden!important;
    overscroll-behavior:none!important;
  }
  .reels-page{
    overscroll-behavior:none!important;
    touch-action:pan-y!important;
  }
  .reels-list{
    overscroll-behavior-y:none!important;
    scroll-snap-type:y mandatory!important;
    scroll-snap-stop:always!important;
    scroll-behavior:auto!important;
    touch-action:pan-y!important;
  }
}


/* Stable mobile Reels viewport: one fixed-height card per snap position. */
@media (max-width:700px){
  .reels-page{
    position:fixed!important;
    top:62px!important;
    right:0!important;
    bottom:0!important;
    left:0!important;
    width:100%!important;
    height:auto!important;
    min-height:0!important;
    padding:0!important;
    margin:0!important;
    overflow:hidden!important;
    box-sizing:border-box!important;
  }
  .reels-list{
    position:relative!important;
    display:flex!important;
    flex-direction:column!important;
    align-items:stretch!important;
    justify-content:flex-start!important;
    width:100%!important;
    height:100%!important;
    min-height:0!important;
    max-height:100%!important;
    margin:0!important;
    padding:0!important;
    gap:0!important;
    overflow-x:hidden!important;
    overflow-y:scroll!important;
    overscroll-behavior-y:contain!important;
    -webkit-overflow-scrolling:touch!important;
    scroll-snap-type:y mandatory!important;
    scroll-snap-stop:always!important;
    scroll-padding:0!important;
    touch-action:pan-y!important;
    overflow-anchor:none!important;
  }
  .reels-list>.reel-card{
    position:relative!important;
    display:block!important;
    flex:0 0 100%!important;
    flex-shrink:0!important;
    width:100%!important;
    height:100%!important;
    min-height:0!important;
    max-height:100%!important;
    margin:0!important;
    padding:0!important;
    box-sizing:border-box!important;
    overflow:hidden!important;
    scroll-snap-align:start!important;
    scroll-snap-stop:always!important;
  }
  .reel-media-stage,
  .reel-video{
    position:absolute!important;
    inset:0!important;
    width:100%!important;
    height:100%!important;
    min-height:0!important;
    max-height:none!important;
  }
}

/* Keep Reel captions and hashtag links clear of the fixed bottom navigation. */
@media(max-width:700px){
  .reels-page .reel-overlay-caption{
    bottom:calc(max(48px,env(safe-area-inset-bottom)) + 65px + 54px)!important;
    max-height:90px!important;
    overflow:visible!important;
    z-index:12!important;
  }
  .reels-page .reel-overlay-caption p{
    max-height:90px!important;
    overflow:visible!important;
    display:block!important;
    -webkit-line-clamp:unset!important;
  }
  .reels-page .reel-overlay-caption .reel-hashtag{
    position:relative!important;
    z-index:13!important;
    pointer-events:auto!important;
  }
}

/* Stack each Reel's hashtags immediately below the creator avatar. */
.reel-avatar-stack{
  display:flex;
  flex:0 0 auto;
  flex-direction:column;
  align-items:center;
  gap:7px;
  min-width:0;
  max-width:min(58vw,280px);
}
.reel-avatar-stack .reel-overlay-caption{
  position:static!important;
  inset:auto!important;
  width:100%;
  max-width:100%!important;
  margin:0!important;
  text-align:center;
  overflow:visible!important;
  z-index:12!important;
}
.reel-avatar-stack .reel-overlay-caption p{
  display:block!important;
  max-height:66px!important;
  overflow:hidden!important;
  font-size:11px!important;
  line-height:1.4!important;
  text-align:center;
  overflow-wrap:anywhere;
}
.reel-author-details{min-width:0;flex:1}
.reel-author-details strong,.reel-author-details small{
  display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap
}
.reel-author-details strong{font-size:14px;font-weight:850}
.reel-author-details small{margin-top:3px;color:rgba(255,255,255,.75);font-size:11px}
@media(max-width:700px){
  .reel-overlay-author{align-items:flex-end!important;gap:9px!important}
  .reel-avatar-stack{max-width:min(54vw,240px);gap:6px}
  .reel-avatar-stack .reel-overlay-caption p{font-size:10px!important;max-height:54px!important}
  .reel-author-details{padding-bottom:3px}
}

/* Keep the hashtag stack the same width as the creator avatar, not the author row. */
.reel-overlay-author>.reel-avatar-stack{
  display:flex!important;
  flex:0 0 76px!important;
  width:76px!important;
  min-width:76px!important;
  max-width:76px!important;
  align-self:flex-end!important;
  align-items:center!important;
  justify-content:flex-start!important;
  gap:6px!important;
}
.reel-overlay-author>.reel-avatar-stack>.reel-overlay-caption{
  display:block!important;
  position:static!important;
  flex:0 0 auto!important;
  width:100%!important;
  min-width:0!important;
  max-width:100%!important;
  margin:0!important;
  text-align:center!important;
}
.reel-overlay-author>.reel-avatar-stack>.reel-overlay-caption p{
  width:100%!important;
  margin:0!important;
  text-align:center!important;
  overflow-wrap:anywhere!important;
}
.reel-overlay-author>.reel-avatar-stack .reel-avatar{
  flex:0 0 42px!important;
  width:42px!important;
  height:42px!important;
}
@media(max-width:700px){
  .reel-overlay-author>.reel-avatar-stack{
    flex:0 0 76px!important;
    width:76px!important;
    min-width:76px!important;
    max-width:76px!important;
  }
}


/* Reels mobile layout — edge-to-edge reference treatment */
@media (max-width:700px){
  .app:has(.reels-page){
    min-height:100dvh;
    padding-bottom:0;
    overflow:hidden;
  }
  .app:has(.reels-page)>.topbar{display:none!important}
  .app:has(.reels-page)>.layout{
    display:block;
    width:100%;
    max-width:none;
    margin:0;
    padding:0;
  }
  .app:has(.reels-page) .main-content{
    width:100%;
    min-width:0;
    margin:0;
    padding:0;
  }
  .app:has(.reels-page) .reels-page{
    position:fixed;
    z-index:45;
    top:0;
    right:0;
    bottom:calc(max(48px,env(safe-area-inset-bottom)) + 65px);
    left:0;
    width:100%;
    max-width:none;
    height:auto;
    margin:0;
    padding:0;
    overflow:hidden;
    background:#050709;
  }
  .app:has(.reels-page) .reels-topline{
    position:absolute;
    z-index:8;
    top:0;
    left:0;
    right:0;
    height:68px;
    min-height:68px;
    margin:0;
    padding:env(safe-area-inset-top) 18px 0;
    display:flex;
    align-items:center;
    justify-content:space-between;
    gap:14px;
    color:#fff;
    background:linear-gradient(180deg,rgba(0,0,0,.52),rgba(0,0,0,.12) 72%,transparent);
    pointer-events:none;
    border:0;
  }
  .app:has(.reels-page) .reels-topline-community{
    display:flex;
    align-items:center;
    justify-content:flex-start;
    gap:14px;
    min-width:0;
    margin-inline-start:auto;
    pointer-events:auto;
  }
  .app:has(.reels-page) .reels-topline-community>strong{
    position:static;
    inset:auto;
    font-size:23px;
    line-height:1;
    font-weight:900;
    color:#fff;
    text-shadow:0 1px 8px #000;
  }
  .app:has(.reels-page) .reels-friends-button{
    position:static;
    width:auto;
    height:42px;
    min-width:0;
    padding:0;
    display:flex;
    align-items:center;
    gap:7px;
    border:0;
    border-radius:0;
    background:transparent;
    color:#fff;
    font:inherit;
    font-size:15px;
    font-weight:800;
    pointer-events:auto;
  }
  .app:has(.reels-page) .reels-friends-avatars{
    display:flex;
    align-items:center;
    padding-inline-start:5px;
  }
  .app:has(.reels-page) .reels-friends-avatars>span{
    width:25px;
    height:25px;
    margin-inline-start:-6px;
    display:grid;
    place-items:center;
    overflow:hidden;
    border:1.5px solid #fff;
    border-radius:50%;
    background:#16764d;
    color:#fff;
    font-size:10px;
    font-weight:800;
  }
  .app:has(.reels-page) .reels-friends-avatars img{
    width:100%;
    height:100%;
    object-fit:cover;
  }
  .app:has(.reels-page) .reels-topline .reels-create-button,
  .app:has(.reels-page) .reels-topline .reels-search-button{
    position:static;
    flex:0 0 43px;
    width:43px;
    height:43px;
    display:grid;
    place-items:center;
    border:0;
    border-radius:50%;
    background:transparent;
    color:#fff;
    pointer-events:auto;
  }
  .app:has(.reels-page) .reels-topline .reels-create-button{
    border:1.5px solid rgba(255,255,255,.78);
    background:rgba(0,0,0,.12);
  }
  .app:has(.reels-page) .reels-topline .reels-search-button{
    display:none;
  }
  .app:has(.reels-page) .reels-list{
    height:100%;
    min-height:0;
  }
  .app:has(.reels-page) .reel-overlay-actions{
    left:13px;
    right:auto;
    bottom:112px;
    gap:17px;
  }
  .app:has(.reels-page) .reel-overlay-actions button{
    min-width:42px;
    padding:2px;
    color:#fff;
    text-shadow:0 1px 6px #000;
  }
  .app:has(.reels-page) .reel-overlay-actions .reel-action-icon svg{
    width:25px;
    height:25px;
    stroke-width:1.9;
  }
  .app:has(.reels-page) .reel-overlay-actions .reel-action-label,
  .app:has(.reels-page) .reel-overlay-actions .reel-repost-count{
    color:#fff;
    font-size:10px;
    font-weight:750;
  }
  .app:has(.reels-page) .reel-overlay-author{
    right:17px;
    left:17px;
    bottom:18px;
  }
  .app:has(.reels-page) .reel-overlay-caption{
    left:17px;
    right:18px;
    bottom:75px;
    max-width:calc(100% - 35px);
  }
  .app:has(.reels-page) .mobile-nav{
    z-index:110;
    bottom:max(48px,env(safe-area-inset-bottom));
    min-height:65px;
    background:rgba(5,10,12,.97);
    border-top:1px solid rgba(255,255,255,.08);
  }
}


/* FINAL MOBILE REELS OVERRIDES — win against legacy !important viewport rules */
@media(max-width:700px){
  .app:has(.reels-page) .reels-page{
    position:fixed!important;
    top:0!important;
    right:0!important;
    bottom:calc(max(48px,env(safe-area-inset-bottom)) + 65px)!important;
    left:0!important;
    width:100%!important;
    height:auto!important;
    min-height:0!important;
    margin:0!important;
    padding:0!important;
    overflow:hidden!important;
    box-sizing:border-box!important;
  }
  .app:has(.reels-page) .reels-list{
    position:relative!important;
    width:100%!important;
    height:100%!important;
    min-height:0!important;
    max-height:100%!important;
    margin:0!important;
    padding:0!important;
    gap:0!important;
    overflow-x:hidden!important;
    overflow-y:auto!important;
  }
  .app:has(.reels-page) .reels-list>.reel-card{
    flex:0 0 100%!important;
    width:100%!important;
    height:100%!important;
    min-height:100%!important;
    max-height:100%!important;
  }
  .app:has(.reels-page) .reel-overlay-author{
    position:absolute!important;
    right:16px!important;
    left:16px!important;
    bottom:18px!important;
    z-index:14!important;
  }
  .app:has(.reels-page) .reel-overlay-caption{
    bottom:calc(max(48px,env(safe-area-inset-bottom)) + 65px + 54px)!important;
  }
  .app:has(.reels-page) .reel-overlay-actions{
    position:absolute!important;
    left:12px!important;
    right:auto!important;
    bottom:112px!important;
    gap:13px!important;
    z-index:15!important;
  }
  /* Reference-style white line icons: remove the oversized green discs and pills. */
  .app:has(.reels-page) .reel-overlay-actions .reel-action-button{
    width:46px!important;
    min-width:46px!important;
    min-height:42px!important;
    padding:0!important;
    gap:3px!important;
    color:#fff!important;
    background:transparent!important;
    border:0!important;
    text-shadow:0 1px 5px #000!important;
    filter:drop-shadow(0 1px 3px rgba(0,0,0,.65))!important;
  }
  .app:has(.reels-page) .reel-overlay-actions .reel-action-icon{
    width:32px!important;
    height:32px!important;
    min-width:32px!important;
    flex:0 0 32px!important;
    border:0!important;
    border-radius:0!important;
    color:#fff!important;
    background:transparent!important;
    box-shadow:none!important;
    backdrop-filter:none!important;
    -webkit-backdrop-filter:none!important;
  }
  .app:has(.reels-page) .reel-overlay-actions .reel-action-icon svg{
    width:26px!important;
    height:26px!important;
    stroke-width:1.9!important;
  }
  .app:has(.reels-page) .reel-overlay-actions .reel-action-label,
  .app:has(.reels-page) .reel-overlay-actions .reel-repost-count{
    min-width:0!important;
    max-width:60px!important;
    padding:0!important;
    border:0!important;
    border-radius:0!important;
    color:#fff!important;
    background:transparent!important;
    box-shadow:none!important;
    font-size:10px!important;
    font-weight:750!important;
    line-height:1.15!important;
    text-shadow:0 1px 5px #000!important;
    backdrop-filter:none!important;
  }
  .app:has(.reels-page) .reel-overlay-actions .reel-like-action.liked .reel-action-icon{
    color:#ff6685!important;
  }
  .app:has(.reels-page) .reel-overlay-actions .reel-repost-action.reposted .reel-action-icon{
    color:#8df0b6!important;
  }
  .app:has(.reels-page) .reel-overlay-actions .reel-share-friends-action .reel-share-icon{
    color:#fff!important;
    background:transparent!important;
    border:0!important;
  }
  .app:has(.reels-page) .mobile-nav{
    z-index:110!important;
    bottom:max(48px,env(safe-area-inset-bottom))!important;
  }
}


/* Creator information footer — clean, aligned and safely above mobile navigation */
@media(max-width:700px){
  .app:has(.reels-page) .reels-list>.reel-card .reel-media-stage{
    --reel-footer-clearance:12px;
  }
  .app:has(.reels-page) .reel-overlay-author{
    position:absolute!important;
    right:12px!important;
    left:12px!important;
    bottom:12px!important;
    z-index:18!important;
    display:flex!important;
    flex-direction:row!important;
    align-items:center!important;
    justify-content:space-between!important;
    gap:10px!important;
    min-height:76px!important;
    padding:12px 10px 9px!important;
    box-sizing:border-box!important;
    border:1px solid rgba(255,255,255,.09)!important;
    border-radius:18px!important;
    background:linear-gradient(180deg,rgba(0,0,0,.06),rgba(0,0,0,.42))!important;
    -webkit-backdrop-filter:blur(2px);
    backdrop-filter:blur(2px);
  }
  .app:has(.reels-page) .reel-overlay-author>.reel-avatar-stack{
    order:3!important;
    flex:0 0 76px!important;
    width:76px!important;
    min-width:76px!important;
    max-width:76px!important;
    align-items:center!important;
    align-self:center!important;
    gap:5px!important;
  }
  .app:has(.reels-page) .reel-overlay-author>.reel-avatar-stack>.reel-avatar{
    width:42px!important;
    height:42px!important;
    flex:0 0 42px!important;
  }
  .app:has(.reels-page) .reel-overlay-author>.reel-avatar-stack>.reel-overlay-caption{
    position:static!important;
    width:100%!important;
    max-width:100%!important;
    margin:0!important;
    text-align:center!important;
  }
  .app:has(.reels-page) .reel-overlay-author>.reel-avatar-stack>.reel-overlay-caption p{
    display:block!important;
    max-height:38px!important;
    margin:0!important;
    overflow:hidden!important;
    font-size:10px!important;
    line-height:1.35!important;
    text-align:center!important;
    overflow-wrap:anywhere!important;
  }
  .app:has(.reels-page) .reel-overlay-author>.reel-author-details{
    order:2!important;
    flex:1 1 auto!important;
    min-width:0!important;
    padding:0!important;
    text-align:right!important;
  }
  .app:has(.reels-page) .reel-overlay-author>.reel-author-details strong{
    font-size:14px!important;
    line-height:1.35!important;
  }
  .app:has(.reels-page) .reel-overlay-author>.reel-author-details small{
    margin-top:4px!important;
    font-size:10px!important;
    line-height:1.35!important;
    white-space:normal!important;
    overflow-wrap:anywhere!important;
  }
  .app:has(.reels-page) .reel-overlay-author>.reel-follow{
    order:1!important;
    flex:0 0 auto!important;
    min-height:38px!important;
    padding:0 13px!important;
    border:1px solid rgba(255,255,255,.72)!important;
    border-radius:999px!important;
    background:rgba(0,0,0,.28)!important;
    color:#fff!important;
    font-size:11px!important;
    white-space:nowrap!important;
  }
}


/* RTL creator footer: avatar and hashtags on the right, follow action on the left */
@media(max-width:700px){
  .app:has(.reels-page) .reel-overlay-author{
    direction:rtl!important;
  }
  .app:has(.reels-page) .reel-overlay-author>.reel-avatar-stack{
    order:1!important;
  }
  .app:has(.reels-page) .reel-overlay-author>.reel-author-details{
    order:2!important;
    text-align:right!important;
  }
  .app:has(.reels-page) .reel-overlay-author>.reel-follow{
    order:3!important;
    margin-inline-start:auto!important;
  }
}


/* Reel caption hashtags: single horizontal line with an explicit expand control */
@media(max-width:700px){
  .app:has(.reels-page) .reel-overlay-author>.reel-avatar-stack{
    flex:0 0 150px!important;
    width:150px!important;
    min-width:150px!important;
    max-width:150px!important;
    gap:5px!important;
  }
  .app:has(.reels-page) .reel-overlay-author>.reel-avatar-stack>.reel-overlay-caption{
    width:100%!important;
    max-width:100%!important;
    text-align:center!important;
    overflow:hidden!important;
  }
  .app:has(.reels-page) .reel-overlay-author>.reel-avatar-stack>.reel-overlay-caption p{
    display:block!important;
    width:100%!important;
    max-height:1.5em!important;
    margin:0!important;
    overflow:hidden!important;
    white-space:nowrap!important;
    text-overflow:ellipsis!important;
    overflow-wrap:normal!important;
    font-size:10px!important;
    line-height:1.5!important;
    text-align:center!important;
  }
  .app:has(.reels-page) .reel-overlay-author .reel-overlay-caption .reel-hashtag{
    display:inline!important;
    white-space:nowrap!important;
    font-size:10px!important;
  }
  .app:has(.reels-page) .reel-overlay-author .reel-caption-more{
    display:inline-block!important;
    max-width:100%!important;
    margin-top:2px!important;
    padding:0 3px!important;
    border:0!important;
    background:transparent!important;
    color:#fff!important;
    font-size:9px!important;
    line-height:1.3!important;
    font-weight:800!important;
    text-decoration:underline!important;
    text-underline-offset:2px!important;
    cursor:pointer!important;
  }
  .app:has(.reels-page) .reel-overlay-author .reel-overlay-caption.is-expanded p{
    max-height:4.5em!important;
    white-space:normal!important;
    text-overflow:clip!important;
    overflow-wrap:anywhere!important;
  }
  .app:has(.reels-page) .reel-overlay-author .reel-overlay-caption.is-expanded{
    overflow:visible!important;
  }
  .app:has(.reels-page) .reel-overlay-author>.reel-avatar-stack{
    align-self:center!important;
  }
}


/* Keep the creator name directly beside the avatar at the far-right edge */
@media(max-width:700px){
  .app:has(.reels-page) .reel-overlay-author{
    direction:rtl!important;
    justify-content:flex-start!important;
    gap:10px!important;
  }
  .app:has(.reels-page) .reel-overlay-author>.reel-avatar-stack{
    order:1!important;
    margin:0!important;
    flex:0 0 112px!important;
    width:112px!important;
    min-width:112px!important;
    max-width:112px!important;
  }
  .app:has(.reels-page) .reel-overlay-author>.reel-author-details{
    order:2!important;
    flex:0 1 auto!important;
    width:max-content!important;
    max-width:38vw!important;
    min-width:0!important;
    margin:0!important;
    text-align:right!important;
  }
  .app:has(.reels-page) .reel-overlay-author>.reel-follow{
    order:3!important;
    margin-inline-start:auto!important;
  }
}


/* Reels list scrolling fix: use a normal block flow so every full-screen reel remains reachable. */
@media (max-width:700px){
  .app:has(.reels-page) .reels-list{
    display:block!important;
    position:relative!important;
    width:100%!important;
    height:100%!important;
    min-height:0!important;
    max-height:100%!important;
    margin:0!important;
    padding:0!important;
    overflow-x:hidden!important;
    overflow-y:auto!important;
    overscroll-behavior-y:contain!important;
    -webkit-overflow-scrolling:touch!important;
    scroll-snap-type:y mandatory!important;
    scroll-snap-stop:normal!important;
    scroll-padding:0!important;
    touch-action:pan-y!important;
    overflow-anchor:none!important;
  }
  .app:has(.reels-page) .reels-list>.reel-card{
    display:block!important;
    position:relative!important;
    width:100%!important;
    height:100%!important;
    min-height:100%!important;
    max-height:none!important;
    margin:0!important;
    padding:0!important;
    box-sizing:border-box!important;
    overflow:hidden!important;
    scroll-snap-align:start!important;
    scroll-snap-stop:normal!important;
  }
}


/* Align the creator's profile photo to the absolute right edge of the Reels footer. */
@media(max-width:700px){
  .app:has(.reels-page) .reel-overlay-author>.reel-avatar-stack{
    align-items:flex-start!important;
    justify-content:flex-start!important;
    margin-right:0!important;
    margin-left:0!important;
  }
  .app:has(.reels-page) .reel-overlay-author>.reel-avatar-stack>.reel-overlay-caption,
  .app:has(.reels-page) .reel-overlay-author>.reel-avatar-stack>.reel-overlay-caption p{
    text-align:right!important;
  }
}


/* Keep the Reel caption and hashtags on one horizontal line under the avatar. */
@media(max-width:700px){
  .app:has(.reels-page) .reel-overlay-author>.reel-avatar-stack{
    flex:0 0 230px!important;
    width:230px!important;
    min-width:230px!important;
    max-width:min(62vw,230px)!important;
    align-items:flex-start!important;
    justify-content:flex-start!important;
  }
  .app:has(.reels-page) .reel-overlay-author>.reel-avatar-stack>.reel-overlay-caption{
    width:100%!important;
    max-width:100%!important;
    overflow:visible!important;
    text-align:right!important;
  }
  .app:has(.reels-page) .reel-overlay-author>.reel-avatar-stack>.reel-overlay-caption p{
    display:block!important;
    width:100%!important;
    max-width:100%!important;
    white-space:nowrap!important;
    overflow:hidden!important;
    text-overflow:ellipsis!important;
    overflow-wrap:normal!important;
    text-align:right!important;
  }
}


/* Reels: keep avatar at the far right, with hashtags in a separate one-line strip below it.
   The caption is absolutely positioned so it does not push the creator name or timestamp. */
@media(max-width:700px){
  .app:has(.reels-page) .reel-overlay-author>.reel-avatar-stack{
    position:relative!important;
    flex:0 0 42px!important;
    width:42px!important;
    min-width:42px!important;
    max-width:42px!important;
    align-items:center!important;
    overflow:visible!important;
  }
  .app:has(.reels-page) .reel-overlay-author>.reel-avatar-stack>.reel-avatar{
    width:42px!important;
    height:42px!important;
    flex:0 0 42px!important;
  }
  .app:has(.reels-page) .reel-overlay-author>.reel-avatar-stack>.reel-overlay-caption{
    position:absolute!important;
    top:calc(100% + 5px)!important;
    right:0!important;
    left:auto!important;
    bottom:auto!important;
    width:min(220px,62vw)!important;
    min-width:0!important;
    max-width:min(220px,62vw)!important;
    margin:0!important;
    overflow:visible!important;
    text-align:right!important;
    z-index:20!important;
  }
  .app:has(.reels-page) .reel-overlay-author>.reel-avatar-stack>.reel-overlay-caption p{
    display:block!important;
    width:100%!important;
    max-width:100%!important;
    max-height:1.5em!important;
    margin:0!important;
    overflow:hidden!important;
    white-space:nowrap!important;
    text-overflow:ellipsis!important;
    overflow-wrap:normal!important;
    text-align:right!important;
    font-size:10px!important;
    line-height:1.5!important;
  }
  .app:has(.reels-page) .reel-overlay-author>.reel-avatar-stack>.reel-overlay-caption .reel-caption-more{
    display:inline-block!important;
    margin-top:3px!important;
  }
}


/* Final Reels caption layout: six hashtags per row, with the full caption and More control inside the footer. */
@media(max-width:700px){
  .app:has(.reels-page) .reel-overlay-author{
    min-height:116px!important;
    align-items:flex-start!important;
    padding:10px 10px 12px!important;
    overflow:visible!important;
  }
  .app:has(.reels-page) .reel-overlay-author>.reel-avatar-stack{
    position:relative!important;
    flex:0 0 min(220px,62vw)!important;
    width:min(220px,62vw)!important;
    min-width:0!important;
    max-width:min(220px,62vw)!important;
    height:auto!important;
    align-items:flex-end!important;
    align-self:flex-start!important;
    overflow:visible!important;
    gap:5px!important;
  }
  .app:has(.reels-page) .reel-overlay-author>.reel-avatar-stack>.reel-avatar{
    width:42px!important;
    height:42px!important;
    flex:0 0 42px!important;
  }
  .app:has(.reels-page) .reel-overlay-author>.reel-avatar-stack>.reel-overlay-caption{
    position:static!important;
    inset:auto!important;
    display:block!important;
    width:100%!important;
    min-width:0!important;
    max-width:100%!important;
    margin:0!important;
    overflow:visible!important;
    text-align:right!important;
  }
  .app:has(.reels-page) .reel-overlay-author>.reel-avatar-stack>.reel-overlay-caption p{
    display:flex!important;
    flex-wrap:wrap!important;
    align-items:center!important;
    justify-content:flex-start!important;
    column-gap:5px!important;
    row-gap:2px!important;
    width:100%!important;
    max-height:none!important;
    margin:0!important;
    overflow:visible!important;
    white-space:normal!important;
    text-overflow:clip!important;
    text-align:right!important;
    line-height:1.6!important;
    overflow-wrap:normal!important;
  }
  .app:has(.reels-page) .reel-overlay-author .reel-hashtag-break{
    display:block!important;
    flex:0 0 100%!important;
    width:100%!important;
    height:0!important;
    min-height:0!important;
  }
  .app:has(.reels-page) .reel-overlay-author .reel-caption-more{
    display:inline-block!important;
    position:static!important;
    margin:4px 0 0!important;
    padding:2px 0!important;
    color:#fff!important;
    font-size:11px!important;
    line-height:1.5!important;
    text-decoration:underline!important;
    z-index:25!important;
  }
}

@media(max-width:700px){
  .app:has(.reels-page) .reel-overlay-author .reel-hashtag-group{display:contents!important}
}


@media(max-width:700px){
  .app:has(.reels-page) .reel-overlay-author .reel-caption-more-inline{
    display:inline-flex!important;
    flex:0 0 auto!important;
    align-items:center!important;
    align-self:center!important;
    width:auto!important;
    min-width:max-content!important;
    margin:0 4px!important;
    padding:1px 0!important;
    border:0!important;
    background:transparent!important;
    color:#fff!important;
    font-size:11px!important;
    font-weight:800!important;
    line-height:1.5!important;
    text-decoration:underline!important;
    white-space:nowrap!important;
    cursor:pointer!important;
    z-index:30!important;
  }
}


/* Restore the intended Reels footer: avatar pinned to the far right, hashtags below it. */
@media(max-width:700px){
  .app:has(.reels-page) .reel-overlay-author{
    position:absolute!important;
    direction:rtl!important;
    display:flex!important;
    align-items:flex-start!important;
    justify-content:flex-start!important;
    min-height:112px!important;
    padding:10px 10px 12px!important;
    overflow:visible!important;
  }
  .app:has(.reels-page) .reel-overlay-author>.reel-avatar-stack{
    position:absolute!important;
    top:10px!important;
    right:10px!important;
    left:auto!important;
    bottom:auto!important;
    display:flex!important;
    flex-direction:column!important;
    align-items:flex-end!important;
    justify-content:flex-start!important;
    flex:0 0 auto!important;
    width:min(250px,68vw)!important;
    min-width:0!important;
    max-width:min(250px,68vw)!important;
    height:auto!important;
    margin:0!important;
    gap:5px!important;
    overflow:visible!important;
  }
  .app:has(.reels-page) .reel-overlay-author>.reel-avatar-stack>.reel-avatar{
    display:inline-flex!important;
    width:46px!important;
    height:46px!important;
    min-width:46px!important;
    flex:0 0 46px!important;
    border:2px solid #45d99a!important;
    border-radius:50%!important;
    overflow:hidden!important;
  }
  .app:has(.reels-page) .reel-overlay-author>.reel-avatar-stack>.reel-avatar img{
    display:block!important;
    width:100%!important;
    height:100%!important;
    object-fit:cover!important;
    border-radius:50%!important;
  }
  .app:has(.reels-page) .reel-overlay-author>.reel-avatar-stack>.reel-overlay-caption{
    position:static!important;
    inset:auto!important;
    display:block!important;
    width:100%!important;
    min-width:0!important;
    max-width:100%!important;
    margin:0!important;
    padding:0!important;
    overflow:visible!important;
    direction:rtl!important;
    text-align:right!important;
    z-index:30!important;
  }
  .app:has(.reels-page) .reel-overlay-author>.reel-avatar-stack>.reel-overlay-caption p{
    display:flex!important;
    flex-direction:row!important;
    flex-wrap:wrap!important;
    align-items:center!important;
    justify-content:flex-start!important;
    column-gap:5px!important;
    row-gap:3px!important;
    width:100%!important;
    max-height:none!important;
    margin:0!important;
    padding:0!important;
    overflow:visible!important;
    white-space:normal!important;
    direction:rtl!important;
    text-align:right!important;
    line-height:1.65!important;
  }
  .app:has(.reels-page) .reel-overlay-author .reel-hashtag-group{
    display:contents!important;
  }
  .app:has(.reels-page) .reel-overlay-author button.reel-hashtag{
    display:inline!important;
    flex:0 0 auto!important;
    color:#79e6ad!important;
    background:transparent!important;
    border:0!important;
    padding:0!important;
    margin:0!important;
    font:inherit!important;
    font-size:11px!important;
    font-weight:900!important;
    text-decoration:underline!important;
    text-decoration-color:#79e6ad!important;
    text-underline-offset:3px!important;
    white-space:nowrap!important;
    text-shadow:0 1px 6px #000!important;
  }
  .app:has(.reels-page) .reel-overlay-author .reel-hashtag-break{
    display:block!important;
    flex:0 0 100%!important;
    width:100%!important;
    height:0!important;
    min-height:0!important;
  }
  .app:has(.reels-page) .reel-overlay-author .reel-caption-more-inline{
    display:inline-flex!important;
    flex:0 0 auto!important;
    color:#fff!important;
    background:transparent!important;
    border:0!important;
    padding:0!important;
    margin:0 3px!important;
    font-size:11px!important;
    font-weight:900!important;
    text-decoration:underline!important;
    white-space:nowrap!important;
  }
  .app:has(.reels-page) .reel-overlay-author>.reel-author-details{
    flex:1 1 auto!important;
    width:auto!important;
    max-width:calc(100% - 58px)!important;
    min-width:0!important;
    margin:0 58px 0 0!important;
    padding:0!important;
    text-align:right!important;
    align-self:flex-start!important;
  }
}


/* Stable mobile Reels footer layout: avatar fixed at right; caption spans below it. */
@media(max-width:700px){
  .app:has(.reels-page) .reel-overlay-author{
    position:absolute!important;
    right:12px!important;
    left:12px!important;
    bottom:12px!important;
    top:auto!important;
    display:block!important;
    min-height:142px!important;
    height:auto!important;
    padding:10px!important;
    direction:rtl!important;
    overflow:visible!important;
    box-sizing:border-box!important;
  }
  .app:has(.reels-page) .reel-overlay-author>.reel-avatar-stack{
    position:absolute!important;
    top:10px!important;
    right:10px!important;
    left:auto!important;
    bottom:auto!important;
    display:flex!important;
    flex-direction:column!important;
    align-items:flex-end!important;
    justify-content:flex-start!important;
    width:46px!important;
    min-width:46px!important;
    max-width:46px!important;
    height:auto!important;
    margin:0!important;
    padding:0!important;
    gap:0!important;
    overflow:visible!important;
  }
  .app:has(.reels-page) .reel-overlay-author>.reel-avatar-stack>.reel-avatar{
    display:flex!important;
    flex:0 0 46px!important;
    width:46px!important;
    min-width:46px!important;
    height:46px!important;
    border:2px solid #39d995!important;
    border-radius:50%!important;
    overflow:hidden!important;
  }
  .app:has(.reels-page) .reel-overlay-author>.reel-avatar-stack>.reel-avatar img{
    display:block!important;
    width:100%!important;
    height:100%!important;
    object-fit:cover!important;
    border-radius:50%!important;
  }
  .app:has(.reels-page) .reel-overlay-author>.reel-avatar-stack>.reel-overlay-caption{
    position:absolute!important;
    top:54px!important;
    right:0!important;
    left:auto!important;
    bottom:auto!important;
    display:block!important;
    width:calc(100vw - 88px)!important;
    min-width:0!important;
    max-width:calc(100vw - 88px)!important;
    margin:0!important;
    padding:0!important;
    overflow:visible!important;
    direction:rtl!important;
    text-align:right!important;
    z-index:25!important;
  }
  .app:has(.reels-page) .reel-overlay-author>.reel-avatar-stack>.reel-overlay-caption p{
    display:flex!important;
    flex-direction:row!important;
    flex-wrap:wrap!important;
    align-items:center!important;
    justify-content:flex-start!important;
    column-gap:6px!important;
    row-gap:4px!important;
    width:100%!important;
    max-height:none!important;
    margin:0!important;
    padding:0!important;
    overflow:visible!important;
    white-space:normal!important;
    direction:rtl!important;
    text-align:right!important;
    line-height:1.7!important;
    overflow-wrap:normal!important;
    font-size:11px!important;
  }
  .app:has(.reels-page) .reel-overlay-author .reel-hashtag-group{
    display:contents!important;
  }
  .app:has(.reels-page) .reel-overlay-author .reel-hashtag{
    display:inline!important;
    flex:0 0 auto!important;
    width:auto!important;
    margin:0!important;
    padding:0!important;
    border:0!important;
    background:transparent!important;
    color:#79e6ad!important;
    font-size:11px!important;
    font-weight:900!important;
    line-height:1.7!important;
    text-decoration:underline!important;
    text-decoration-color:#79e6ad!important;
    text-underline-offset:3px!important;
    white-space:nowrap!important;
    text-shadow:0 1px 6px #000!important;
  }
  .app:has(.reels-page) .reel-overlay-author .reel-caption-more-inline{
    display:inline-flex!important;
    flex:0 0 auto!important;
    width:auto!important;
    margin:0 3px!important;
    padding:0!important;
    border:0!important;
    background:transparent!important;
    color:#fff!important;
    font-size:11px!important;
    font-weight:900!important;
    text-decoration:underline!important;
    white-space:nowrap!important;
  }
  .app:has(.reels-page) .reel-overlay-author .reel-hashtag-break{
    display:block!important;
    flex:0 0 100%!important;
    width:100%!important;
    height:0!important;
    min-height:0!important;
  }
  .app:has(.reels-page) .reel-overlay-author>.reel-author-details{
    position:absolute!important;
    top:12px!important;
    left:10px!important;
    right:68px!important;
    bottom:auto!important;
    display:block!important;
    width:auto!important;
    max-width:none!important;
    min-width:0!important;
    margin:0!important;
    padding:0!important;
    text-align:right!important;
  }
  .app:has(.reels-page) .reel-overlay-author>.reel-author-details strong,
  .app:has(.reels-page) .reel-overlay-author>.reel-author-details small{
    text-align:right!important;
  }
}


/* Reels footer finishing touches: show Less after expansion and remove the blurred follow control. */
@media(max-width:700px){
  .app:has(.reels-page) .reel-overlay-author>.reel-follow{
    display:none!important;
  }
  .app:has(.reels-page) .reel-overlay-author .reel-caption-less-inline{
    display:inline-flex!important;
    align-items:center!important;
    flex:0 0 auto!important;
    width:auto!important;
    margin:0 4px!important;
    padding:0!important;
    border:0!important;
    background:transparent!important;
    color:#fff!important;
    font-size:11px!important;
    font-weight:900!important;
    line-height:1.7!important;
    text-decoration:underline!important;
    white-space:nowrap!important;
    cursor:pointer!important;
  }
}


/* Remove only the rounded translucent box behind the Reels creator footer. */
@media(max-width:700px){
  .app:has(.reels-page) .reel-overlay-author{
    border:0!important;
    border-radius:0!important;
    background:transparent!important;
    box-shadow:none!important;
    -webkit-backdrop-filter:none!important;
    backdrop-filter:none!important;
  }
}


/* Expanded plain Reel descriptions: give the full text its own scrollable area above the bottom nav. */
@media(max-width:700px){
  .app:has(.reels-page) .reel-overlay-caption.is-expanded{
    position:fixed!important;
    top:auto!important;
    right:16px!important;
    left:78px!important;
    bottom:calc(max(48px,env(safe-area-inset-bottom)) + 65px + 12px)!important;
    width:auto!important;
    min-width:0!important;
    max-width:none!important;
    max-height:44dvh!important;
    margin:0!important;
    padding:0!important;
    overflow-x:hidden!important;
    overflow-y:auto!important;
    overscroll-behavior:contain!important;
    -webkit-overflow-scrolling:touch!important;
    z-index:80!important;
    direction:rtl!important;
    text-align:right!important;
    background:transparent!important;
    border:0!important;
    border-radius:0!important;
    box-shadow:none!important;
    -webkit-backdrop-filter:none!important;
    backdrop-filter:none!important;
  }
  .app:has(.reels-page) .reel-overlay-caption.is-expanded p{
    display:block!important;
    width:100%!important;
    max-height:none!important;
    height:auto!important;
    margin:0!important;
    padding:0!important;
    overflow:visible!important;
    white-space:normal!important;
    -webkit-line-clamp:unset!important;
    line-clamp:unset!important;
    overflow-wrap:anywhere!important;
    word-break:normal!important;
    direction:rtl!important;
    text-align:right!important;
    line-height:1.7!important;
    font-size:13px!important;
  }
  .app:has(.reels-page) .reel-overlay-caption.is-expanded p>span:first-child{
    display:block!important;
    width:100%!important;
    max-width:100%!important;
    white-space:normal!important;
    overflow:visible!important;
  }
  .app:has(.reels-page) .reel-overlay-caption.is-expanded .reel-caption-less-inline{
    display:inline-flex!important;
    position:static!important;
    margin:8px 0 2px!important;
    padding:2px 0!important;
    color:#fff!important;
    font-size:12px!important;
    font-weight:900!important;
    line-height:1.8!important;
    text-decoration:underline!important;
    white-space:nowrap!important;
    z-index:90!important;
  }
}


/* Full Reel caption inside comments: highlight hashtags in LIVORA green. */
.comments-post-preview .comments-post-preview-copy p .comments-post-hashtag{
  color:#79e6ad!important;
  font-weight:800!important;
  text-decoration:underline!important;
  text-decoration-color:rgba(121,230,173,.75)!important;
  text-underline-offset:3px!important;
  overflow-wrap:anywhere!important;
}
.comments-post-preview .comments-post-preview-copy p{
  white-space:pre-wrap!important;
  overflow-wrap:anywhere!important;
}


/* LIVORA Reels top navigation: transparent over the video, no header frame */
.reels-topline-tabs{direction:inherit;display:flex;align-items:center;justify-content:space-between;gap:8px}
.reels-topline-tabs .reels-top-tab{position:relative;inset:auto;width:auto;min-width:0;height:48px;flex:1 1 0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:0 4px;border:0!important;border-radius:0!important;background:transparent!important;color:#fff!important;font:inherit;box-shadow:none}
.reels-topline-tabs .reels-top-tab svg{width:22px;height:22px;stroke-width:2.2}
.reels-topline-tabs .reels-top-tab span{font-size:13px;font-weight:850;line-height:1.2;text-shadow:0 1px 8px #000}
.reels-topline-tabs .reels-current-tab{color:#63e6a0!important}
.reels-topline-tabs .reels-current-tab:after{content:"";position:absolute;bottom:0;left:18%;right:18%;height:3px;border-radius:4px;background:#4ce39a;box-shadow:0 0 10px #42df94}
.reels-topline-tabs .reels-create-button{position:relative;inset:auto;flex:0 0 40px;width:40px;min-width:40px;height:40px;margin:0;border:1px solid rgba(255,255,255,.7)!important;border-radius:50%!important;background:transparent!important;color:#fff!important;box-shadow:none}
.reels-topline-tabs .reels-create-button svg{width:24px;height:24px}
.reels-topline-tabs .reels-top-tab:active,.reels-topline-tabs .reels-create-button:active{transform:scale(.94)}
@media(max-width:700px){
  .reels-topline-tabs{height:58px;min-height:58px;padding:0 13px;display:flex!important;align-items:center;justify-content:space-between;gap:7px;background:transparent!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;pointer-events:none}
  .reels-topline-tabs .reels-top-tab{height:54px;pointer-events:auto}
  .reels-topline-tabs .reels-create-button{pointer-events:auto}
  .reels-topline-tabs .reels-top-tab span{font-size:12px}
}
@media(min-width:701px){
  .reels-topline-tabs{display:none!important}
}


/* Native browser disclosure for Reels More: no React click-state dependency */
/* Reels More: a real button owns the entire touch target. */
.reel-overlay-actions .reel-more-native{
  position:relative!important;z-index:100!important;display:flex!important;flex:0 0 76px!important;
  align-items:center;justify-content:center;width:76px!important;min-width:76px!important;
  height:82px!important;margin:-7px -9px -9px!important;padding:0!important;
  overflow:visible!important;pointer-events:auto!important;touch-action:manipulation;
}
.reel-overlay-actions .reel-more-native>.reel-more-trigger{
  position:absolute!important;inset:0!important;box-sizing:border-box!important;
  display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;
  gap:5px!important;width:100%!important;height:100%!important;min-width:0!important;min-height:0!important;
  margin:0!important;padding:8px 4px!important;border:0!important;border-radius:14px!important;
  background:transparent!important;color:#a4efbd!important;cursor:pointer!important;
  font:inherit!important;list-style:none!important;pointer-events:auto!important;touch-action:manipulation!important;
  user-select:none;-webkit-tap-highlight-color:transparent;
}
.reel-overlay-actions .reel-more-native>.reel-more-trigger>*{pointer-events:none!important}
.reel-overlay-actions .reel-more-native>.reel-more-trigger:active{background:rgba(105,224,151,.13)!important}
.reel-overlay-actions .reel-more-native.is-open>.reel-more-trigger{color:#8ff0b4!important}
.reel-overlay-actions .reel-more-native>.reel-more-menu{display:flex!important;}
/* Make the Reels More menu appear immediately on mobile */
.reel-overlay-actions .reel-more-native>.reel-more-menu{
  backdrop-filter:none!important;
  -webkit-backdrop-filter:none!important;
  animation:none!important;
  transition:none!important;
  contain:layout paint;
  background:#09120d!important;
  box-shadow:0 8px 20px rgba(0,0,0,.45)!important;
}


/* LIVORA Reels menu: instant DOM toggle, polished compact surface */
.reel-overlay-actions .reel-more-native>.reel-more-menu{
  display:none!important;
  position:absolute!important;
  left:calc(100% + 12px)!important;
  right:auto!important;
  bottom:0!important;
  z-index:10000!important;
  width:max-content!important;
  min-width:184px!important;
  max-width:calc(100vw - 92px)!important;
  max-height:52vh!important;
  overflow-y:auto!important;
  padding:8px!important;
  gap:4px!important;
  border:1px solid rgba(129,238,174,.22)!important;
  border-radius:19px!important;
  background:linear-gradient(155deg,rgba(9,25,17,.99),rgba(4,12,9,.99))!important;
  box-shadow:0 16px 42px rgba(0,0,0,.58),0 0 0 1px rgba(255,255,255,.025) inset!important;
  backdrop-filter:none!important;
  -webkit-backdrop-filter:none!important;
  animation:none!important;
  transition:none!important;
  contain:layout paint;
}
.reel-overlay-actions .reel-more-native.is-open>.reel-more-menu{display:flex!important}
.reel-overlay-actions .reel-more-native>.reel-more-menu button{
  min-height:48px!important;
  padding:10px 12px!important;
  gap:12px!important;
  border:1px solid transparent!important;
  border-radius:12px!important;
  color:#f2fff6!important;
  font-size:13px!important;
  font-weight:700!important;
  text-align:right!important;
  background:transparent!important;
}
.reel-overlay-actions .reel-more-native>.reel-more-menu button:active{
  background:rgba(94,220,145,.14)!important;
  border-color:rgba(129,238,174,.2)!important;
}
.reel-overlay-actions .reel-more-native>.reel-more-menu button svg{
  flex:0 0 19px!important;
  color:#8ee8b0!important;
}
.reel-overlay-actions .reel-more-native>.reel-more-menu .reel-delete-menu-item,
.reel-overlay-actions .reel-more-native>.reel-more-menu .reel-delete-menu-item svg{color:#ff8585!important}


/* Compact Reels top navigation + dedicated search shortcut */
@media(max-width:700px){
  .reels-topline-tabs{
    height:54px!important;
    min-height:54px!important;
    padding:0 10px!important;
    gap:4px!important;
  }
  .reels-topline-tabs .reels-top-tab{
    height:48px!important;
    gap:1px!important;
    padding:0 2px!important;
  }
  .reels-topline-tabs .reels-top-tab svg{
    width:18px!important;
    height:18px!important;
    stroke-width:2!important;
  }
  .reels-topline-tabs .reels-top-tab span{
    font-size:10px!important;
    line-height:1.1!important;
    font-weight:750!important;
  }
  .reels-topline-tabs .reels-create-button,
  .reels-topline-tabs .reels-search-button{
    position:relative!important;
    inset:auto!important;
    display:grid!important;
    flex:0 0 34px!important;
    width:34px!important;
    min-width:34px!important;
    height:34px!important;
    margin:0!important;
    padding:0!important;
    place-items:center!important;
    border:1px solid rgba(255,255,255,.48)!important;
    border-radius:50%!important;
    background:rgba(5,17,11,.5)!important;
    color:#f4fff8!important;
    box-shadow:0 2px 10px rgba(0,0,0,.18)!important;
    pointer-events:auto!important;
  }
  .reels-topline-tabs .reels-create-button svg,
  .reels-topline-tabs .reels-search-button svg{
    width:19px!important;
    height:19px!important;
  }
  .reels-topline-tabs .reels-search-button:active,
  .reels-topline-tabs .reels-create-button:active{transform:scale(.94)}
}


/* Place Reels search and create controls on the left side */
@media(max-width:700px){
  .reels-topline-tabs{
    direction:ltr!important;
    justify-content:flex-start!important;
  }
  .reels-topline-tabs .reels-top-tab{
    direction:rtl!important;
  }
  .reels-topline-tabs .reels-create-button{order:0!important}
  .reels-topline-tabs .reels-search-button{order:1!important}
  .reels-topline-tabs .reels-live-tab{order:2!important}
  .reels-topline-tabs .reels-current-tab{order:3!important}
  .reels-topline-tabs .reels-friends-tab{order:4!important}
}


/* Swap Live and Friends positions in the Reels top navigation */
@media(max-width:700px){
  .reels-topline-tabs .reels-live-tab{order:4!important}
  .reels-topline-tabs .reels-friends-tab{order:2!important}
}


/* Swap the left-side Create and Search buttons */
@media(max-width:700px){
  .reels-topline-tabs .reels-search-button{order:0!important}
  .reels-topline-tabs .reels-create-button{order:1!important}
}


/* Immersive Reels full-screen mode */
.reel-fullscreen-toggle{
  position:absolute!important;
  top:calc(env(safe-area-inset-top, 0px) + 16px)!important;
  right:16px!important;
  z-index:100000!important;
  display:grid!important;
  place-items:center!important;
  width:44px!important;
  height:44px!important;
  padding:0!important;
  border:1px solid rgba(255,255,255,.28)!important;
  border-radius:50%!important;
  color:#fff!important;
  background:rgba(5,15,10,.72)!important;
  box-shadow:0 4px 18px rgba(0,0,0,.35)!important;
  backdrop-filter:blur(8px);
  -webkit-backdrop-filter:blur(8px);
}
.reel-fullscreen-toggle:active{transform:scale(.92)}
.reel-card.reel-fullscreen-active{
  position:fixed!important;
  inset:0!important;
  z-index:99990!important;
  width:100vw!important;
  height:100dvh!important;
  min-height:100dvh!important;
  margin:0!important;
  padding:0!important;
  border:0!important;
  border-radius:0!important;
  overflow:hidden!important;
  background:#000!important;
}
.reel-fullscreen-active .reel-media-stage{
  position:absolute!important;
  inset:0!important;
  width:100%!important;
  height:100%!important;
  min-height:100%!important;
  border-radius:0!important;
  background:#000!important;
}
.reel-fullscreen-active .reel-video{
  position:absolute!important;
  inset:0!important;
  width:100%!important;
  height:100%!important;
  object-fit:contain!important;
  border-radius:0!important;
}
.reel-fullscreen-active .reel-overlay-shade,
.reel-fullscreen-active .reel-overlay-actions,
.reel-fullscreen-active .reel-overlay-author,
.reel-fullscreen-active .reel-center-controls,
.reel-fullscreen-active .reel-double-tap-heart{display:none!important}
.reel-fullscreen-active .reel-fullscreen-toggle{
  display:grid!important;
  opacity:.9;
}
body:has(.reel-card.reel-fullscreen-active) .mobile-nav,
body:has(.reel-card.reel-fullscreen-active) .reels-topline-tabs{
  display:none!important;
}
body:has(.reel-card.reel-fullscreen-active){
  overflow:hidden!important;
}


/* Pinch-to-zoom controls for immersive Reels; keep the exit button above video */
.reel-fullscreen-active .reel-video{
  touch-action:none!important;
  will-change:transform;
  transition:none!important;
  transform-origin:center center;
}
.reel-fullscreen-active .reel-media-stage{touch-action:none!important}
.reel-fullscreen-active .reel-fullscreen-toggle{
  z-index:100010!important;
  pointer-events:auto!important;
}


/* Premium multi-recipient Reels share composer */
.reel-friends-share-modal{
  width:min(460px,100%)!important;
  max-height:min(82dvh,700px)!important;
  border:1px solid rgba(117,229,157,.28)!important;
  border-radius:24px!important;
  background:linear-gradient(155deg,#0b1b12 0%,#06100b 75%)!important;
  box-shadow:0 28px 90px rgba(0,0,0,.66),0 0 35px rgba(53,179,105,.08)!important;
}
.reel-friends-share-modal .reel-share-header{
  justify-content:flex-start!important;
  padding:18px 18px 16px!important;
  gap:12px!important;
}
.reel-share-heading-icon{
  width:44px;height:44px;flex:0 0 44px;display:grid;place-items:center;
  border:1px solid rgba(127,237,169,.28);border-radius:15px;
  color:#91efb2;background:linear-gradient(145deg,rgba(37,105,62,.38),rgba(8,26,15,.85));
}
.reel-friends-share-modal .reel-share-header>div:nth-child(2){flex:1;min-width:0}
.reel-friends-share-modal .reel-share-compose{padding:14px 18px 8px}
.reel-share-compose>label{display:block;margin-bottom:8px;color:#b5c9bb;font-size:12px;font-weight:800}
.reel-share-compose textarea{
  width:100%;min-height:66px;resize:vertical;box-sizing:border-box;
  padding:12px 13px;border:1px solid rgba(133,218,159,.2);border-radius:14px;
  outline:none;background:rgba(1,10,5,.58);color:#f2fff6;
  font:inherit;font-size:13px;line-height:1.6;
}
.reel-share-compose textarea:focus{border-color:rgba(123,235,160,.65);box-shadow:0 0 0 3px rgba(87,205,127,.1)}
.reel-share-compose textarea::placeholder{color:#718579}
.reel-share-selection-line{display:flex;align-items:center;justify-content:space-between;margin-top:15px;color:#e8f7ed;font-size:13px}
.reel-share-selection-line span{padding:4px 9px;border-radius:20px;background:rgba(101,224,145,.12);color:#8de9ae;font-size:11px;font-weight:800}
.reel-friends-share-list{padding:4px 12px 12px!important;min-height:70px}
.reel-friends-share-list>button{
  min-height:66px;padding:10px 9px!important;border:1px solid transparent!important;
  border-radius:14px;background:transparent!important;transition:background .14s,border-color .14s;
}
.reel-friends-share-list>button.selected{
  border-color:rgba(115,231,154,.3)!important;background:rgba(61,159,93,.13)!important;
}
.reel-friend-check{
  width:22px;height:22px;flex:0 0 22px;display:grid;place-items:center;
  border:1.5px solid rgba(180,205,188,.38);border-radius:7px;color:#07130b;
}
.reel-friend-check.checked{border-color:#83e7a7;background:#83e7a7}
.reel-friend-avatar{width:42px!important;height:42px!important;flex-basis:42px!important}
.reel-share-footer{
  padding:12px 18px max(14px,env(safe-area-inset-bottom));
  border-top:1px solid rgba(255,255,255,.08);background:rgba(2,10,5,.42);
}
.reel-share-footer>button{
  width:100%;min-height:48px;display:flex;align-items:center;justify-content:center;gap:9px;
  border:1px solid rgba(140,241,174,.35);border-radius:14px;
  background:linear-gradient(110deg,#278d50,#45bd75);color:#031108;
  font-size:14px;font-weight:900;box-shadow:0 8px 22px rgba(29,155,78,.2);
}
.reel-share-footer>button:disabled{opacity:.42;box-shadow:none}
@media(max-width:480px){
  .reel-friends-share-backdrop{padding:12px!important}
  .reel-friends-share-modal{max-height:84dvh!important;border-radius:21px!important}
}



/* Friend search field in the Reels share dialog */
.reel-friend-search{
  display:flex;align-items:center;gap:10px;margin:4px 18px 8px;padding:0 13px;
  min-height:46px;border:1px solid rgba(133,218,159,.22);border-radius:13px;
  background:rgba(1,10,5,.58);color:#8fe8ae;
}
.reel-friend-search:focus-within{
  border-color:rgba(123,235,160,.65);box-shadow:0 0 0 3px rgba(87,205,127,.1)
}
.reel-friend-search input{
  flex:1;min-width:0;height:44px;border:0;outline:0;background:transparent;
  color:#f2fff6;font:inherit;font-size:13px;
}
.reel-friend-search input::placeholder{color:#718579}
.reel-friend-search input::-webkit-search-cancel-button{-webkit-appearance:none}
.reel-friend-search>button{
  width:28px;height:28px;display:grid;place-items:center;border:0;border-radius:50%;
  background:rgba(255,255,255,.07);color:#c9dfd0;
}

/* Distinct personal note above a shared Reel card */
.chat-shared-video-heading{
  display:flex;align-items:center;gap:8px;
  padding:2px 0 10px;
  border-bottom:1px solid rgba(128,231,169,.13);
}
.chat-shared-video-heading>span{
  margin-inline-start:auto;padding:4px 8px;border-radius:999px;
  color:#8cebb0;background:rgba(94,215,139,.12);
  font-size:9px;font-weight:900;letter-spacing:.08em;
}
.chat-shared-personal-message{
  margin:2px 0 3px;padding:11px 13px;
  border:1px solid rgba(125,230,158,.2);
  border-inline-start:3px solid #67d995;
  border-radius:12px;
  background:linear-gradient(120deg,rgba(39,115,68,.2),rgba(10,30,18,.55));
}
.chat-shared-personal-message>small{
  display:block;margin-bottom:5px;color:#8de7ad;
  font-size:10px;font-weight:850;
}
.chat-shared-personal-message>p{
  margin:0;color:#f0fff4;font-size:13px;line-height:1.65;
  white-space:pre-wrap;overflow-wrap:anywhere;
}
.chat-shared-video-caption{
  padding:0 2px;color:#b9cfc0!important;
  font-size:12px!important;line-height:1.55!important;
}


/* LIVORA inbox v2: premium conversation previews and controls */
.chat-list-tabs{display:flex;gap:8px;align-items:center;margin:12px 4px 14px;padding:5px;border:1px solid rgba(115,207,148,.13);border-radius:15px;background:rgba(3,15,9,.55)}
.chat-list-tabs button{flex:1;min-width:0;padding:10px 8px;border:0;border-radius:11px;background:transparent;color:#8da897;font:inherit;font-size:12px;font-weight:750;white-space:nowrap}
.chat-list-tabs button.active{background:linear-gradient(145deg,rgba(47,160,94,.3),rgba(21,83,48,.38));color:#a7f0c2;box-shadow:inset 0 0 0 1px rgba(103,225,150,.2)}
.chat-conversation-item{position:relative;display:flex;align-items:center;gap:4px;margin:0 0 9px;padding:5px;border:1px solid rgba(117,191,140,.11);border-radius:17px;background:linear-gradient(145deg,rgba(12,37,22,.86),rgba(5,20,11,.92));transition:border-color .18s,background .18s}
.chat-conversation-item.has-unread{border-color:rgba(80,220,133,.32);background:linear-gradient(145deg,rgba(15,55,31,.92),rgba(6,25,14,.96))}
.chat-conversation-item.is-pinned{box-shadow:inset 3px 0 0 rgba(111,231,157,.72)}
.chat-conversation-open{display:flex;align-items:center;gap:12px;flex:1;min-width:0;padding:9px 8px;border:0;background:transparent;color:inherit;text-align:start;cursor:pointer}
.chat-conversation-open .chat-avatar{flex:0 0 54px;width:54px;height:54px}
.chat-conversation-meta{display:flex;flex-direction:column;gap:4px;min-width:0;flex:1}
.chat-conversation-meta>strong{display:flex;align-items:center;gap:6px;color:#eafff0;font-size:14px;font-weight:850}
.chat-conversation-meta>strong svg{color:#7ce4a4}
.chat-conversation-meta .chat-last-message-preview{display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#91a99a;font-size:11px;line-height:1.5}
.chat-conversation-item.has-unread .chat-last-message-preview{color:#c4e6cf;font-weight:700}
.chat-conversation-side{display:flex;flex-direction:column;align-items:flex-end;justify-content:center;gap:7px;flex:0 0 auto;min-width:42px}
.chat-conversation-side time{color:#7f9b89;font-size:10px;white-space:nowrap}
.chat-conversation-side b{display:grid;place-items:center;min-width:20px;height:20px;padding:0 5px;border-radius:99px;background:linear-gradient(145deg,#79e9a8,#36c983);color:#062414;font-size:10px;font-weight:900}
.chat-conversation-menu-trigger{display:grid;place-items:center;flex:0 0 34px;width:34px;height:38px;margin-inline-end:2px;border:1px solid rgba(134,203,153,.12);border-radius:11px;background:rgba(255,255,255,.025);color:#9cb9a5}
.chat-conversation-actions{position:absolute;z-index:15;inset-inline-end:42px;top:48px;display:flex;flex-direction:column;gap:3px;min-width:154px;padding:7px;border:1px solid rgba(114,219,151,.23);border-radius:14px;background:linear-gradient(155deg,#10281a,#07130c);box-shadow:0 14px 35px rgba(0,0,0,.48)}
.chat-conversation-actions button{display:flex;align-items:center;gap:9px;padding:10px;border:0;border-radius:9px;background:transparent;color:#d9eee0;text-align:start;font:inherit;font-size:12px}
.chat-conversation-actions button:active{background:rgba(75,191,116,.16)}
.chat-media-message{max-width:min(100%,340px)}
.chat-media-message img{display:block;max-width:100%;max-height:340px;border-radius:13px;object-fit:contain}
.chat-media-message .chat-video-attachment-wrap{display:flex;flex-direction:column;align-items:flex-start;gap:8px;max-width:100%}
.chat-media-message .chat-video-attachment{display:block;width:auto;max-width:100%;height:auto;max-height:min(70vh,520px);aspect-ratio:auto;object-fit:contain;background:#020805;border:1px solid rgba(126,220,155,.2);border-radius:13px}
.chat-video-download{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:34px;padding:7px 12px;border:1px solid rgba(126,220,155,.25);border-radius:10px;background:rgba(8,57,31,.72);color:#a9efc1;font:inherit;font-size:12px;font-weight:700;cursor:pointer}
.chat-video-download:active{transform:scale(.97);background:rgba(24,94,52,.88)}
.chat-media-message audio{display:block;width:min(270px,100%);height:42px}
.chat-file-download{display:flex;align-items:center;gap:9px;max-width:270px;padding:11px 13px;border:1px solid rgba(126,220,155,.18);border-radius:13px;background:rgba(2,15,8,.48);color:#b8f0ca;text-decoration:none}
.chat-file-download span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px}
.chat-file-download small{color:#89a997;font-size:10px}
.chat-media-pending{color:#93b09d;font-size:12px}
.chat-composer-tools{display:flex;align-items:center;gap:6px;flex:0 0 auto}
.chat-page-conversation .chat-composer .chat-tool-button{display:grid;place-items:center;flex:0 0 40px;width:40px;min-width:40px;height:42px;padding:0;border:1px solid rgba(112,207,146,.2);border-radius:13px;background:rgba(15,53,30,.62);color:#9ce9b8;box-shadow:none}
.chat-page-conversation .chat-composer .chat-tool-button.recording{background:rgba(166,52,52,.25);border-color:rgba(255,112,112,.55);color:#ff9b9b;animation:chat-record-pulse 1.1s infinite}
@keyframes chat-record-pulse{50%{box-shadow:0 0 0 5px rgba(255,95,95,.12)}}
.chat-attachment-preview{flex-basis:100%;width:100%}
@media(max-width:480px){
 .chat-conversation-open{gap:9px;padding:8px 5px}
 .chat-conversation-open .chat-avatar{flex-basis:48px;width:48px;height:48px}
 .chat-conversation-meta>strong{font-size:13px}
 .chat-conversation-side{min-width:35px}
 .chat-conversation-menu-trigger{flex-basis:30px;width:30px}
 .chat-list-tabs button{font-size:11px;padding:9px 5px}
 .chat-composer-tools{gap:4px}
 .chat-page-conversation .chat-composer .chat-tool-button{flex-basis:36px;width:36px;min-width:36px;height:40px}
}

.chat-list-tabs{overflow-x:auto;scrollbar-width:none}
.chat-list-tabs::-webkit-scrollbar{display:none}
.chat-list-tabs button{flex:0 0 auto;min-width:0}
.chat-list-tabs button i{display:inline-grid;place-items:center;min-width:17px;height:17px;margin-inline-start:5px;padding:0 4px;border-radius:99px;background:#6fe4a0;color:#052414;font-size:9px;font-style:normal;font-weight:900}


/* LIVORA compact voice-note player */
.chat-media-message:has(.chat-voice-player){width:min(238px,calc(100vw - 132px));max-width:238px}
.chat-voice-player{
  display:flex;align-items:center;gap:8px;width:100%;min-width:0;
  padding:8px 9px;border:1px solid rgba(123,231,160,.24);border-radius:15px;
  background:linear-gradient(145deg,rgba(21,91,52,.62),rgba(4,28,16,.88));
  box-shadow:inset 0 1px 0 rgba(255,255,255,.035);
}
.chat-voice-player audio{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none;overflow:hidden}
.chat-voice-play:disabled{opacity:.72;cursor:wait}
.chat-voice-play{
  display:grid;place-items:center;flex:0 0 34px;width:34px;height:34px;
  border:1px solid rgba(143,244,177,.32);border-radius:50%;
  background:linear-gradient(145deg,#8af0b2,#51d58a);color:#062817;
  box-shadow:0 4px 14px rgba(43,194,111,.2);
}
.chat-voice-play:active{transform:scale(.94)}
.chat-voice-track{position:relative;flex:1;min-width:0}
.chat-voice-wave{display:flex;align-items:center;justify-content:space-between;gap:2px;height:25px;min-width:0;overflow:hidden}
.chat-voice-wave span{display:block;flex:1;min-width:2px;max-width:4px;border-radius:99px;background:#8debb1;transform:scaleY(.72);transition:opacity .12s}
.chat-voice-time{display:flex;justify-content:space-between;margin-top:3px;color:#c0e5cd;font-size:9px;font-variant-numeric:tabular-nums}
.chat-voice-seek{
  position:absolute;inset:auto 0 0;width:100%;height:4px;margin:0;opacity:0;cursor:pointer;
}
.chat-voice-track:focus-within .chat-voice-seek{opacity:1}
.chat-voice-seek:focus-visible{outline:2px solid #8debb1;outline-offset:4px}
.chat-bubble-row.mine .chat-voice-player{background:linear-gradient(145deg,rgba(24,105,62,.72),rgba(5,42,23,.96))}
.chat-bubble-row.theirs .chat-voice-player{background:linear-gradient(145deg,rgba(13,48,29,.92),rgba(5,24,14,.96))}
.chat-message-actions{display:flex;justify-content:flex-end;height:17px;margin:-4px -3px 2px}
.chat-message-delete{display:grid;place-items:center;width:23px;height:20px;padding:0;border:0;border-radius:6px;background:rgba(0,0,0,.16);color:#9bbba6;opacity:.72}
.chat-message-delete:active{background:rgba(255,90,90,.18);color:#ff9c9c}
.chat-delete-options{display:grid;grid-template-columns:1fr;gap:9px;margin-top:18px}
.chat-delete-options button{min-height:44px;border-radius:12px;padding:10px 14px;font:inherit;font-size:13px;font-weight:750}
.chat-delete-everyone{border:1px solid rgba(255,105,105,.32);background:rgba(145,38,38,.2);color:#ffaaaa}
.chat-delete-me{border:1px solid rgba(116,221,153,.25);background:rgba(35,112,67,.2);color:#baf3cb}
.chat-delete-options button:disabled{opacity:.55}
.chat-delete-modal .delete-confirm-actions{display:none}
@media(max-width:480px){
 .chat-media-message:has(.chat-voice-player){width:min(238px,calc(100vw - 132px))}
 .chat-voice-player{gap:7px;padding:7px 8px}
 .chat-voice-play{flex-basis:32px;width:32px;height:32px}
 .chat-voice-wave{gap:2px}
}


/* Keep the comments view focused by hiding the global app navigation. */
.topbar.comments-mode-hidden,
.mobile-nav.comments-mode-hidden{display:none!important}


/* Full-screen one-to-one chat: hide global header and bottom navigation. */
.topbar.chat-mode-hidden,
.mobile-nav.chat-mode-hidden{display:none!important}

/* Expand the open conversation into the space released by the hidden app bars. */
.chat-page-conversation{
  top:0!important;
  bottom:0!important;
  height:auto!important;
}
.chat-page-conversation .chat-window{
  height:100%!important;
  min-height:0!important;
}
@media(max-width:700px){
  /* Compact, balanced conversation header aligned to the top edge. */
  .chat-page-conversation .chat-contact{
    box-sizing:border-box!important;
    min-height:76px!important;
    height:76px!important;
    flex:0 0 76px!important;
    padding:7px 14px!important;
    gap:10px!important;
    align-items:center!important;
  }
  .chat-page-conversation .chat-contact-back{
    width:40px!important;
    height:40px!important;
    flex:0 0 40px!important;
  }
  .chat-page-conversation .chat-contact-avatar{
    width:42px!important;
    height:42px!important;
    flex:0 0 42px!important;
  }
  .chat-page-conversation .chat-contact-identity{
    gap:2px!important;
    justify-content:center!important;
  }
  .chat-page-conversation .chat-contact-identity strong{
    line-height:1.25!important;
  }
  .chat-page-conversation .chat-contact-identity>small{
    line-height:1.2!important;
  }
}
@media(max-width:700px){
  .chat-page-conversation{
    top:0!important;
    bottom:0!important;
    padding-top:env(safe-area-inset-top,0px)!important;
    padding-bottom:env(safe-area-inset-bottom,0px)!important;
  }
  .chat-page-conversation .chat-contact{
    padding-top:max(12px,env(safe-area-inset-top,0px))!important;
  }
  .chat-page-conversation .chat-composer{
    padding-bottom:max(37px,calc(env(safe-area-inset-bottom,0px) + 24px))!important;
  }
}

/* In an open chat, slide the global bars fully beyond the viewport edges. */
.topbar.chat-mode-hidden{
  transform:translateY(-110%)!important;
  margin-top:calc(-1 * var(--topbar-height, 72px))!important;
  opacity:0!important;
  pointer-events:none!important;
}
.mobile-nav.chat-mode-hidden{
  transform:translateY(110%)!important;
  margin-bottom:calc(-1 * var(--mobile-nav-height, 76px))!important;
  opacity:0!important;
  pointer-events:none!important;
}


/* Realtime typing indicator in the conversation header. */
.chat-contact-identity .chat-typing-status{
  display:flex!important;
  align-items:center;
  gap:6px;
  color:#79e5a5!important;
  font-size:12px;
  font-weight:700;
  line-height:1.25;
}
.chat-typing-dots{display:inline-flex;align-items:center;gap:3px;height:12px}
.chat-typing-dots i{
  display:block;
  width:4px;height:4px;border-radius:50%;
  background:#79e5a5;
  animation:livoraTypingPulse 1s ease-in-out infinite;
}
.chat-typing-dots i:nth-child(2){animation-delay:.15s}
.chat-typing-dots i:nth-child(3){animation-delay:.3s}
@keyframes livoraTypingPulse{
  0%,60%,100%{opacity:.35;transform:translateY(0)}
  30%{opacity:1;transform:translateY(-3px)}
}


/* Reply quote navigation and original-message focus */
.chat-quoted-message{
  width:100%;box-sizing:border-box;text-align:start;font:inherit;
  color:inherit;border:0;cursor:pointer;
}
.chat-quoted-message:active{background:rgba(73,220,139,.18)}
.chat-quoted-message small{
  margin-top:2px;color:#79d99e;font-size:9px;font-weight:700;
}
.chat-message-jump-highlight .chat-bubble{
  animation:livora-chat-reply-focus 1.8s ease;
}
@keyframes livora-chat-reply-focus{
  0%,100%{box-shadow:0 0 0 0 rgba(91,235,153,0)}
  22%,65%{box-shadow:0 0 0 3px rgba(91,235,153,.78),0 0 22px rgba(91,235,153,.25)}
}

.chat-return-to-reply{
  position:sticky;top:8px;z-index:8;align-self:center;
  display:inline-flex;align-items:center;justify-content:center;gap:8px;
  min-height:36px;margin:0 auto 10px;padding:7px 14px;
  border:1px solid rgba(105,231,157,.38);border-radius:999px;
  background:rgba(8,35,21,.96);color:#baf5ce;
  box-shadow:0 5px 18px rgba(0,0,0,.28);
  font:inherit;font-size:12px;font-weight:800;cursor:pointer;
}
.chat-return-to-reply span{font-size:17px;line-height:1}
.chat-return-to-reply:active{transform:scale(.97);background:#17452d}


/* Keep inbox action menus fully visible on short mobile screens. */
.chat-page:not(.chat-page-conversation) .chat-layout{overflow:visible}
.chat-page:not(.chat-page-conversation) .chat-conversation-actions{top:auto;bottom:48px}


.chat-selection-toolbar{flex:0 0 auto;display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:9px 12px;background:rgba(5,31,21,.96);border-bottom:1px solid rgba(116,220,165,.16);color:#dfffea}
.chat-selection-toolbar strong{font-size:13px;margin-inline:auto;color:#ccebd9}
.chat-selection-toolbar button{display:inline-flex;align-items:center;justify-content:center;gap:5px;min-height:34px;padding:6px 10px;border:1px solid rgba(116,220,165,.2);border-radius:10px;background:rgba(255,255,255,.045);color:#dfffea;font-size:12px;font-weight:600}
.chat-selection-toolbar .chat-selection-delete,.chat-selection-toolbar .chat-selection-delete-everyone{background:rgba(140,42,38,.18);border-color:rgba(255,140,130,.28);color:#ffc0b9}
.chat-selection-toolbar button:disabled{opacity:.45}
.chat-message-selected .chat-bubble{outline:2px solid #75dca5;outline-offset:3px;filter:brightness(1.15)}
.chat-message-selected::before{content:"✓";display:grid;place-items:center;position:absolute;z-index:5;inset-inline-start:-8px;top:50%;transform:translateY(-50%);width:22px;height:22px;border-radius:50%;background:#75dca5;color:#062516;font-size:13px;font-weight:800;box-shadow:0 2px 8px #0008}
.chat-bubble-row{position:relative}
/* Temporary unread boundary shown only while opening the conversation. */
.chat-unread-divider{display:flex;align-items:center;justify-content:center;gap:12px;width:100%;margin:18px 0 22px;padding:0 12px;pointer-events:none}
.chat-unread-divider::before,.chat-unread-divider::after{content:"";height:1px;flex:1;min-width:18px;background:linear-gradient(90deg,transparent,rgba(151,169,159,.62))}
.chat-unread-divider::after{background:linear-gradient(90deg,rgba(151,169,159,.62),transparent)}
.chat-unread-divider span{flex:0 0 auto;padding:5px 13px;border:1px solid rgba(151,169,159,.18);border-radius:999px;background:rgba(35,39,37,.82);color:#d5ddd8;font-size:13px;font-weight:600;line-height:1.4;white-space:nowrap;box-shadow:0 3px 12px rgba(0,0,0,.16)}

/* Chat image viewer with an always-visible close control. */
.chat-image-preview-trigger{display:block;padding:0;border:0;background:transparent;cursor:zoom-in;max-width:100%}
.chat-image-preview-trigger img{display:block;max-width:100%;height:auto;border-radius:12px}
.chat-image-lightbox{position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;padding:64px 14px 24px;background:rgba(0,0,0,.94);overflow:hidden}
.chat-image-zoom-viewport{position:absolute;inset:64px 12px 24px;display:flex;align-items:center;justify-content:center;overflow:hidden;touch-action:none;overscroll-behavior:contain}
.chat-image-zoom-target{display:block;max-width:100%;max-height:100%;width:auto;height:auto;object-fit:contain;border-radius:8px;transform-origin:center center;will-change:transform;user-select:none;-webkit-user-drag:none}
.chat-image-lightbox-close{position:absolute;top:max(14px,env(safe-area-inset-top));right:16px;z-index:3;width:44px;height:44px;display:grid;place-items:center;border:1px solid rgba(255,255,255,.28);border-radius:50%;background:rgba(8,28,19,.9);color:#eafff1;box-shadow:0 4px 18px rgba(0,0,0,.35)}
.chat-image-lightbox-download{position:absolute;left:18px;right:auto;top:max(14px,env(safe-area-inset-top));bottom:auto;z-index:3;display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:40px;padding:0 13px;border:1px solid rgba(116,220,165,.28);border-radius:999px;background:rgba(10,35,25,.72);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);color:#dfffea;font-size:13px;font-weight:600;box-shadow:0 4px 16px rgba(0,0,0,.22);white-space:nowrap;transition:background .18s ease,border-color .18s ease,transform .18s ease}
.chat-image-lightbox-download:active{transform:scale(.96);background:rgba(18,70,46,.9)}
.chat-image-lightbox-download:disabled{opacity:.65}
