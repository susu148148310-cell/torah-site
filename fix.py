import re

with open("index.html", "r", encoding="utf-8") as f:
    html = f.read()

# 1. הוספת גופנים עבריים מצוירים ומעוצבים (Suez One, Amatic SC)
if "Suez+One" not in html:
    html = html.replace(
        "</head>",
        '<link href="https://fonts.googleapis.com/css2?family=Amatic+SC:wght@700&family=Suez+One&display=swap" rel="stylesheet">\n</head>'
    )

# 2. הסרת כל שארית של שעון הקוקייה הישן או הקיים
html = re.sub(
    r'<div class="cuckoo-clock"[\s\S]*?</div>\s*</div>\s*</div>',
    '',
    html,
    count=1
)

html = re.sub(
    r'<!-- Cuckoo Clock & Calendar Feature Injection -->[\s\S]*$',
    '',
    html
)

new_block = """<!-- Cuckoo Clock & Calendar Feature Injection -->
<style>
.cuckoo-tower {
    position: fixed;
    top: 8px;
    left: 14px;
    width: 66px;
    background:
        repeating-linear-gradient(90deg, rgba(255,255,255,0.04) 0px, rgba(255,255,255,0.04) 2px, transparent 2px, transparent 6px),
        linear-gradient(160deg, #6b3e1e 0%, #42230e 55%, #241105 100%);
    border: 3px ridge #a6703c;
    border-radius: 4px 4px 10px 10px;
    box-shadow: 0 8px 22px rgba(0,0,0,0.7), inset 0 0 12px rgba(0,0,0,0.85);
    color: #f9eccb;
    z-index: 1500;
    text-align: center;
    user-select: none;
    padding: 3px 2px 6px 2px;
}
.cuckoo-roof {
    width: 0;
    height: 0;
    border-left: 39px solid transparent;
    border-right: 39px solid transparent;
    border-bottom: 26px solid #2b1507;
    margin: -29px auto 2px -9px;
    position: relative;
    filter: drop-shadow(0 2px 3px rgba(0,0,0,0.8));
}
.cuckoo-roof::after {
    content: '';
    position: absolute;
    top: 26px;
    left: -39px;
    width: 78px;
    height: 5px;
    background: linear-gradient(to right, #8b5a2b, #e0b07b, #8b5a2b);
    border-radius: 2px;
}
.carved-motto-top {
    font-family: 'Suez One', serif;
    font-size: 10px;
    color: #ffd166;
    text-shadow: 0 1px 2px #000, 0 0 8px rgba(255, 136, 0, 0.85);
    line-height: 1.1;
    margin-top: 2px;
}
.carved-flames {
    width: 56px;
    height: 14px;
    margin: 1px auto;
    display: block;
}
.cuckoo-doors-container {
    width: 32px;
    height: 28px;
    margin: 2px auto 4px auto;
    position: relative;
    perspective: 220px;
    cursor: pointer;
    background: #120802;
    border: 1.5px solid #d4af37;
    border-radius: 16px 16px 3px 3px;
    box-shadow: inset 0 2px 6px #000;
    overflow: visible;
}
.cuckoo-shutter {
    position: absolute;
    top: 0;
    width: 15px;
    height: 26px;
    background: linear-gradient(135deg, #7c4925, #42230e);
    border: 1px solid #b58456;
    transition: transform 0.35s ease-in-out;
    z-index: 3;
}
.cuckoo-shutter.left { left: 0; transform-origin: left center; border-radius: 14px 0 0 0; }
.cuckoo-shutter.right { right: 0; transform-origin: right center; border-radius: 0 14px 0 0; }
.cuckoo-doors-container.open .cuckoo-shutter.left { transform: rotateY(-125deg); }
.cuckoo-doors-container.open .cuckoo-shutter.right { transform: rotateY(125deg); }
.cuckoo-bird-img {
    position: absolute;
    bottom: 2px;
    left: 50%;
    transform: translateX(-50%) scale(0.2);
    font-size: 18px;
    opacity: 0;
    transition: all 0.35s cubic-bezier(0.175, 0.885, 0.32, 1.275);
    z-index: 5;
    filter: drop-shadow(0 2px 4px rgba(0,0,0,0.8));
}
.cuckoo-doors-container.open .cuckoo-bird-img {
    transform: translateX(-50%) translateY(-4px) scale(1.35);
    opacity: 1;
}
.clock-dial {
    width: 44px;
    height: 44px;
    background: radial-gradient(circle, #fffdf7 60%, #e6d5b8 100%);
    border: 2.5px solid #c59b27;
    border-radius: 50%;
    margin: 2px auto 4px auto;
    position: relative;
    box-shadow: 0 2px 5px rgba(0,0,0,0.6), inset 0 1px 3px rgba(0,0,0,0.4);
    cursor: pointer;
}
.clock-hand {
    position: absolute;
    bottom: 50%;
    left: 50%;
    transform-origin: bottom center;
    border-radius: 2px;
}
.hour-hand { width: 2.5px; height: 11px; background: #1a0f05; margin-left: -1.25px; }
.minute-hand { width: 2px; height: 16px; background: #3b2313; margin-left: -1px; }
.second-hand { width: 1px; height: 18px; background: #c1121f; margin-left: -0.5px; }
.clock-center {
    position: absolute;
    top: 50%;
    left: 50%;
    width: 4px;
    height: 4px;
    background: #b8860b;
    border-radius: 50%;
    transform: translate(-50%, -50%);
}
.digital-time {
    font-size: 9px;
    font-weight: bold;
    color: #ffe8a3;
    background: rgba(0,0,0,0.5);
    border-radius: 3px;
    padding: 1px 2px;
    margin: 2px 4px;
}
.carved-motto-bottom {
    font-family: 'Amatic SC', cursive;
    font-size: 13px;
    font-weight: 700;
    color: #ffe082;
    text-shadow: 0 1px 2px #000;
    line-height: 1.05;
    margin-top: 2px;
}
.pendulum-wrap {
    position: absolute;
    bottom: -22px;
    left: 50%;
    transform: translateX(-50%);
    width: 16px;
    height: 22px;
    pointer-events: none;
}
.pendulum-rod {
    width: 1.5px;
    height: 16px;
    background: #d4af37;
    margin: 0 auto;
    transform-origin: top center;
    animation: swingCuckoo 1s ease-in-out infinite alternate;
}
.pendulum-bob {
    width: 9px;
    height: 9px;
    background: radial-gradient(circle, #ffe066, #b8860b);
    border: 1px solid #5c3a21;
    border-radius: 50%;
    margin: -1px auto 0 -3.75px;
}
@keyframes swingCuckoo {
    0% { transform: rotate(-20deg); }
    100% { transform: rotate(20deg); }
}

.custom-popup-overlay {
    display: none;
    position: fixed;
    inset: 0;
    background: rgba(7, 11, 28, 0.72);
    backdrop-filter: blur(6px);
    z-index: 2500;
    align-items: center;
    justify-content: center;
}
.custom-popup-overlay.active { display: flex; }

.galactic-calendar-box {
    background:
        radial-gradient(circle at 18% 22%, rgba(56, 189, 248, 0.22) 0%, transparent 42%),
        radial-gradient(circle at 82% 78%, rgba(168, 85, 247, 0.26) 0%, transparent 45%),
        radial-gradient(2px 2px at 40px 60px, #ffffff, rgba(0,0,0,0)),
        radial-gradient(1.5px 1.5px at 140px 30px, #e0f2fe, rgba(0,0,0,0)),
        radial-gradient(2px 2px at 260px 90px, #f3e8ff, rgba(0,0,0,0)),
        radial-gradient(1.5px 1.5px at 340px 45px, #fde68a, rgba(0,0,0,0)),
        linear-gradient(145deg, #0b1128 0%, #17153b 50%, #1e1b4b 100%);
    border: 2px solid rgba(147, 197, 253, 0.55);
    box-shadow: 0 0 35px rgba(56, 189, 248, 0.28), inset 0 0 25px rgba(139, 92, 246, 0.22);
    border-radius: 20px;
    padding: 20px;
    width: 94%;
    max-width: 450px;
    color: #f8fafc;
    text-align: center;
    direction: rtl;
}
.cal-tabs { display: flex; gap: 8px; justify-content: center; margin-bottom: 12px; }
.cal-tab {
    padding: 6px 16px;
    border-radius: 20px;
    border: 1px solid rgba(147, 197, 253, 0.45);
    background: rgba(30, 58, 138, 0.35);
    color: #e0f2fe;
    cursor: pointer;
    font-weight: bold;
    transition: all 0.2s;
}
.cal-tab.active {
    background: linear-gradient(135deg, #38bdf8, #818cf8);
    color: #090d16;
    box-shadow: 0 0 12px rgba(56, 189, 248, 0.6);
}
.cal-nav { display: flex; justify-content: space-between; align-items: center; margin: 10px 0; }
.cal-nav button {
    background: rgba(56, 189, 248, 0.2);
    border: 1px solid rgba(147, 197, 253, 0.4);
    border-radius: 50%;
    width: 32px;
    height: 32px;
    cursor: pointer;
    font-weight: bold;
    color: #e0f2fe;
}
.cal-nav button:hover { background: rgba(56, 189, 248, 0.45); }
.calendar-grid {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: 5px;
    margin-top: 8px;
}
.calendar-weekday { font-weight: bold; color: #7dd3fc; font-size: 0.85rem; padding: 4px 0; }
.calendar-day {
    background: rgba(255, 255, 255, 0.08);
    border: 1px solid rgba(199, 210, 254, 0.22);
    border-radius: 10px;
    padding: 5px 2px;
    font-size: 0.8rem;
    cursor: pointer;
    position: relative;
    transition: all 0.2s;
}
.calendar-day:hover {
    background: rgba(56, 189, 248, 0.28);
    border-color: #7dd3fc;
    transform: translateY(-1px);
}
.calendar-day.today {
    background: linear-gradient(135deg, rgba(56, 189, 248, 0.35), rgba(168, 85, 247, 0.35));
    border: 2px solid #fde047;
    box-shadow: 0 0 12px rgba(253, 224, 71, 0.45);
}
.calendar-day.has-reminder::after {
    content: '✨';
    position: absolute;
    top: 1px;
    left: 2px;
    font-size: 9px;
}
.calendar-day.empty { background: transparent; border: none; cursor: default; }

.reminder-panel {
    margin-top: 14px;
    padding: 10px;
    background: rgba(15, 23, 42, 0.65);
    border: 1px solid rgba(147, 197, 253, 0.35);
    border-radius: 12px;
    text-align: right;
}
.reminder-input-row { display: flex; gap: 6px; margin-top: 6px; }
.reminder-input-row input {
    flex: 1;
    padding: 6px 10px;
    border-radius: 8px;
    border: 1px solid rgba(147, 197, 253, 0.5);
    background: rgba(255, 255, 255, 0.12);
    color: #fff;
}
.reminder-input-row button {
    background: linear-gradient(135deg, #38bdf8, #6366f1);
    color: #fff;
    border: none;
    border-radius: 8px;
    padding: 6px 12px;
    cursor: pointer;
    font-weight: bold;
}
.reminder-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    background: rgba(255,255,255,0.08);
    padding: 4px 8px;
    border-radius: 6px;
    margin-top: 5px;
    font-size: 0.85rem;
}
</style>

<div class="cuckoo-tower" id="cuckooTower" title="שעון קוקייה - לחץ על האשנב לקוקייה או על המחוגים לכיוון השעון">
    <div class="cuckoo-roof"></div>
    <div class="carved-motto-top">האש שלי</div>
    <svg class="carved-flames" viewBox="0 0 100 24">
        <path d="M10,22 Q15,6 22,18 Q28,2 35,17 Q42,5 50,18 Q58,2 65,17 Q72,6 78,18 Q85,5 90,22 Z" fill="none" stroke="#ff9f1c" stroke-width="2.5"/>
        <path d="M25,22 Q32,10 40,20 Q50,6 60,20 Q68,10 75,22 Z" fill="#e85d04" opacity="0.65"/>
    </svg>
    <div class="cuckoo-doors-container" id="cuckooDoors" onclick="triggerCuckoo()">
        <div class="cuckoo-shutter left"></div>
        <div class="cuckoo-shutter right"></div>
        <div class="cuckoo-bird-img">🐦</div>
    </div>
    <div class="clock-dial" onclick="openClockSettings(event)" title="לחץ לכיוון השעון">
        <div class="clock-hand hour-hand" id="hourHand"></div>
        <div class="clock-hand minute-hand" id="minuteHand"></div>
        <div class="clock-hand second-hand" id="secondHand"></div>
        <div class="clock-center"></div>
    </div>
    <div class="digital-time" id="digitalTime" onclick="openGalacticCalendar()" title="לחץ לפתיחת לוח שנה">00:00:00</div>
    <div class="carved-motto-bottom">עד ביאת הגואל</div>
    <div class="pendulum-wrap">
        <div class="pendulum-rod">
            <div class="pendulum-bob"></div>
        </div>
    </div>
</div>

<!-- Galactic Calendar Modal -->
<div class="custom-popup-overlay" id="galacticCalendarModal" onclick="if(event.target === this) closeGalacticCalendar();">
    <div class="galactic-calendar-box">
        <div class="cal-tabs">
            <button class="cal-tab active" id="galTabHebrew" onclick="switchGalCalendarMode('hebrew')">לוח עברי</button>
            <button class="cal-tab" id="galTabGregorian" onclick="switchGalCalendarMode('gregorian')">לוח לועזי</button>
        </div>
        <div class="cal-nav">
            <button onclick="changeGalMonth(1)">&gt;</button>
            <span id="galCalTitle" style="font-weight:bold; font-size:0.95rem; color:#e0f2fe;"></span>
            <button onclick="changeGalMonth(-1)">&lt;</button>
        </div>
        <div class="calendar-grid" id="galCalendarGrid"></div>
        <div class="reminder-panel">
            <div style="font-size:0.85rem; font-weight:bold; color:#7dd3fc;" id="selectedDateReminderTitle">תזכורות ליום זה:</div>
            <div class="reminder-input-row">
                <input type="text" id="reminderTextInput" placeholder="הוסף תזכורת קדושה...">
                <button onclick="addReminder()">הוסף</button>
            </div>
            <div id="remindersListContainer" style="max-height:80px; overflow-y:auto; margin-top:6px;"></div>
        </div>
        <button onclick="closeGalacticCalendar()" style="margin-top:12px; background:rgba(255,255,255,0.1); border:1px solid rgba(255,255,255,0.3); color:#fff; padding:4px 14px; border-radius:8px; cursor:pointer;">סגור</button>
    </div>
</div>

<!-- Clock Settings Modal -->
<div class="custom-popup-overlay" id="galacticSettingsModal" onclick="if(event.target === this) closeGalClockSettings();">
    <div class="galactic-calendar-box" style="max-width:320px; text-align:right;" onclick="event.stopPropagation()">
        <h4 style="color:#7dd3fc; margin-bottom:10px; border-bottom:1px solid rgba(255,255,255,0.2); padding-bottom:6px;">הגדרות שעון קוקייה</h4>
        <div style="margin-bottom:10px;">
            <button onclick="syncAtomicClock()" style="width:100%; padding:6px; background:rgba(56,189,248,0.3); border:1px solid #38bdf8; color:#fff; border-radius:6px; cursor:pointer; font-weight:bold;">סנכרן לשעון המדויק</button>
        </div>
        <div style="margin-bottom:10px;">
            <label style="font-size:0.85rem; display:block; margin-bottom:4px;">קבע שעה ידנית (0-23):</label>
            <div style="display:flex; gap:6px;">
                <input type="number" id="galSetHour" min="0" max="23" placeholder="שעה" style="flex:1; padding:4px; border-radius:6px; background:rgba(255,255,255,0.1); border:1px solid #7dd3fc; color:#fff;">
                <input type="number" id="galSetMin" min="0" max="59" placeholder="דקה" style="flex:1; padding:4px; border-radius:6px; background:rgba(255,255,255,0.1); border:1px solid #7dd3fc; color:#fff;">
            </div>
            <button onclick="applyGalManualTime()" style="width:100%; margin-top:6px; padding:6px; background:linear-gradient(135deg,#38bdf8,#6366f1); border:none; color:#fff; border-radius:6px; cursor:pointer; font-weight:bold;">שמור שעה</button>
        </div>
        <div style="margin-bottom:10px;">
            <button id="galMuteBtn" onclick="toggleGalMute()" style="width:100%; padding:6px; background:rgba(220,38,38,0.6); border:1px solid #ef4444; color:#fff; border-radius:6px; cursor:pointer; font-weight:bold;">השתק צלצול: פעיל</button>
        </div>
        <button onclick="closeGalClockSettings()" style="width:100%; padding:6px; background:rgba(255,255,255,0.1); border:1px solid rgba(255,255,255,0.3); color:#fff; border-radius:6px; cursor:pointer;">סגור</button>
    </div>
</div>

<script>
let galAudioCtx = null;
let galIsMuted = false;
let galTimeOffsetMs = 0;
let galReminders = JSON.parse(localStorage.getItem('ruach_galactic_reminders') || '{}');
let galSelectedDateKey = '';
let galCalendarMode = 'hebrew';
let galViewDate = new Date();

function playGalCuckooSound(count = 1) {
    if (galIsMuted) return;
    try {
        if (!galAudioCtx) galAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (galAudioCtx.state === 'suspended') galAudioCtx.resume();
        for (let i = 0; i < count; i++) {
            let delay = i * 0.55;
            playGalTone(660, 0.15, delay);
            playGalTone(523, 0.25, delay + 0.16);
        }
    } catch(e) {}
}

function playGalTone(freq, duration, delay) {
    setTimeout(() => {
        if (!galAudioCtx) return;
        const osc = galAudioCtx.createOscillator();
        const gain = galAudioCtx.createGain();
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.25, galAudioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, galAudioCtx.currentTime + duration);
        osc.connect(gain);
        gain.connect(galAudioCtx.destination);
        osc.start();
        osc.stop(galAudioCtx.currentTime + duration);
    }, delay * 1000);
}

function triggerCuckoo() {
    const doors = document.getElementById('cuckooDoors');
    if (!doors) return;
    doors.classList.add('open');
    const now = new Date(Date.now() + galTimeOffsetMs);
    let hCount = now.getHours() % 12;
    if (hCount === 0) hCount = 12;
    playGalCuckooSound(Math.min(hCount, 6));
    setTimeout(() => { doors.classList.remove('open'); }, 1800);
}

function openClockSettings(e) {
    if(e) e.stopPropagation();
    const now = new Date(Date.now() + galTimeOffsetMs);
    document.getElementById('galSetHour').value = now.getHours();
    document.getElementById('galSetMin').value = now.getMinutes();
    document.getElementById('galacticSettingsModal').classList.add('active');
}
function closeGalClockSettings() {
    document.getElementById('galacticSettingsModal').classList.remove('active');
}
function syncAtomicClock() {
    galTimeOffsetMs = 0;
    alert('השעון סונכרן בהצלחה!');
    closeGalClockSettings();
}
function applyGalManualTime() {
    const h = parseInt(document.getElementById('galSetHour').value);
    const m = parseInt(document.getElementById('galSetMin').value);
    if (!isNaN(h) && !isNaN(m) && h >= 0 && h < 24 && m >= 0 && m < 60) {
        const now = new Date();
        const target = new Date();
        target.setHours(h, m, 0, 0);
        galTimeOffsetMs = target.getTime() - now.getTime();
        alert('השעון עודכן בהצלחה!');
        closeGalClockSettings();
    }
}
function toggleGalMute() {
    galIsMuted = !galIsMuted;
    const btn = document.getElementById('galMuteBtn');
    btn.textContent = galIsMuted ? 'השתק צלצול: מושתק' : 'השתק צלצול: פעיל';
    btn.style.background = galIsMuted ? 'rgba(100,100,100,0.6)' : 'rgba(220,38,38,0.6)';
}

let lastGalMinute = -1;
function updateGalClock() {
    const now = new Date(Date.now() + galTimeOffsetMs);
    const h = now.getHours();
    const m = now.getMinutes();
    const s = now.getSeconds();
    
    document.getElementById('digitalTime').textContent = [
        String(h).padStart(2,'0'), String(m).padStart(2,'0'), String(s).padStart(2,'0')
    ].join(':');
    
    const sDeg = (s / 60) * 360;
    const mDeg = ((m + s/60) / 60) * 360;
    const hDeg = (((h % 12) + m/60) / 12) * 360;
    
    const hEl = document.getElementById('hourHand');
    const mEl = document.getElementById('minuteHand');
    const sEl = document.getElementById('secondHand');
    if(hEl) hEl.style.transform = `rotate(${hDeg}deg)`;
    if(mEl) mEl.style.transform = `rotate(${mDeg}deg)`;
    if(sEl) sEl.style.transform = `rotate(${sDeg}deg)`;
    
    if (m === 0 && s === 0 && lastGalMinute !== 0) {
        triggerCuckoo();
    }
    lastGalMinute = m;
}
setInterval(updateGalClock, 1000);
updateGalClock();

// Galactic Calendar Functions
function openGalacticCalendar() {
    document.getElementById('galacticCalendarModal').classList.add('active');
    renderGalCalendar();
}
function closeGalacticCalendar() {
    document.getElementById('galacticCalendarModal').classList.remove('active');
}
function switchGalCalendarMode(mode) {
    galCalendarMode = mode;
    document.getElementById('galTabHebrew').classList.toggle('active', mode === 'hebrew');
    document.getElementById('galTabGregorian').classList.toggle('active', mode === 'gregorian');
    renderGalCalendar();
}
function changeGalMonth(dir) {
    if (galCalendarMode === 'hebrew') {
        galViewDate.setDate(galViewDate.getDate() + (dir * 29));
    } else {
        galViewDate.setMonth(galViewDate.getMonth() + dir);
    }
    renderGalCalendar();
}

function renderGalCalendar() {
    const grid = document.getElementById('galCalendarGrid');
    const title = document.getElementById('galCalTitle');
    grid.innerHTML = '';
    
    const weekdays = ['א\'', 'ב\'', 'ג\'', 'ד\'', 'ה\'', 'ו\'', 'שבת'];
    weekdays.forEach(w => {
        const div = document.createElement('div');
        div.className = 'calendar-weekday';
        div.textContent = w;
        grid.appendChild(div);
    });
    
    let year = galViewDate.getFullYear();
    let month = galViewDate.getMonth();
    let firstDay = new Date(year, month, 1).getDay();
    let totalDays = new Date(year, month + 1, 0).getDate();
    
    title.textContent = `${year} / ${month + 1}`;
    
    for (let i = 0; i < firstDay; i++) {
        const emptyDiv = document.createElement('div');
        emptyDiv.className = 'calendar-day empty';
        grid.appendChild(emptyDiv);
    }
    
    const todayStr = new Date().toDateString();
    
    for (let d = 1; d <= totalDays; d++) {
        let curr = new Date(year, month, d);
        const dayDiv = document.createElement('div');
        dayDiv.className = 'calendar-day';
        if (curr.toDateString() === todayStr) dayDiv.classList.add('today');
        
        let dateKey = `${year}-${month+1}-${d}`;
        if (galReminders[dateKey] && galReminders[dateKey].length > 0) {
            dayDiv.classList.add('has-reminder');
        }
        
        dayDiv.innerHTML = `<span>${d}</span>`;
        dayDiv.onclick = () => selectGalDate(dateKey, curr);
        grid.appendChild(dayDiv);
    }
}

function selectGalDate(dateKey, dateObj) {
    galSelectedDateKey = dateKey;
    document.getElementById('selectedDateReminderTitle').textContent = `תזכורות ליום ${dateObj.toLocaleDateString('he-IL')}:`;
    renderReminders();
}

function renderReminders() {
    const container = document.getElementById('remindersListContainer');
    if (!galSelectedDateKey) {
        container.innerHTML = '<div style="font-size:0.8rem; color:#94a3b8;">בחר יום בלוח השנה</div>';
        return;
    }
    let list = galReminders[galSelectedDateKey] || [];
    container.innerHTML = list.length === 0 ? '<div style="font-size:0.8rem; color:#94a3b8;">אין תזכורות ליום זה</div>' :
        list.map((rem, idx) => `
            <div class="reminder-item">
                <span>${rem}</span>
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
</script>
</body>
</html>
"""

with open("index.html", "w", encoding="utf-8") as f:
    f.write(html + new_block)

print("Cuckoo clock successfully injected!")
