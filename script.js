/* ==========================================================================
   לוגיקת האתר - מצב נתונים, תאריכים, זמני היום, טפסים ומערכת ניהול
   ========================================================================== */

const STORAGE_KEY = 'ruach_hamishkan_site_content_v1';
let currentContent = {
  quotes: [],
  books: [],
  articles: [],
  shiurim: [],
  shut: []
};

function initContent() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      currentContent = JSON.parse(saved);
    } catch (e) {
      console.error("Error parsing local storage content", e);
      currentContent = window.siteContent || currentContent;
    }
  } else if (window.siteContent) {
    currentContent = JSON.parse(JSON.stringify(window.siteContent));
  }
  renderAllSections();
}

function saveToStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(currentContent));
}

// ================== ניווט בין לשוניות ==================
function switchTab(tabId) {
  document.querySelectorAll('.tab-content').forEach(el => el.style.display = 'none');
  document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));

  const target = document.getElementById('tab-' + tabId);
  if (target) target.style.display = 'block';

  const navButtons = document.querySelectorAll('.nav-btn');
  const tabMap = { 'home': 0, 'library': 1, 'shiurim': 2, 'articles': 3, 'shut': 4 };
  if (tabMap[tabId] !== undefined && navButtons[tabMap[tabId]]) {
    navButtons[tabMap[tabId]].classList.add('active');
  }

  window.scrollTo({ top: 120, behavior: 'smooth' });
}

// ================== עזר לגימטריה, מספרי חודשים ושקיעה בירושלים ==================
const JERUSALEM_LAT = 31.7767;
const JERUSALEM_LNG = 35.2345;
let cachedHebcalSunsets = {}; // מפתח: YYYY-MM-DD -> חותמת זמן (ms)

function getEffectiveNow() {
  return new Date(Date.now() + (typeof galTimeOffsetMs === 'number' ? galTimeOffsetMs : 0));
}

// מחלץ שנה, חודש, יום, שעה, דקה, שנייה לפי שעון ירושלים/ישראל
function getJerusalemWallParts(dateObj) {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jerusalem',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    }).formatToParts(dateObj);
    const get = (type) => parseInt(parts.find(p => p.type === type)?.value || '0', 10);
    let hour = get('hour');
    if (hour === 24) hour = 0;
    return {
      year: get('year'),
      month: get('month'),
      day: get('day'),
      hour,
      minute: get('minute'),
      second: get('second')
    };
  } catch (e) {
    return {
      year: dateObj.getFullYear(),
      month: dateObj.getMonth() + 1,
      day: dateObj.getDate(),
      hour: dateObj.getHours(),
      minute: dateObj.getMinutes(),
      second: dateObj.getSeconds()
    };
  }
}

// יוצר אובייקט Date בשעת צהריים (12:00) כדי להימנע מהסטת אזורי זמן
function makeCivilNoonDate(year, month1to12, day) {
  return new Date(year, month1to12 - 1, day, 12, 0, 0, 0);
}

// חישוב זמן השקיעה בירושלים (UTC ms) לפי נוסחת השמש האסטרונומית (NOAA)
function computeJerusalemSunsetMs(year, month1to12, day) {
  const isoKey = `${year}-${String(month1to12).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  if (cachedHebcalSunsets[isoKey]) {
    return cachedHebcalSunsets[isoKey];
  }

  const startOfYearUtc = Date.UTC(year, 0, 0);
  const currentUtc = Date.UTC(year, month1to12 - 1, day);
  const dayOfYear = Math.floor((currentUtc - startOfYearUtc) / 86400000);

  const gamma = (2 * Math.PI / 365) * (dayOfYear - 1 + (18 - 12) / 24);
  const eqTime = 229.18 * (
    0.000075 +
    0.001868 * Math.cos(gamma) -
    0.032077 * Math.sin(gamma) -
    0.014615 * Math.cos(2 * gamma) -
    0.040849 * Math.sin(2 * gamma)
  );
  const decl =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma);

  const zenith = 90.833 * Math.PI / 180;
  const latRad = JERUSALEM_LAT * Math.PI / 180;
  const cosHA = (Math.cos(zenith) / (Math.cos(latRad) * Math.cos(decl))) - Math.tan(latRad) * Math.tan(decl);
  const clampedCosHA = Math.min(1, Math.max(-1, cosHA));
  const haDeg = Math.acos(clampedCosHA) * 180 / Math.PI;

  const sunsetMinutesUTC = 720 - 4 * JERUSALEM_LNG + 4 * haDeg - eqTime;
  return Date.UTC(year, month1to12 - 1, day, 0, 0, 0) + sunsetMinutesUTC * 60000;
}

// מחזיר את אובייקט התאריך הלועזי "היום" בירושלים (מתחלף ב-00:00)
function getGregorianTodayJerusalem(nowDate = getEffectiveNow()) {
  const wp = getJerusalemWallParts(nowDate);
  return makeCivilNoonDate(wp.year, wp.month, wp.day);
}

// מחזיר האם השעה כעת היא אחרי השקיעה בירושלים
function isAfterJerusalemSunset(nowDate = getEffectiveNow()) {
  const wp = getJerusalemWallParts(nowDate);
  const sunsetMs = computeJerusalemSunsetMs(wp.year, wp.month, wp.day);
  return nowDate.getTime() >= sunsetMs;
}

// מחזיר את התאריך האפקטיבי לצורך התאריך העברי (מתחלף בזמן השקיעה בירושלים)
function getHebrewTodayJerusalem(nowDate = getEffectiveNow()) {
  const gregToday = getGregorianTodayJerusalem(nowDate);
  if (isAfterJerusalemSunset(nowDate)) {
    const nextDay = new Date(gregToday.getTime());
    nextDay.setDate(nextDay.getDate() + 1);
    return nextDay;
  }
  return gregToday;
}

function isHebrewLeapYear(year) {
  if (!year || isNaN(year)) return false;
  return ((7 * year + 1) % 19) < 7;
}

// מספר החודש העברי בסדר השנה מתשרי (תשרי=1 ... אדר=6 ... אלול=12)
function getHebrewMonthNumber(monthName, year) {
  const clean = (monthName || '').replace(/['"׳״\s]/g, '');
  const leap = isHebrewLeapYear(year);

  if (clean.includes('תשרי')) return 1;
  if (clean.includes('חשוון') || clean.includes('חשון')) return 2;
  if (clean.includes('כסלו')) return 3;
  if (clean.includes('טבת')) return 4;
  if (clean.includes('שבט')) return 5;
  if (clean.includes('אדרב') || clean.includes('אדרשני')) return 7;
  if (clean.includes('אדרא') || clean.includes('אדרראשון') || clean === 'אדר') return 6;
  if (clean.includes('ניסן')) return leap ? 8 : 7;
  if (clean.includes('אייר')) return leap ? 9 : 8;
  if (clean.includes('סיון') || clean.includes('סיוון')) return leap ? 10 : 9;
  if (clean.includes('תמוז')) return leap ? 11 : 10;
  if (clean.includes('אב')) return leap ? 12 : 11;
  if (clean.includes('אלול')) return leap ? 13 : 12;
  return '';
}

function hebrewDayLetters(num, withGeresh = true) {
  if (num === 15) return 'ט"ו';
  if (num === 16) return 'ט"ז';
  const units = ['', 'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט'];
  const tens = ['', 'י', 'כ', 'ל'];
  if (num < 10) return units[num] + (withGeresh ? "'" : '');
  if (num % 10 === 0) return tens[num / 10] + (withGeresh ? "'" : '');
  return tens[Math.floor(num / 10)] + '"' + units[num % 10];
}

function hebrewYearLetters(yearNum) {
  if (!yearNum || isNaN(yearNum)) return '';
  let rem = yearNum % 1000;
  const hundredsMap = { 400: 'ת', 300: 'ש', 200: 'ר', 100: 'ק' };
  const tensMap = ['', 'י', 'כ', 'ל', 'מ', 'נ', 'ס', 'ע', 'פ', 'צ'];
  const unitsMap = ['', 'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט'];
  const letters = [];

  while (rem >= 400) {
    letters.push('ת');
    rem -= 400;
  }
  if (rem >= 100) {
    const h = Math.floor(rem / 100) * 100;
    letters.push(hundredsMap[h]);
    rem -= h;
  }
  if (rem === 15) {
    letters.push('ט', 'ו');
  } else if (rem === 16) {
    letters.push('ט', 'ז');
  } else {
    if (rem >= 10) {
      const t = Math.floor(rem / 10);
      letters.push(tensMap[t]);
      rem %= 10;
    }
    if (rem > 0) {
      letters.push(unitsMap[rem]);
    }
  }

  if (letters.length === 0) return String(yearNum);
  let formatted;
  if (letters.length === 1) {
    formatted = letters[0] + "'";
  } else {
    formatted = letters.slice(0, -1).join('') + '"' + letters[letters.length - 1];
  }
  const thousands = Math.floor(yearNum / 1000);
  return (thousands === 5 ? 'ה' : '') + formatted;
}

function getHebrewDateParts(date) {
  try {
    const safeDate = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0);
    const heParts = new Intl.DateTimeFormat('he-u-ca-hebrew', {
      day: 'numeric', month: 'long', year: 'numeric'
    }).formatToParts(safeDate);

    let day = parseInt(heParts.find(p => p.type === 'day')?.value, 10);
    const monthName = heParts.find(p => p.type === 'month')?.value || '';
    let year = parseInt(heParts.find(p => p.type === 'year')?.value, 10);

    if (isNaN(day) || isNaN(year)) {
      const enParts = new Intl.DateTimeFormat('en-u-ca-hebrew', {
        day: 'numeric', month: 'numeric', year: 'numeric'
      }).formatToParts(safeDate);
      day = parseInt(enParts.find(p => p.type === 'day')?.value, 10);
      year = parseInt(enParts.find(p => p.type === 'year')?.value, 10);
    }

    const monthNumber = getHebrewMonthNumber(monthName, year);
    return { day, monthName, monthNumber, year };
  } catch (e) {
    return { day: date.getDate(), monthName: '', monthNumber: '', year: 5787 };
  }
}

// ================== תאריכים וסדר זמני היום ==================
function updateTopBarDateBadges(now = getEffectiveNow()) {
  const gregToday = getGregorianTodayJerusalem(now);
  const gregorianOptions = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
  const gregorianFormatted = gregToday.toLocaleDateString('he-IL', gregorianOptions);
  const gregEl = document.getElementById('gregorian-date-text');
  if (gregEl) gregEl.textContent = gregorianFormatted;

  try {
    const hebrewEffectiveDate = getHebrewTodayJerusalem(now);
    const { day, monthName, monthNumber, year } = getHebrewDateParts(hebrewEffectiveDate);
    const monthNumTag = monthNumber ? ` (${monthNumber})` : '';
    const hebrewFormatted = `${hebrewDayLetters(day)} (${day}) ב${monthName}${monthNumTag} ${hebrewYearLetters(year)} (${hebrewEffectiveDate.getFullYear()})`;
    const hebEl = document.getElementById('hebrew-date-text');
    if (hebEl) hebEl.textContent = hebrewFormatted;
  } catch (e) {
    const hebEl = document.getElementById('hebrew-date-text');
    if (hebEl) hebEl.textContent = "תאריך עברי";
  }
}

function initDates() {
  const now = getEffectiveNow();
  const gregToday = getGregorianTodayJerusalem(now);
  updateTopBarDateBadges(now);
  calculateZmanim(gregToday);
}

function calculateZmanim(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const dateStr = `${y}-${m}-${d}`;

  fetch(`https://www.hebcal.com/zmanim?cfg=json&latitude=${JERUSALEM_LAT}&longitude=${JERUSALEM_LNG}&date=${dateStr}&tzid=Asia/Jerusalem`)
    .then(res => res.json())
    .then(data => {
      if (data && data.times) {
        const formatTime = (iso) => {
          if (!iso) return '--:--';
          const t = new Date(iso);
          return t.toLocaleTimeString('he-IL', {
            timeZone: 'Asia/Jerusalem',
            hour: '2-digit',
            minute: '2-digit',
            hour12: false
          });
        };
        document.getElementById('zman-alot').textContent = formatTime(data.times.alotHaShachar);
        document.getElementById('zman-sunrise').textContent = formatTime(data.times.sunrise);
        document.getElementById('zman-shma-mga').textContent = formatTime(data.times.sofZmanShmaMGA);
        document.getElementById('zman-shma-gra').textContent = formatTime(data.times.sofZmanShma);
        document.getElementById('zman-tefila').textContent = formatTime(data.times.sofZmanTfilla);
        document.getElementById('zman-chatzot').textContent = formatTime(data.times.chatzot);
        document.getElementById('zman-mincha-g').textContent = formatTime(data.times.minchaGedola);
        document.getElementById('zman-plag').textContent = formatTime(data.times.plagHaMincha);
        document.getElementById('zman-sunset').textContent = formatTime(data.times.sunset);
        document.getElementById('zman-stars').textContent = formatTime(data.times.tzeit85deg || data.times.tzeit42min);

        if (data.times.sunset) {
          cachedHebcalSunsets[dateStr] = new Date(data.times.sunset).getTime();
          updateTopBarDateBadges(getEffectiveNow());
          const calModal = document.getElementById('galacticCalendarModal');
          if (calModal && calModal.classList.contains('active')) {
            renderGalCalendar();
          }
        }
      }
    })
    .catch(() => {
      computeOfflineZmanim(date);
    });
}

function computeOfflineZmanim(date) {
  const dayOfYear = Math.floor((date - new Date(date.getFullYear(), 0, 0)) / 1000 / 60 / 60 / 24);
  const sunriseH = 6 + 0.5 * Math.cos((dayOfYear - 172) * 2 * Math.PI / 365);
  const sunsetH = 18 - 0.5 * Math.cos((dayOfYear - 172) * 2 * Math.PI / 365);

  const fmt = (decimalHour) => {
    const h = Math.floor(decimalHour);
    const m = Math.floor((decimalHour - h) * 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  };

  const sunrise = sunriseH;
  const sunset = sunsetH;
  const dayLength = sunset - sunrise;
  const shaahZmanit = dayLength / 12;

  document.getElementById('zman-alot').textContent = fmt(sunrise - 1.2);
  document.getElementById('zman-sunrise').textContent = fmt(sunrise);
  document.getElementById('zman-shma-mga').textContent = fmt(sunrise - 1.2 + ((dayLength + 2.4) / 12) * 3);
  document.getElementById('zman-shma-gra').textContent = fmt(sunrise + shaahZmanit * 3);
  document.getElementById('zman-tefila').textContent = fmt(sunrise + shaahZmanit * 4);
  document.getElementById('zman-chatzot').textContent = fmt(sunrise + shaahZmanit * 6);
  document.getElementById('zman-mincha-g').textContent = fmt(sunrise + shaahZmanit * 6.5);
  document.getElementById('zman-plag').textContent = fmt(sunset - shaahZmanit * 1.25);
  document.getElementById('zman-sunset').textContent = fmt(sunset);
  document.getElementById('zman-stars').textContent = fmt(sunset + 0.35);
}

function toggleZmanimDrawer() {
  const drawer = document.getElementById('zmanim-drawer');
  if (drawer) drawer.classList.toggle('open');
}

// ================== רינדור תכנים ==================
function renderAllSections() {
  renderQuotes();
  renderLibrary();
  renderShiurim();
  renderArticles();
  renderShut();
}

function renderQuotes() {
  const container = document.getElementById('homepage-quotes-container');
  if (!container) return;
  
  const quotes = currentContent.quotes || [];
  if (quotes.length === 0) {
    container.innerHTML = `<p style="grid-column: 1/-1; text-align: center; color: var(--text-muted);">אין פתגמים כעת.</p>`;
    return;
  }

  container.innerHTML = quotes.map(q => `
    <div class="quote-card">
      <div>
        <div class="quote-icon">“</div>
        <div class="quote-text">${escapeHtml(q.text)}</div>
      </div>
      <div class="quote-source">${escapeHtml(q.source)}</div>
    </div>
  `).join('');
}

function getEmptyStateHtml(sectionName) {
  return `
    <div class="empty-section-state">
      <div class="empty-icon">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
      </div>
      <div class="empty-text">המדור ריק כעת — ניתן להוסיף תכנים חדשים דרך ניהול האתר</div>
      <div class="empty-subtext">עדיין לא פורסמו פריטים במדור זה (${sectionName}). בעל האתר יכול להזין תכנים בכל עת.</div>
      <button class="empty-admin-action" onclick="openAdminModal()">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
        <span>מעבר לניהול האתר להוספה</span>
      </button>
    </div>
  `;
}

function renderLibrary() {
  const container = document.getElementById('library-container');
  if (!container) return;

  const books = currentContent.books || [];
  if (books.length === 0) {
    container.innerHTML = getEmptyStateHtml('ספרייה');
    return;
  }

  container.innerHTML = `
    <div class="items-grid">
      ${books.map(b => `
        <div class="content-item-card">
          <div>
            <span class="item-category">ספר קודש</span>
            <div class="item-title">${escapeHtml(b.title)}</div>
            ${b.author ? `<div class="item-author">מחבר: ${escapeHtml(b.author)}</div>` : ''}
            ${b.description ? `<div class="item-body">${escapeHtml(b.description)}</div>` : ''}
          </div>
          ${b.link ? `
            <a href="${escapeHtml(b.link)}" target="_blank" rel="noopener noreferrer" class="item-link-btn">
              <span>עיון / הורדת הספר</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>
            </a>
          ` : ''}
        </div>
      `).join('')}
    </div>
  `;
}

function renderShiurim() {
  const container = document.getElementById('shiurim-container');
  if (!container) return;

  const shiurim = currentContent.shiurim || [];
  if (shiurim.length === 0) {
    container.innerHTML = getEmptyStateHtml('שיעורים');
    return;
  }

  container.innerHTML = `
    <div class="items-grid">
      ${shiurim.map(s => `
        <div class="content-item-card">
          <div>
            <span class="item-category">${escapeHtml(s.type || 'שיעור')}</span>
            <div class="item-title">${escapeHtml(s.title)}</div>
            ${s.speaker ? `<div class="item-author">מוסר השיעור: ${escapeHtml(s.speaker)}</div>` : ''}
            ${s.description ? `<div class="item-body">${escapeHtml(s.description)}</div>` : ''}
          </div>
          ${s.url ? `
            <a href="${escapeHtml(s.url)}" target="_blank" rel="noopener noreferrer" class="item-link-btn">
              <span>האזנה / צפייה בשיעור</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>
            </a>
          ` : ''}
        </div>
      `).join('')}
    </div>
  `;
}

function renderArticles() {
  const container = document.getElementById('articles-container');
  if (!container) return;

  const articles = currentContent.articles || [];
  if (articles.length === 0) {
    container.innerHTML = getEmptyStateHtml('מאמרים');
    return;
  }

  container.innerHTML = `
    <div class="items-grid">
      ${articles.map(a => `
        <div class="content-item-card">
          <div>
            <span class="item-category">מאמר עיון</span>
            <div class="item-title">${escapeHtml(a.title)}</div>
            ${a.author ? `<div class="item-author">מאת: ${escapeHtml(a.author)}</div>` : ''}
            ${a.summary ? `<p style="font-weight: 600; color: var(--sapphire-deep); margin-bottom: 8px;">${escapeHtml(a.summary)}</p>` : ''}
            <div class="item-body">${escapeHtml(a.content)}</div>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

function renderShut() {
  const container = document.getElementById('shut-container');
  if (!container) return;

  const shutList = currentContent.shut || [];
  if (shutList.length === 0) {
    container.innerHTML = getEmptyStateHtml('שו"ת');
    return;
  }

  container.innerHTML = `
    <div class="items-grid">
      ${shutList.map(s => `
        <div class="content-item-card">
          <div>
            <span class="item-category">${escapeHtml(s.topic || 'שאלה ותשובה')}</span>
            <div class="item-title">שאלה: ${escapeHtml(s.question)}</div>
            ${s.asker ? `<div class="item-author">השואל: ${escapeHtml(s.asker)}</div>` : ''}
            <div style="background: rgba(240, 246, 255, 0.8); border-right: 3px solid var(--diamond-cyan); padding: 12px 14px; border-radius: var(--radius-sm); margin-top: 10px;">
              <strong style="color: var(--sapphire-deep); display: block; margin-bottom: 4px;">תשובת הרב:</strong>
              <div class="item-body" style="margin-bottom: 0;">${escapeHtml(s.answer)}</div>
            </div>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

// ================== טופס שאל את הרב ==================
function handleAskRabbiSubmit(event) {
  event.preventDefault();
  const form = event.target;
  const submitBtn = document.getElementById('btn-submit-form');
  const feedback = document.getElementById('form-feedback');

  const name = document.getElementById('sender-name').value.trim();
  const email = document.getElementById('sender-email').value.trim();
  const subjectCat = document.getElementById('question-subject').value;
  const message = document.getElementById('question-message').value.trim();

  submitBtn.disabled = true;
  submitBtn.innerText = 'שולח...';
  feedback.className = 'form-status-msg';
  feedback.style.display = 'none';

  const endpoint = 'https://formsubmit.co/ajax/ruach.hamishkan310@gmail.com';

  fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    },
    body: JSON.stringify({
      name: name,
      email: email,
      subject: `שאלה מאתר רוח המשכן - ${subjectCat}: ${name}`,
      category: subjectCat,
      message: message,
      _subject: `שאלה חדשה מאתר רוח המשכן - ${subjectCat}`
    })
  })
  .then(response => response.json())
  .then(data => {
    submitBtn.disabled = false;
    submitBtn.innerHTML = `<span>שליחת השאלה לרב</span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>`;
    feedback.className = 'form-status-msg success';
    feedback.textContent = 'שאלתכם נשלחה בהצלחה לרב! מענה יישלח לכתובת המייל שציינתם בהקדם בע"ה.';
    form.reset();
  })
  .catch(err => {
    submitBtn.disabled = false;
    submitBtn.innerHTML = `<span>שליחת השאלה לרב</span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>`;
    feedback.className = 'form-status-msg error';
    feedback.innerHTML = 'השליחה הישירה נתקלה בקושי רשת. <br>אנא השתמשו בכפתור <strong>"שליחה ישירה במייל (mailto)"</strong> או שלחו ישירות לכתובת ruach.hamishkan310@gmail.com';
  });
}

function sendViaMailto() {
  const name = document.getElementById('sender-name').value.trim() || 'פלוני';
  const email = document.getElementById('sender-email').value.trim() || '';
  const subjectCat = document.getElementById('question-subject').value;
  const message = document.getElementById('question-message').value.trim();

  const subject = encodeURIComponent(`שאלה לרב מאתר רוח המשכן - [${subjectCat}] מאת ${name}`);
  const body = encodeURIComponent(
    `לכבוד הרב שליט"א,\n\nשם השואל: ${name}\nמייל למענה: ${email}\nנושא: ${subjectCat}\n\nתוכן השאלה:\n${message}\n\nנשלח דרך אתר להנחיל אוהבי יש - רוח המשכן`
  );

  window.location.href = `mailto:ruach.hamishkan310@gmail.com?subject=${subject}&body=${body}`;
}

// ================== מודאל אימות סיסמה ומערכת ניהול ==================
let isAdminAuthenticated = false;

function openAdminModal() {
  if (isAdminAuthenticated || sessionStorage.getItem('admin_auth_1981') === 'true') {
    isAdminAuthenticated = true;
    showAdminPanel();
  } else {
    document.getElementById('admin-pass-input').value = '';
    document.getElementById('password-error-msg').style.display = 'none';
    document.getElementById('password-modal').classList.add('open');
    setTimeout(() => document.getElementById('admin-pass-input').focus(), 100);
  }
}

function closePasswordModal() {
  document.getElementById('password-modal').classList.remove('open');
}

function handlePasswordSubmit(e) {
  e.preventDefault();
  const pass = document.getElementById('admin-pass-input').value;
  if (pass === '1981') {
    isAdminAuthenticated = true;
    sessionStorage.setItem('admin_auth_1981', 'true');
    closePasswordModal();
    showAdminPanel();
  } else {
    document.getElementById('password-error-msg').style.display = 'block';
  }
}

function showAdminPanel() {
  document.getElementById('admin-panel-modal').classList.add('open');
  renderAdminLists();
}

function closeAdminPanelModal() {
  document.getElementById('admin-panel-modal').classList.remove('open');
}

function switchAdminTab(secId) {
  document.querySelectorAll('.admin-section').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.admin-nav-btn').forEach(btn => btn.classList.remove('active'));

  const sec = document.getElementById('admin-sec-' + secId);
  if (sec) sec.classList.add('active');

  const btnMap = { 'articles': 0, 'books': 1, 'shiurim': 2, 'shut': 3, 'quotes': 4 };
  const btns = document.querySelectorAll('.admin-nav-btn');
  if (btnMap[secId] !== undefined && btns[btnMap[secId]]) {
    btns[btnMap[secId]].classList.add('active');
  }
}

function handleAdminAddArticle(e) {
  e.preventDefault();
  const title = document.getElementById('adm-art-title').value.trim();
  const author = document.getElementById('adm-art-author').value.trim();
  const summary = document.getElementById('adm-art-summary').value.trim();
  const content = document.getElementById('adm-art-content').value.trim();

  if (!title || !content) return;

  currentContent.articles.push({ id: Date.now(), title, author, summary, content });
  saveToStorage();
  renderAllSections();
  renderAdminLists();
  e.target.reset();
  alert('המאמר נוסף בהצלחה!');
}

function handleAdminAddBook(e) {
  e.preventDefault();
  const title = document.getElementById('adm-book-title').value.trim();
  const author = document.getElementById('adm-book-author').value.trim();
  const desc = document.getElementById('adm-book-desc').value.trim();
  const link = document.getElementById('adm-book-link').value.trim();

  if (!title) return;

  currentContent.books.push({ id: Date.now(), title, author, description: desc, link });
  saveToStorage();
  renderAllSections();
  renderAdminLists();
  e.target.reset();
  alert('הספר נוסף בהצלחה לספרייה!');
}

function handleAdminAddShiur(e) {
  e.preventDefault();
  const title = document.getElementById('adm-shiur-title').value.trim();
  const speaker = document.getElementById('adm-shiur-speaker').value.trim();
  const type = document.getElementById('adm-shiur-type').value;
  const url = document.getElementById('adm-shiur-url').value.trim();
  const desc = document.getElementById('adm-shiur-desc').value.trim();

  if (!title) return;

  currentContent.shiurim.push({ id: Date.now(), title, speaker, type, url, description: desc });
  saveToStorage();
  renderAllSections();
  renderAdminLists();
  e.target.reset();
  alert('השיעור נוסף בהצלחה!');
}

function handleAdminAddShut(e) {
  e.preventDefault();
  const topic = document.getElementById('adm-shut-topic').value.trim();
  const asker = document.getElementById('adm-shut-asker').value.trim();
  const question = document.getElementById('adm-shut-question').value.trim();
  const answer = document.getElementById('adm-shut-answer').value.trim();

  if (!question || !answer) return;

  currentContent.shut.push({ id: Date.now(), topic, asker, question, answer });
  saveToStorage();
  renderAllSections();
  renderAdminLists();
  e.target.reset();
  alert('השו"ת נוסף בהצלחה למאגר!');
}

function handleAdminAddQuote(e) {
  e.preventDefault();
  const text = document.getElementById('adm-quote-text').value.trim();
  const source = document.getElementById('adm-quote-source').value.trim();

  if (!text || !source) return;

  currentContent.quotes.push({ id: Date.now(), text, source });
  saveToStorage();
  renderAllSections();
  renderAdminLists();
  e.target.reset();
  alert('הפתגם נוסף בהצלחה לדף הבית!');
}

function deleteItem(collectionName, id) {
  if (!confirm('האם אתם בטוחים שברצונכם למחוק פריט זה?')) return;
  currentContent[collectionName] = currentContent[collectionName].filter(item => item.id !== id);
  saveToStorage();
  renderAllSections();
  renderAdminLists();
}

function renderAdminLists() {
  const artList = document.getElementById('admin-articles-list');
  artList.innerHTML = currentContent.articles.length === 0 ? '<p style="color: var(--text-light); font-size: 0.9rem;">אין מאמרים כעת.</p>' :
    currentContent.articles.map(a => `
      <div class="admin-list-item">
        <div>
          <div class="admin-list-item-title">${escapeHtml(a.title)}</div>
          <div class="admin-list-item-sub">${escapeHtml(a.author || 'ללא מחבר')}</div>
        </div>
        <button class="btn-delete-item" onclick="deleteItem('articles', ${a.id})">מחק</button>
      </div>
    `).join('');

  const bookList = document.getElementById('admin-books-list');
  bookList.innerHTML = currentContent.books.length === 0 ? '<p style="color: var(--text-light); font-size: 0.9rem;">אין ספרים כעת.</p>' :
    currentContent.books.map(b => `
      <div class="admin-list-item">
        <div>
          <div class="admin-list-item-title">${escapeHtml(b.title)}</div>
          <div class="admin-list-item-sub">${escapeHtml(b.author || 'ללא מחבר')}</div>
        </div>
        <button class="btn-delete-item" onclick="deleteItem('books', ${b.id})">מחק</button>
      </div>
    `).join('');

  const shiurList = document.getElementById('admin-shiurim-list');
  shiurList.innerHTML = currentContent.shiurim.length === 0 ? '<p style="color: var(--text-light); font-size: 0.9rem;">אין שיעורים כעת.</p>' :
    currentContent.shiurim.map(s => `
      <div class="admin-list-item">
        <div>
          <div class="admin-list-item-title">${escapeHtml(s.title)}</div>
          <div class="admin-list-item-sub">${escapeHtml(s.speaker || '')} [${escapeHtml(s.type || '')}]</div>
        </div>
        <button class="btn-delete-item" onclick="deleteItem('shiurim', ${s.id})">מחק</button>
      </div>
    `).join('');

  const shutList = document.getElementById('admin-shut-list');
  shutList.innerHTML = currentContent.shut.length === 0 ? '<p style="color: var(--text-light); font-size: 0.9rem;">אין שו"ת כעת.</p>' :
    currentContent.shut.map(s => `
      <div class="admin-list-item">
        <div>
          <div class="admin-list-item-title">${escapeHtml(s.topic || 'שאלה')}: ${escapeHtml(s.question.substring(0, 40))}...</div>
          <div class="admin-list-item-sub">שואל: ${escapeHtml(s.asker || 'אנונימי')}</div>
        </div>
        <button class="btn-delete-item" onclick="deleteItem('shut', ${s.id})">מחק</button>
      </div>
    `).join('');

  const quoteList = document.getElementById('admin-quotes-list');
  quoteList.innerHTML = currentContent.quotes.length === 0 ? '<p style="color: var(--text-light); font-size: 0.9rem;">אין פתגמים כעת.</p>' :
    currentContent.quotes.map(q => `
      <div class="admin-list-item">
        <div>
          <div class="admin-list-item-title">"${escapeHtml(q.text)}"</div>
          <div class="admin-list-item-sub">${escapeHtml(q.source)}</div>
        </div>
        <button class="btn-delete-item" onclick="deleteItem('quotes', ${q.id})">מחק</button>
      </div>
    `).join('');
}

function downloadUpdatedContentJs() {
  const fileHeader = `// קובץ נתוני האתר - להנחיל אוהבי יש - רוח המשכן\n// קובץ זה נוצר אוטומטית ממערכת ניהול האתר בתאריך ${new Date().toLocaleString('he-IL')}\n\n`;
  const fileData = `window.siteContent = ${JSON.stringify(currentContent, null, 2)};\n`;
  const fullText = fileHeader + fileData;

  const blob = new Blob([fullText], { type: 'text/javascript;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'content.js';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  alert('קובץ content.js החדש הורד בהצלחה!\nשמרו אותו בתיקיית האתר שלכם במקום הקובץ הקיים כדי שכל השינויים יישמרו לצמיתות.');
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/* ==========================================================================
   שעון קוקייה מסורתי, צליל קוקייה דו-צלילי ותזכורות שעון + לוח שנה
   ========================================================================== */
let galAudioCtx = null;
let galIsMuted = false;
let galTimeOffsetMs = 0;
let galReminders = JSON.parse(localStorage.getItem('ruach_galactic_reminders') || '{}');
let clockReminders = JSON.parse(localStorage.getItem('ruach_clock_reminders_v1') || '[]');
let galSelectedDateKey = '';
let galCalendarMode = 'hebrew';
let galViewDate = new Date();
let cuckooDoorTimer = null;
let lastTriggeredClockReminderKey = '';
let lastWatchGregKey = '';
let lastWatchAfterSunset = null;

// צליל קוקייה מסורתי (חלילי עץ חם בדו-צליל: E5 -> C#5 עם תהודה עדינה)
function playTraditionalCuckooPipe(freq, duration, startTime) {
  if (!galAudioCtx) return;

  // אוסילטור ראשי (גל סינוס חם כחליל עץ)
  const oscMain = galAudioCtx.createOscillator();
  const gainMain = galAudioCtx.createGain();
  oscMain.type = 'sine';
  oscMain.frequency.setValueAtTime(freq * 0.95, startTime);
  oscMain.frequency.exponentialRampToValueAtTime(freq, startTime + 0.025);
  oscMain.frequency.setValueAtTime(freq, startTime + duration * 0.72);
  oscMain.frequency.exponentialRampToValueAtTime(freq * 0.97, startTime + duration);

  // הרמוניה שנייה עדינה לקבלת צבע עץ טבעי של משרוקית קוקייה
  const oscBody = galAudioCtx.createOscillator();
  const gainBody = galAudioCtx.createGain();
  oscBody.type = 'triangle';
  oscBody.frequency.setValueAtTime(freq, startTime);

  // מסנן חמימות (Lowpass)
  const filter = galAudioCtx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1650, startTime);

  // מעטפת נשיפת מפוח
  gainMain.gain.setValueAtTime(0.0001, startTime);
  gainMain.gain.linearRampToValueAtTime(0.28, startTime + 0.022);
  gainMain.gain.setValueAtTime(0.25, startTime + duration * 0.65);
  gainMain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  gainBody.gain.setValueAtTime(0.0001, startTime);
  gainBody.gain.linearRampToValueAtTime(0.055, startTime + 0.025);
  gainBody.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  oscMain.connect(filter);
  oscBody.connect(gainBody);
  gainBody.connect(filter);
  filter.connect(gainMain);
  gainMain.connect(galAudioCtx.destination);

  oscMain.start(startTime);
  oscBody.start(startTime);
  oscMain.stop(startTime + duration + 0.02);
  oscBody.stop(startTime + duration + 0.02);

  // הד חדר עץ קצר ועדין
  const echoGain = galAudioCtx.createGain();
  echoGain.gain.setValueAtTime(0.06, startTime + 0.085);
  echoGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration + 0.14);
  filter.connect(echoGain);
  echoGain.connect(galAudioCtx.destination);
}

function playGalCuckooSound(count = 1) {
  if (galIsMuted) return;
  try {
    if (!galAudioCtx) galAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (galAudioCtx.state === 'suspended') galAudioCtx.resume();

    const baseTime = galAudioCtx.currentTime + 0.04;
    for (let i = 0; i < count; i++) {
      const cycleStart = baseTime + i * 0.72;
      // "קו" (צליל גבוה קצר - E5 ~ 659.25Hz)
      playTraditionalCuckooPipe(659.25, 0.15, cycleStart);
      // "קו" (טרצה קטנה יורדת חמה - C#5 ~ 554.37Hz)
      playTraditionalCuckooPipe(554.37, 0.25, cycleStart + 0.21);
    }
  } catch (e) {}
}

function openCuckooDoors(durationMs = 2000) {
  const doors = document.getElementById('cuckooDoors');
  if (!doors) return;
  doors.classList.add('open');
  if (cuckooDoorTimer) clearTimeout(cuckooDoorTimer);
  cuckooDoorTimer = setTimeout(() => {
    doors.classList.remove('open');
  }, durationMs);
}

function triggerCuckoo() {
  const now = getEffectiveNow();
  const wp = getJerusalemWallParts(now);
  let hCount = wp.hour % 12;
  if (hCount === 0) hCount = 12;
  const chimes = Math.min(hCount, 4);
  openCuckooDoors(Math.max(1900, chimes * 750));
  playGalCuckooSound(chimes);
}

// ================== הגדרות שעון + תזכורות שעה ==================
function switchClockModalTab(tabName) {
  const secSettings = document.getElementById('clockModalSecSettings');
  const secReminders = document.getElementById('clockModalSecReminders');
  const tabSettings = document.getElementById('clockTabSettings');
  const tabReminders = document.getElementById('clockTabReminders');
  if (!secSettings || !secReminders) return;

  const isReminders = tabName === 'reminders';
  secSettings.style.display = isReminders ? 'none' : 'block';
  secReminders.style.display = isReminders ? 'block' : 'none';
  if (tabSettings) tabSettings.classList.toggle('active', !isReminders);
  if (tabReminders) tabReminders.classList.toggle('active', isReminders);

  if (isReminders) {
    renderClockRemindersList();
  }
}

function openClockSettings(e, initialTab = 'settings') {
  if (e) e.stopPropagation();
  const now = getEffectiveNow();
  const wp = getJerusalemWallParts(now);
  const hourInput = document.getElementById('galSetHour');
  const minInput = document.getElementById('galSetMin');
  const remTimeInput = document.getElementById('clockReminderTime');
  const modal = document.getElementById('galacticSettingsModal');

  if (hourInput) hourInput.value = wp.hour;
  if (minInput) minInput.value = wp.minute;
  if (remTimeInput && !remTimeInput.value) {
    remTimeInput.value = `${String(wp.hour).padStart(2, '0')}:${String(wp.minute).padStart(2, '0')}`;
  }

  switchClockModalTab(initialTab);
  renderClockRemindersList();
  if (modal) modal.classList.add('active');
}

function closeGalClockSettings() {
  const modal = document.getElementById('galacticSettingsModal');
  if (modal) modal.classList.remove('active');
}

function syncAtomicClock() {
  galTimeOffsetMs = 0;
  updateGalClock();
  initDates();
  alert('השעון סונכרן בהצלחה!');
  closeGalClockSettings();
}

function applyGalManualTime() {
  const h = parseInt(document.getElementById('galSetHour').value, 10);
  const m = parseInt(document.getElementById('galSetMin').value, 10);
  if (!isNaN(h) && !isNaN(m) && h >= 0 && h < 24 && m >= 0 && m < 60) {
    const now = new Date();
    const target = new Date();
    target.setHours(h, m, 0, 0);
    galTimeOffsetMs = target.getTime() - now.getTime();
    updateGalClock();
    initDates();
    alert('השעון עודכן בהצלחה!');
    closeGalClockSettings();
  }
}

function toggleGalMute() {
  galIsMuted = !galIsMuted;
  const btn = document.getElementById('galMuteBtn');
  if (btn) {
    btn.textContent = galIsMuted ? 'השתק צלצול: מושתק' : 'השתק צלצול: פעיל';
    btn.style.background = galIsMuted ? 'rgba(100,100,100,0.6)' : 'rgba(220,38,38,0.6)';
  }
}

function saveClockReminders() {
  localStorage.setItem('ruach_clock_reminders_v1', JSON.stringify(clockReminders));
  updateAlarmBellBadge();
}

function updateAlarmBellBadge() {
  const btn = document.getElementById('cuckooAlarmBtn');
  if (!btn) return;
  const hasAny = clockReminders.length > 0;
  btn.classList.toggle('has-active-alarms', hasAny);
  btn.title = hasAny ? `תזכורות שעון (${clockReminders.length} פעילות)` : 'הגדרת תזכורות לשעון';
}

function addClockReminder() {
  const timeInput = document.getElementById('clockReminderTime');
  const textInput = document.getElementById('clockReminderText');
  const timeVal = (timeInput?.value || '').trim();
  const textVal = (textInput?.value || '').trim();

  if (!timeVal || !/^\d{2}:\d{2}$/.test(timeVal)) {
    alert('אנא בחר שעה תקינה לתזכורת.');
    return;
  }
  if (!textVal) {
    alert('אנא הזן טקסט לתזכורת.');
    return;
  }

  clockReminders.push({
    id: Date.now(),
    time: timeVal,
    text: textVal
  });
  clockReminders.sort((a, b) => a.time.localeCompare(b.time));
  saveClockReminders();
  if (textInput) textInput.value = '';
  renderClockRemindersList();
}

function deleteClockReminder(id) {
  clockReminders = clockReminders.filter(r => r.id !== id);
  saveClockReminders();
  renderClockRemindersList();
}

function renderClockRemindersList() {
  const container = document.getElementById('clockRemindersListContainer');
  if (!container) return;
  if (clockReminders.length === 0) {
    container.innerHTML = '<div style="font-size:0.8rem; color:#94a3b8; text-align:center; padding:8px;">אין תזכורות שעון מוגדרות כעת</div>';
    return;
  }
  container.innerHTML = clockReminders.map(r => `
    <div class="reminder-item">
      <div>
        <strong style="color:#fde047; margin-left:6px;" dir="ltr">${escapeHtml(r.time)}</strong>
        <span>${escapeHtml(r.text)}</span>
      </div>
      <span onclick="deleteClockReminder(${r.id})" style="cursor:pointer; color:#ef4444; font-weight:bold; font-size:1.1rem;" title="מחק">&times;</span>
    </div>
  `).join('');
}

function showClockReminderAlert(timeStr, messages) {
  const modal = document.getElementById('clockReminderAlertModal');
  const timeEl = document.getElementById('clockReminderAlertTime');
  const textEl = document.getElementById('clockReminderAlertText');
  if (timeEl) timeEl.textContent = timeStr;
  if (textEl) textEl.innerHTML = messages.map(m => `<div>• ${escapeHtml(m)}</div>`).join('');
  if (modal) modal.classList.add('active');
}

function closeClockReminderAlert() {
  const modal = document.getElementById('clockReminderAlertModal');
  if (modal) modal.classList.remove('active');
}

function checkClockReminders(wp) {
  if (!clockReminders || clockReminders.length === 0) return;
  const hhmm = `${String(wp.hour).padStart(2, '0')}:${String(wp.minute).padStart(2, '0')}`;
  const minuteKey = `${wp.year}-${wp.month}-${wp.day} ${hhmm}`;
  if (lastTriggeredClockReminderKey === minuteKey) return;

  const matching = clockReminders.filter(r => r.time === hhmm);
  if (matching.length > 0) {
    lastTriggeredClockReminderKey = minuteKey;
    openCuckooDoors(3200);
    playGalCuckooSound(3);
    showClockReminderAlert(hhmm, matching.map(m => m.text));
  }
}

let lastGalMinute = -1;
function updateGalClock() {
  const now = getEffectiveNow();
  const wp = getJerusalemWallParts(now);
  const h = wp.hour;
  const m = wp.minute;
  const s = wp.second;
  
  const digitalTimeEl = document.getElementById('digitalTime');
  if (digitalTimeEl) {
    digitalTimeEl.textContent = [
      String(h).padStart(2, '0'),
      String(m).padStart(2, '0'),
      String(s).padStart(2, '0')
    ].join(':');
  }
  
  const sDeg = (s / 60) * 360;
  const mDeg = ((m + s / 60) / 60) * 360;
  const hDeg = (((h % 12) + m / 60) / 12) * 360;
  
  const hEl = document.getElementById('hourHand');
  const mEl = document.getElementById('minuteHand');
  const sEl = document.getElementById('secondHand');

  [hEl, mEl, sEl].forEach((el, idx) => {
    if (!el) return;
    const deg = idx === 0 ? hDeg : idx === 1 ? mDeg : sDeg;
    el.style.transform = `rotate(${deg}deg)`;
    el.style.pointerEvents = 'auto';
    el.style.cursor = 'pointer';
    if (!el.dataset.bound) {
      el.addEventListener('click', (ev) => openClockSettings(ev, 'settings'));
      el.dataset.bound = 'true';
    }
  });
  
  if (m === 0 && s === 0 && lastGalMinute !== 0) {
    triggerCuckoo();
  }
  lastGalMinute = m;

  // בדיקת תזכורות שעון
  checkClockReminders(wp);

  // בדיקת מעבר חצות לועזי (00:00) או שקיעה עברית לעדכון אוטומטי חי
  const gregKey = `${wp.year}-${wp.month}-${wp.day}`;
  const afterSunsetNow = isAfterJerusalemSunset(now);
  if (lastWatchGregKey !== '' && (lastWatchGregKey !== gregKey || lastWatchAfterSunset !== afterSunsetNow)) {
    initDates();
    const calModal = document.getElementById('galacticCalendarModal');
    if (calModal && calModal.classList.contains('active')) {
      renderGalCalendar();
    }
  }
  lastWatchGregKey = gregKey;
  lastWatchAfterSunset = afterSunsetNow;
}

function updateClock() {
  updateGalClock();
}

// ================== לוח שנה עברי ולועזי ==================
function formatDateKey(dateObj) {
  return `${dateObj.getFullYear()}-${dateObj.getMonth() + 1}-${dateObj.getDate()}`;
}

function openGregorianCalendar() {
  const gregToday = getGregorianTodayJerusalem();
  galViewDate = new Date(gregToday.getTime());
  galSelectedDateKey = formatDateKey(gregToday);
  switchGalCalendarMode('gregorian');
  openGalacticCalendar();
  selectGalDate(galSelectedDateKey, gregToday);
}

function openHebrewCalendar() {
  const hebToday = getHebrewTodayJerusalem();
  galViewDate = new Date(hebToday.getTime());
  galSelectedDateKey = formatDateKey(hebToday);
  switchGalCalendarMode('hebrew');
  openGalacticCalendar();
  selectGalDate(galSelectedDateKey, hebToday);
}

function openGalacticCalendar() {
  const modal = document.getElementById('galacticCalendarModal');
  if (modal) modal.classList.add('active');
  if (!galSelectedDateKey) {
    const baseToday = galCalendarMode === 'hebrew' ? getHebrewTodayJerusalem() : getGregorianTodayJerusalem();
    selectGalDate(formatDateKey(baseToday), baseToday);
  }
  renderGalCalendar();
}

function closeGalacticCalendar() {
  const modal = document.getElementById('galacticCalendarModal');
  if (modal) modal.classList.remove('active');
}

function switchGalCalendarMode(mode) {
  galCalendarMode = mode;
  const tabHeb = document.getElementById('galTabHebrew');
  const tabGreg = document.getElementById('galTabGregorian');
  if (tabHeb) tabHeb.classList.toggle('active', mode === 'hebrew');
  if (tabGreg) tabGreg.classList.toggle('active', mode === 'gregorian');
  renderGalCalendar();
}

function getFirstDayOfHebrewMonth(date) {
  const parts = getHebrewDateParts(date);
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate() - (parts.day - 1), 12, 0, 0);
  let guard = 0;
  while (getHebrewDateParts(d).day !== 1 && guard < 35) {
    if (getHebrewDateParts(d).day > 15) {
      d.setDate(d.getDate() + 1);
    } else {
      d.setDate(d.getDate() - 1);
    }
    guard++;
  }
  return d;
}

function changeGalMonth(dir) {
  if (galCalendarMode === 'hebrew') {
    const firstDay = getFirstDayOfHebrewMonth(galViewDate);
    if (dir > 0) {
      firstDay.setDate(firstDay.getDate() + 32);
    } else {
      firstDay.setDate(firstDay.getDate() - 15);
    }
    galViewDate = getFirstDayOfHebrewMonth(firstDay);
  } else {
    galViewDate = new Date(galViewDate.getFullYear(), galViewDate.getMonth() + dir, 1, 12, 0, 0);
  }
  renderGalCalendar();
}

function renderGalCalendar() {
  const grid = document.getElementById('galCalendarGrid');
  const title = document.getElementById('galCalTitle');
  const ruleNote = document.getElementById('calDayRuleNote');
  if (!grid || !title) return;
  grid.innerHTML = '';
  
  const weekdays = ["א'", "ב'", "ג'", "ד'", "ה'", "ו'", "שבת"];
  weekdays.forEach(w => {
    const div = document.createElement('div');
    div.className = 'calendar-weekday';
    div.textContent = w;
    grid.appendChild(div);
  });

  if (galCalendarMode === 'hebrew') {
    if (ruleNote) ruleNote.textContent = 'התאריך העברי מתחלף בזמן השקיעה (ירושלים)';
    const hebrewTodayKey = formatDateKey(getHebrewTodayJerusalem());
    const firstOfHeb = getFirstDayOfHebrewMonth(galViewDate);
    const firstParts = getHebrewDateParts(firstOfHeb);
    const targetMonth = firstParts.monthName;
    const monthNumStr = firstParts.monthNumber ? ` (${firstParts.monthNumber})` : '';
    title.textContent = `${targetMonth}${monthNumStr} ${hebrewYearLetters(firstParts.year)}`;

    const startWeekday = firstOfHeb.getDay();
    for (let i = 0; i < startWeekday; i++) {
      const emptyDiv = document.createElement('div');
      emptyDiv.className = 'calendar-day empty';
      grid.appendChild(emptyDiv);
    }

    const cursor = new Date(firstOfHeb.getTime());
    for (let i = 0; i < 31; i++) {
      const parts = getHebrewDateParts(cursor);
      if (i > 0 && parts.monthName !== targetMonth) break;

      const curr = new Date(cursor.getTime());
      const dayDiv = document.createElement('div');
      dayDiv.className = 'calendar-day';

      const dateKey = formatDateKey(curr);
      if (dateKey === hebrewTodayKey) dayDiv.classList.add('today');
      if (galSelectedDateKey === dateKey) dayDiv.classList.add('selected-day');
      if (galReminders[dateKey] && galReminders[dateKey].length > 0) {
        dayDiv.classList.add('has-reminder');
      }

      dayDiv.innerHTML = `<span>${hebrewDayLetters(parts.day, false)}</span><span class="cal-sub-num">${curr.getDate()}/${curr.getMonth() + 1}</span>`;
      dayDiv.onclick = () => selectGalDate(dateKey, curr);
      grid.appendChild(dayDiv);

      cursor.setDate(cursor.getDate() + 1);
    }
  } else {
    if (ruleNote) ruleNote.textContent = 'התאריך הלועזי מתחלף בדיוק בחצות (00:00)';
    const gregTodayKey = formatDateKey(getGregorianTodayJerusalem());
    const year = galViewDate.getFullYear();
    const month = galViewDate.getMonth();
    const firstDay = new Date(year, month, 1, 12, 0, 0).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const monthNames = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];

    title.textContent = `${monthNames[month]} (${month + 1}) ${year}`;

    for (let i = 0; i < firstDay; i++) {
      const emptyDiv = document.createElement('div');
      emptyDiv.className = 'calendar-day empty';
      grid.appendChild(emptyDiv);
    }

    for (let d = 1; d <= totalDays; d++) {
      const curr = makeCivilNoonDate(year, month + 1, d);
      const hebParts = getHebrewDateParts(curr);
      const dayDiv = document.createElement('div');
      dayDiv.className = 'calendar-day';

      const dateKey = formatDateKey(curr);
      if (dateKey === gregTodayKey) dayDiv.classList.add('today');
      if (galSelectedDateKey === dateKey) dayDiv.classList.add('selected-day');
      if (galReminders[dateKey] && galReminders[dateKey].length > 0) {
        dayDiv.classList.add('has-reminder');
      }

      dayDiv.innerHTML = `<span>${d}</span><span class="cal-sub-num">${hebrewDayLetters(hebParts.day, false)}</span>`;
      dayDiv.onclick = () => selectGalDate(dateKey, curr);
      grid.appendChild(dayDiv);
    }
  }
}

function selectGalDate(dateKey, dateObj) {
  galSelectedDateKey = dateKey;
  const hebParts = getHebrewDateParts(dateObj);
  const titleEl = document.getElementById('selectedDateReminderTitle');
  if (titleEl) {
    const hebMonthNumStr = hebParts.monthNumber ? ` (${hebParts.monthNumber})` : '';
    titleEl.textContent = `תזכורות ליום ${hebrewDayLetters(hebParts.day)} ב${hebParts.monthName}${hebMonthNumStr} (${dateObj.toLocaleDateString('he-IL')}):`;
  }
  renderGalCalendar();
  renderReminders();
}

function renderReminders() {
  const container = document.getElementById('remindersListContainer');
  if (!container) return;
  if (!galSelectedDateKey) {
    container.innerHTML = '<div style="font-size:0.8rem; color:#94a3b8;">בחר יום בלוח השנה</div>';
    return;
  }
  const list = galReminders[galSelectedDateKey] || [];
  container.innerHTML = list.length === 0 ? '<div style="font-size:0.8rem; color:#94a3b8;">אין תזכורות ליום זה</div>' :
    list.map((rem, idx) => `
      <div class="reminder-item">
        <span>${escapeHtml(rem)}</span>
        <span onclick="deleteReminder(${idx})" style="cursor:pointer; color:#ef4444; font-weight:bold;">&times;</span>
      </div>
    `).join('');
}

function addReminder() {
  if (!galSelectedDateKey) {
    alert('אנא בחר תחילה יום בלוח השנה!');
    return;
  }
  const input = document.getElementById('reminderTextInput');
  const val = input.value.trim();
  if (!val) return;
  
  if (!galReminders[galSelectedDateKey]) galReminders[galSelectedDateKey] = [];
  galReminders[galSelectedDateKey].push(val);
  localStorage.setItem('ruach_galactic_reminders', JSON.stringify(galReminders));
  input.value = '';
  renderGalCalendar();
  renderReminders();
}

function deleteReminder(idx) {
  if (!galSelectedDateKey || !galReminders[galSelectedDateKey]) return;
  galReminders[galSelectedDateKey].splice(idx, 1);
  if (galReminders[galSelectedDateKey].length === 0) delete galReminders[galSelectedDateKey];
  localStorage.setItem('ruach_galactic_reminders', JSON.stringify(galReminders));
  renderGalCalendar();
  renderReminders();
}

// ================== אתחול כללי וחיבור אירועים ==================
function bindClockAndCalendarEvents() {
  const gregBadge = document.getElementById('gregorian-date');
  if (gregBadge && !gregBadge.getAttribute('onclick')) {
    gregBadge.style.cursor = 'pointer';
    gregBadge.addEventListener('click', openGregorianCalendar);
  }

  const hebBadge = document.getElementById('hebrew-date');
  if (hebBadge && !hebBadge.getAttribute('onclick')) {
    hebBadge.style.cursor = 'pointer';
    hebBadge.addEventListener('click', openHebrewCalendar);
  }

  const clockDial = document.querySelector('.clock-dial');
  if (clockDial && !clockDial.getAttribute('onclick')) {
    clockDial.addEventListener('click', (e) => openClockSettings(e, 'settings'));
  }

  const digitalTimeEl = document.getElementById('digitalTime');
  if (digitalTimeEl && !digitalTimeEl.getAttribute('onclick')) {
    digitalTimeEl.addEventListener('click', openGalacticCalendar);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  initDates();
  initContent();
  bindClockAndCalendarEvents();
  updateAlarmBellBadge();
  updateGalClock();
});

setInterval(updateGalClock, 1000);
updateGalClock();