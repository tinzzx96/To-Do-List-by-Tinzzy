// ── Date Display ──
const dateEl = document.getElementById('date-display');
const now = new Date();
dateEl.innerText = now.toLocaleDateString('id-ID', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
});

// ── Toast ──
function showToast(message) {
    const toastEl = document.getElementById('liveToast');
    const toastMsgEl = document.getElementById('toast-message');
    toastMsgEl.innerHTML = message;
    if (typeof bootstrap !== 'undefined') {
        const toast = new bootstrap.Toast(toastEl, { delay: 3000 });
        toast.show();
    }
}

// Clean URL
if (window.history.replaceState) {
    const url = new URL(window.location.href);
    url.searchParams.delete('msg');
    window.history.replaceState({}, '', url.href);
}

// ── Vanta Config ──
// Light theme: warm ivory background, soft indigo NET
const VANTA_LIGHT = {
    backgroundColor: 0xeeebe4,
    color: 0x8886cc,         // node/line color
    color2: 0xc8c5e8,        // secondary dot color
    points: 9.0,
    maxDistance: 22.0,
    spacing: 18.0,
    showDots: true
};

// Dark theme: deep navy background, brighter indigo NET
const VANTA_DARK = {
    backgroundColor: 0x09091a,
    color: 0x6462b8,
    color2: 0x3a3870,
    points: 9.0,
    maxDistance: 22.0,
    spacing: 18.0,
    showDots: true
};

let vantaEffect = null;

function initVanta(isDark) {
    if (vantaEffect) vantaEffect.destroy();
    const cfg = isDark ? VANTA_DARK : VANTA_LIGHT;
    vantaEffect = VANTA.NET({
        el: '#vanta-bg',
        THREE: window.THREE,
        mouseControls: true,
        touchControls: true,
        gyroControls: false,
        minHeight: 200,
        minWidth: 200,
        scale: 1.0,
        scaleMobile: 1.0,
        ...cfg
    });
}

// ── Dark Mode + Wipe Animation ──
const darkToggleBtn = document.getElementById('dark-toggle-btn');
const htmlEl = document.documentElement;
const wipeEl = document.getElementById('theme-wipe');

const WIPE_LIGHT = '#eeebe4';   // matches --vanta-bg light
const WIPE_DARK  = '#09091a';   // matches --vanta-bg dark

let isDark = localStorage.getItem('theme') === 'dark';

function applyTheme(dark, animate) {
    if (animate) {
        // Set warna wipe = target theme
        wipeEl.style.backgroundColor = dark ? WIPE_DARK : WIPE_LIGHT;
        wipeEl.classList.remove('wipe-active', 'wipe-out');

        // Force reflow
        void wipeEl.offsetWidth;

        // Step 1: wipe MASUK dari kiri bawah
        wipeEl.classList.add('wipe-active');

        // Step 2: pas wipe udah nutup layar (di tengah ~275ms), swap theme
        setTimeout(() => {
            if (dark) {
                htmlEl.setAttribute('data-theme', 'dark');
            } else {
                htmlEl.removeAttribute('data-theme');
            }
            initVanta(dark);
            darkToggleBtn.innerHTML = dark
                ? '<i class="fa-solid fa-sun"></i>'
                : '<i class="fa-solid fa-moon"></i>';
        }, 275);

        // Step 3: setelah wipe penuh, langsung wipe KELUAR ke kanan atas
        setTimeout(() => {
            wipeEl.classList.remove('wipe-active');
            void wipeEl.offsetWidth;
            wipeEl.classList.add('wipe-out');
        }, 560);

        // Step 4: cleanup total
        setTimeout(() => {
            wipeEl.classList.remove('wipe-out');
            wipeEl.style.backgroundColor = '';
        }, 1050);

    } else {
        // No animation (initial load)
        if (dark) {
            htmlEl.setAttribute('data-theme', 'dark');
            darkToggleBtn.innerHTML = '<i class="fa-solid fa-sun"></i>';
        } else {
            htmlEl.removeAttribute('data-theme');
            darkToggleBtn.innerHTML = '<i class="fa-solid fa-moon"></i>';
        }
        initVanta(dark);
    }
}

// Load saved preference on page load
applyTheme(isDark, false);

darkToggleBtn.addEventListener('click', () => {
    isDark = !isDark;
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
    applyTheme(isDark, true);
});

// ── Search ──
const searchInput = document.getElementById('search-input');
const clearBtn = document.getElementById('clear-search');
const noResults = document.getElementById('no-results');

function runSearch() {
    const query = searchInput.value.toLowerCase().trim();
    const tasks = document.querySelectorAll('.task-item');
    clearBtn.style.display = query ? 'block' : 'none';

    const activeFilter = document.querySelector('.filter-btn.active')?.getAttribute('data-filter') || 'all';

    let visibleCount = 0;
    tasks.forEach(task => {
        const title = task.querySelector('.task-title')?.innerText.toLowerCase() || '';
        const matchesSearch = !query || title.includes(query);
        const matchesFilter =
            activeFilter === 'all' ||
            (activeFilter === 'completed' && task.getAttribute('data-status') === 'completed') ||
            (activeFilter === 'pending'   && task.getAttribute('data-status') === 'pending');

        const show = matchesSearch && matchesFilter;
        task.style.display = show ? 'flex' : 'none';
        if (show) visibleCount++;
    });

    noResults.style.display = (visibleCount === 0 && tasks.length > 0) ? 'block' : 'none';
}

searchInput.addEventListener('input', runSearch);

clearBtn.addEventListener('click', () => {
    searchInput.value = '';
    clearBtn.style.display = 'none';
    runSearch();
    searchInput.focus();
});

// ── Filter ──
document.querySelectorAll('.filter-btn').forEach(button => {
    button.addEventListener('click', function () {
        document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
        this.classList.add('active');
        runSearch();
    });
});

// ── Detail Modal ──
function showDetailModal(btnElement) {
    const task     = btnElement.getAttribute('data-task');
    const caption  = btnElement.getAttribute('data-caption');
    const priority = btnElement.getAttribute('data-priority');
    const status   = btnElement.getAttribute('data-status');
    const date     = btnElement.getAttribute('data-created');

    document.getElementById('detail-task').innerText    = task;
    document.getElementById('detail-caption').innerText = caption || '-';
    document.getElementById('detail-date').innerText    = date || 'Tidak diketahui';

    const prioBadge = document.getElementById('detail-priority');
    prioBadge.innerText   = priority;
    prioBadge.className   = 'badge text-bg-' + (priority === 'High' ? 'danger' : (priority === 'Medium' ? 'warning' : 'success'));

    const statBadge = document.getElementById('detail-status');
    const isDone = status === 'True';
    statBadge.innerText = isDone ? 'Selesai' : 'Belum Selesai';
    statBadge.className = 'badge text-bg-' + (isDone ? 'success' : 'secondary');

    if (typeof bootstrap !== 'undefined') {
        new bootstrap.Modal(document.getElementById('detailModal')).show();
    }
}

// ── Edit Modal ──
function showEditModal(btnElement) {
    const id       = btnElement.getAttribute('data-id');
    const task     = btnElement.getAttribute('data-task');
    const caption  = btnElement.getAttribute('data-caption');
    const priority = btnElement.getAttribute('data-priority');

    document.getElementById('editForm').action = '/edit/' + id;
    document.getElementById('edit-task').value = task;

    const txt = document.createElement('textarea');
    txt.innerHTML = caption;
    document.getElementById('edit-caption').value = txt.value;
    document.getElementById('edit-priority').value = priority;

    if (typeof bootstrap !== 'undefined') {
        new bootstrap.Modal(document.getElementById('editModal')).show();
    }
}

// ── Rotating Typing Quotes ──
const quotes = [
    "Mastering your day, one task at a time.",
    "Your journey of productivity starts here.",
    "Plan the work, then work the plan."
];

const typedEl  = document.getElementById('quote-typed');
let qIndex     = 0;   // current quote index
let charIndex  = 0;   // current char position
let isDeleting = false;
let typingTimer;

const TYPE_SPEED   = 52;   // ms per char typing
const DELETE_SPEED = 28;   // ms per char deleting
const PAUSE_END    = 2200; // pause after full quote
const PAUSE_START  = 400;  // pause before typing next

function typeQuote() {
    const current = quotes[qIndex];

    if (!isDeleting) {
        // Typing forward
        typedEl.textContent = current.slice(0, charIndex + 1);
        charIndex++;

        if (charIndex === current.length) {
            // Finished typing — pause then start deleting
            isDeleting = true;
            typingTimer = setTimeout(typeQuote, PAUSE_END);
            return;
        }
        typingTimer = setTimeout(typeQuote, TYPE_SPEED);
    } else {
        // Deleting
        typedEl.textContent = current.slice(0, charIndex - 1);
        charIndex--;

        if (charIndex === 0) {
            // Finished deleting — move to next quote
            isDeleting = false;
            qIndex = (qIndex + 1) % quotes.length;
            typingTimer = setTimeout(typeQuote, PAUSE_START);
            return;
        }
        typingTimer = setTimeout(typeQuote, DELETE_SPEED);
    }
}

// Kick off after short delay so page feels settled
setTimeout(typeQuote, 800);


// ══════════════════════════════════════════════
// MUSIC PLAYER — YouTube Embed Modal
// ══════════════════════════════════════════════

const LOFI_VIDEOS = [
    { id: "jfKfPfyJRdk", title: "lofi hip hop radio 📚",         channel: "Lofi Girl",  thumb: "https://i.ytimg.com/vi/jfKfPfyJRdk/mqdefault.jpg" },
    { id: "rUxyKA_-grg", title: "lofi hip hop radio – Relax",    channel: "Lofi Girl",  thumb: "https://i.ytimg.com/vi/rUxyKA_-grg/mqdefault.jpg" },
    { id: "4xDzrJKXOOY", title: "synthwave radio 🌌",            channel: "Lofi Girl",  thumb: "https://i.ytimg.com/vi/4xDzrJKXOOY/mqdefault.jpg" },
    { id: "HuFYqnbVbzY", title: "jazz & bossa nova ☕",          channel: "Lofi Girl",  thumb: "https://i.ytimg.com/vi/HuFYqnbVbzY/mqdefault.jpg" },
];

let searchTimer    = null;
let currentLofiIdx = 0;
let isLofiMode     = false;

// ── Open / Close Modal ──
document.getElementById('mb-open-btn').addEventListener('click', openModal);

function openModal() {
    document.getElementById('music-modal-overlay').style.display = 'flex';
    setTimeout(() => document.getElementById('music-modal-overlay').classList.add('visible'), 10);
    document.getElementById('mm-search').focus();
}

function closeModal() {
    const overlay = document.getElementById('music-modal-overlay');
    overlay.classList.remove('visible');
    setTimeout(() => { overlay.style.display = 'none'; }, 300);
}

document.getElementById('mm-close-btn').addEventListener('click', closeModal);

document.getElementById('music-modal-overlay').addEventListener('click', function(e) {
    if (e.target === this) closeModal();
});

// ── Play a video via embed ──
function playVideo(video) {
    const wrap    = document.getElementById('mm-player-wrap');
    const empty   = document.getElementById('mm-empty');
    const iframe  = document.getElementById('mm-iframe');
    const thumb   = document.getElementById('mm-thumb');
    const title   = document.getElementById('mm-song-title');
    const channel = document.getElementById('mm-song-channel');
    const ytLink  = document.getElementById('mm-yt-link');

    // Reset iframe dulu supaya event load terpanggil ulang
    iframe.src = '';

    thumb.src           = video.thumb || `https://i.ytimg.com/vi/${video.id}/mqdefault.jpg`;
    title.textContent   = video.title;
    channel.textContent = video.channel || video.artist || '—';
    ytLink.href         = `https://www.youtube.com/watch?v=${video.id}`;

    wrap.style.display  = 'flex';
    empty.style.display = 'none';

    // Hide blocked banner saat ganti lagu
    document.getElementById('mm-blocked-banner').style.display = 'none';

    // Set src setelah 1 frame supaya reset berjalan
    setTimeout(() => {
        iframe.src = `https://www.youtube.com/embed/${video.id}?autoplay=1&rel=0&modestbranding=1&playsinline=1`;
        checkIfBlocked(video.id, `https://www.youtube.com/watch?v=${video.id}`);
    }, 50);

    // Update floating bar
    document.getElementById('mb-title').textContent = video.title;
    document.getElementById('mb-sub').textContent   = video.channel || video.artist || '—';
    const mbArt = document.getElementById('mb-art');
    mbArt.src = video.thumb || `https://i.ytimg.com/vi/${video.id}/mqdefault.jpg`;
    mbArt.classList.add('loaded');
}

// ── Detect blocked video via postMessage dari YouTube ──
window.addEventListener('message', function(e) {
    if (e.origin !== 'https://www.youtube.com') return;
    try {
        const data = JSON.parse(e.data);
        // info={"event":"onReady"} artinya embed berhasil — sembunyikan banner
        if (data.event === 'onReady' || data.event === 'infoDelivery') {
            document.getElementById('mm-blocked-banner').style.display = 'none';
        }
    } catch {}
});

// Fallback: cek apakah iframe menampilkan error setelah 3 detik
function checkIfBlocked(videoId, ytUrl) {
    setTimeout(() => {
        const iframe = document.getElementById('mm-iframe');
        const banner = document.getElementById('mm-blocked-banner');
        const link   = document.getElementById('mm-blocked-link');
        // Jika iframe src masih ada tapi kosong/error, src akan berubah
        // Cara paling reliable: coba fetch oEmbed YouTube
        fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`)
            .then(r => r.json())
            .then(d => {
                // Kalau oEmbed berhasil berarti video ada, biarkan embed jalan
            })
            .catch(() => {
                // Video private/tidak ada
                banner.style.display = 'flex';
                link.href = ytUrl;
            });
    }, 3000);
}


function stopPlayer() {
    document.getElementById('mm-iframe').src = '';
    document.getElementById('mm-player-wrap').style.display = 'none';
    document.getElementById('mm-empty').style.display       = 'flex';
}

// ── Lo-Fi Mode ──
function activateLofi() {
    isLofiMode = true;
    currentLofiIdx = 0;
    document.getElementById('mm-lofi-btn').classList.add('active');
    document.getElementById('mb-lofi-btn').classList.add('active');
    playVideo(LOFI_VIDEOS[currentLofiIdx]);
    // Hide search results
    document.getElementById('mm-results').style.display = 'none';
}

function deactivateLofi() {
    isLofiMode = false;
    document.getElementById('mm-lofi-btn').classList.remove('active');
    document.getElementById('mb-lofi-btn').classList.remove('active');
}

document.getElementById('mm-lofi-btn').addEventListener('click', function() {
    if (isLofiMode) { deactivateLofi(); stopPlayer(); }
    else { activateLofi(); }
});

document.getElementById('mb-lofi-btn').addEventListener('click', function() {
    if (!isLofiMode) { activateLofi(); openModal(); }
    else { deactivateLofi(); stopPlayer(); }
});

// ── YouTube Search — lewat Flask proxy, key AMAN di server ──
async function searchYouTube(query) {
    document.getElementById('mm-spinner').style.display = 'block';
    try {
        // Panggil route Flask kita sendiri, bukan YouTube langsung
        const res  = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
        const data = await res.json();
        document.getElementById('mm-spinner').style.display = 'none';
        if (!Array.isArray(data)) return [];
        return data;
    } catch {
        document.getElementById('mm-spinner').style.display = 'none';
        return [];
    }
}

function renderResults(results) {
    const panel = document.getElementById('mm-results');
    if (!results.length) {
        panel.innerHTML = `<div class="mm-no-results"><i class="fa-solid fa-face-sad-tear"></i> Lagu tidak ditemukan</div>`;
        panel.style.display = 'block';
        return;
    }
    panel.innerHTML = results.map((r, i) => `
        <div class="mm-result-item" data-index="${i}">
            <img class="mm-result-thumb" src="${r.thumb}" alt="" loading="lazy">
            <div class="mm-result-info">
                <div class="mm-result-title">${r.title}</div>
                <div class="mm-result-channel">${r.channel}</div>
            </div>
            <button class="mm-result-play"><i class="fa-solid fa-play"></i></button>
        </div>
    `).join('');
    panel.style.display = 'block';

    panel.querySelectorAll('.mm-result-item').forEach((el, i) => {
        el.addEventListener('click', () => {
            deactivateLofi();
            playVideo(results[i]);
            // Mark active
            panel.querySelectorAll('.mm-result-item').forEach(x => x.classList.remove('active'));
            el.classList.add('active');
            // Scroll player into view
            document.getElementById('mm-player-wrap').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });
    });
}

// Search input debounced
document.getElementById('mm-search').addEventListener('input', function() {
    const q = this.value.trim();
    clearTimeout(searchTimer);
    if (!q) { document.getElementById('mm-results').style.display = 'none'; return; }
    searchTimer = setTimeout(async () => {
        const results = await searchYouTube(q);
        renderResults(results);
    }, 500);
});

// ══════════════════════════════════════════════
// PAGE LOADER
// ══════════════════════════════════════════════
(function () {
    const loader = document.getElementById('page-loader');
    const body   = document.body;

    function dismissLoader() {
        // Tunggu bar animation selesai (2.8s) + sedikit buffer
        setTimeout(() => {
            loader.classList.add('hide');
            body.classList.remove('is-loading');

            // Hapus dari DOM setelah transition selesai
            setTimeout(() => loader.remove(), 600);
        }, 3000);
    }

    // Kalau page udah fully loaded
    if (document.readyState === 'complete') {
        dismissLoader();
    } else {
        window.addEventListener('load', dismissLoader);
        // Fallback: maksimum 3 detik walau load belum selesai
        setTimeout(dismissLoader, 3000);
    }
})();

// ══════════════════════════════════════════════
// NEWS + WEATHER TICKER
// ══════════════════════════════════════════════
async function initTicker() {
    const track = document.getElementById('ticker-track');
    const items = [];

    // 1. Cuaca via geolocation
    try {
        const pos = await new Promise((res, rej) =>
            navigator.geolocation.getCurrentPosition(res, rej, { timeout: 6000 })
        );
        const { latitude: lat, longitude: lon } = pos.coords;
        const w = await fetch(`/api/weather?lat=${lat}&lon=${lon}`).then(r => r.json());
        if (w.city) {
            items.push(`🌤️ ${w.city}: ${w.temp}°C, ${w.description} · Terasa ${w.feels_like}°C · Kelembaban ${w.humidity}% · Angin ${w.wind} km/h`);
        }
    } catch {
        items.push('🌤️ Cuaca: Aktifkan lokasi untuk info cuaca');
    }

    // 2. Berita terkini
    try {
        const news = await fetch('/api/news').then(r => r.json());
        if (Array.isArray(news)) {
            news.slice(0, 8).forEach(a => {
                items.push(`📰 ${a.source} — ${a.title}`);
            });
        }
    } catch { /* skip */ }

    if (!items.length) {
        track.innerHTML = '<span class="ticker-item">Tidak ada berita tersedia</span>';
        return;
    }

    // Build ticker — duplikat buat seamless loop
    const all = [...items, ...items];
    track.innerHTML = all.map(t => `<span class="ticker-item">${t}</span>`).join('');

    // Auto-scroll JS (lebih smooth dari CSS marquee)
    let pos2 = 0;
    const speed = 0.5; // px per frame
    function scrollTicker() {
        pos2 += speed;
        const half = track.scrollWidth / 2;
        if (pos2 >= half) pos2 = 0;
        track.style.transform = `translateX(-${pos2}px)`;
        requestAnimationFrame(scrollTicker);
    }
    scrollTicker();
}

initTicker();

// ══════════════════════════════════════════════
// AI ASSISTANT
// ══════════════════════════════════════════════
const aiPanel    = document.getElementById('ai-panel');
const aiBubble   = document.getElementById('ai-bubble-btn');
const aiClose    = document.getElementById('ai-close-btn');
const aiMessages = document.getElementById('ai-messages');
const aiInput    = document.getElementById('ai-input');
const aiSend     = document.getElementById('ai-send-btn');

let aiOpen = false;

function toggleAI() {
    aiOpen = !aiOpen;
    aiPanel.classList.toggle('visible', aiOpen);
    aiBubble.classList.toggle('active', aiOpen);
    if (aiOpen) setTimeout(() => aiInput.focus(), 300);
}

aiBubble.addEventListener('click', toggleAI);
aiClose.addEventListener('click', toggleAI);

function addMsg(text, role) {
    const div = document.createElement('div');
    div.className = `ai-msg ai-msg-${role}`;
    // render markdown bold **text**
    const safe = text
        .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\n/g, '<br>');
    div.innerHTML = `<div class="ai-msg-bubble">${safe}</div>`;
    aiMessages.appendChild(div);
    aiMessages.scrollTop = aiMessages.scrollHeight;
    return div;
}

function addTyping() {
    const div = document.createElement('div');
    div.className = 'ai-msg ai-msg-bot ai-typing-msg';
    div.innerHTML = `<div class="ai-msg-bubble ai-typing"><span></span><span></span><span></span></div>`;
    aiMessages.appendChild(div);
    aiMessages.scrollTop = aiMessages.scrollHeight;
    return div;
}

async function sendAI() {
    const msg = aiInput.value.trim();
    if (!msg) return;
    aiInput.value = '';
    aiSend.disabled = true;

    addMsg(msg, 'user');
    const typing = addTyping();

    // Kumpulkan task list dari DOM buat konteks AI
    const tasks = [];
    document.querySelectorAll('.task-item').forEach(el => {
        const title  = el.querySelector('.task-title')?.textContent?.trim() || '';
        const status = el.classList.contains('completed-task');
        const badge  = el.querySelector('.badge')?.textContent?.trim() || '';
        const caption = el.querySelector('.task-caption')?.textContent?.trim() || '';
        if (title) tasks.push({ task: title, status, priority: badge, caption });
    });

    try {
        const res  = await fetch('/api/ai', {
            method:  'POST',
            headers: { 'Content-Type': 'application/json' },
            body:    JSON.stringify({ message: msg, tasks })
        });
        const data = await res.json();
        typing.remove();
        addMsg(data.reply || data.error || 'Maaf, terjadi error.', 'bot');
    } catch {
        typing.remove();
        addMsg('Koneksi error, coba lagi.', 'bot');
    }
    aiSend.disabled = false;
    aiInput.focus();
}

aiSend.addEventListener('click', sendAI);
aiInput.addEventListener('keydown', e => { if (e.key === 'Enter') sendAI(); });

// ══════════════════════════════════════════════
// DRAGGABLE AI BUBBLE — AssistiveTouch style
// ══════════════════════════════════════════════
(function () {
    const widget = document.getElementById('ai-widget');
    const bubble = document.getElementById('ai-bubble-btn');
    const panel  = document.getElementById('ai-panel');

    let dragging  = false;
    let didDrag   = false;
    let startX, startY, initLeft, initTop;

    // Set posisi awal dari kanan bawah
    function setInitialPos() {
        const W = window.innerWidth;
        const H = window.innerHeight;
        const bw = 52, bh = 52;
        widget.style.position = 'fixed';
        widget.style.right    = '24px';
        widget.style.bottom   = '90px';
        widget.style.left     = 'auto';
        widget.style.top      = 'auto';
    }
    setInitialPos();

    function getPos() {
        const rect = widget.getBoundingClientRect();
        return { left: rect.left, top: rect.top };
    }

    function snapToEdge() {
        const W    = window.innerWidth;
        const rect = widget.getBoundingClientRect();
        const cx   = rect.left + rect.width / 2;
        const margin = 16;

        // Snap ke kiri atau kanan
        const snapLeft = cx < W / 2
            ? margin
            : W - rect.width - margin;

        widget.style.left     = snapLeft + 'px';
        widget.style.right    = 'auto';
        widget.style.transition = 'left 0.3s cubic-bezier(0.34,1.56,0.64,1), top 0.3s cubic-bezier(0.34,1.56,0.64,1)';
        setTimeout(() => widget.style.transition = '', 350);

        // Pastikan panel ga keluar layar
        repositionPanel(snapLeft);

        // Save posisi
        localStorage.setItem('ai_pos', JSON.stringify({
            left: snapLeft,
            top:  parseFloat(widget.style.top)
        }));
    }

    function repositionPanel(bubbleLeft) {
        const W = window.innerWidth;
        // Kalau bubble di kiri, panel ke kanan. Kalau di kanan, panel ke kiri.
        if (bubbleLeft < W / 2) {
            panel.style.left  = '0';
            panel.style.right = 'auto';
            panel.style.transformOrigin = 'bottom left';
        } else {
            panel.style.right = '0';
            panel.style.left  = 'auto';
            panel.style.transformOrigin = 'bottom right';
        }
    }

    // Restore saved position
    try {
        const saved = JSON.parse(localStorage.getItem('ai_pos'));
        if (saved) {
            widget.style.left   = saved.left + 'px';
            widget.style.top    = saved.top  + 'px';
            widget.style.right  = 'auto';
            widget.style.bottom = 'auto';
            repositionPanel(saved.left);
        }
    } catch {}

    // Mouse events
    bubble.addEventListener('mousedown', onStart);
    bubble.addEventListener('touchstart', onStart, { passive: true });

    function onStart(e) {
        dragging = true;
        didDrag  = false;
        const pos  = getPos();
        const touch = e.touches ? e.touches[0] : e;
        startX = touch.clientX - pos.left;
        startY = touch.clientY - pos.top;

        widget.style.left   = pos.left + 'px';
        widget.style.top    = pos.top  + 'px';
        widget.style.right  = 'auto';
        widget.style.bottom = 'auto';
        widget.style.transition = 'none';
        bubble.style.cursor = 'grabbing';
    }

    document.addEventListener('mousemove', onMove);
    document.addEventListener('touchmove', onMove, { passive: false });

    function onMove(e) {
        if (!dragging) return;
        if (e.cancelable) e.preventDefault();
        const touch = e.touches ? e.touches[0] : e;
        const newLeft = touch.clientX - startX;
        const newTop  = touch.clientY - startY;

        // Clamp dalam layar
        const W = window.innerWidth, H = window.innerHeight;
        const rect = widget.getBoundingClientRect();
        const clampLeft = Math.max(0, Math.min(newLeft, W - rect.width));
        const clampTop  = Math.max(0, Math.min(newTop,  H - rect.height));

        widget.style.left = clampLeft + 'px';
        widget.style.top  = clampTop  + 'px';

        if (Math.abs(touch.clientX - (startX + parseFloat(widget.style.left) - (clampLeft - newLeft))) > 4) {
            didDrag = true;
        }
        didDrag = true; // mark as dragged on any move
    }

    document.addEventListener('mouseup', onEnd);
    document.addEventListener('touchend', onEnd);

    function onEnd() {
        if (!dragging) return;
        dragging = false;
        bubble.style.cursor = 'pointer';

        if (didDrag) {
            snapToEdge();
        }
        // Kalau ga drag = klik biasa, toggleAI() udah handle lewat click event
    }

    // Supaya click event tetap jalan kalau tidak drag
    bubble.addEventListener('click', function(e) {
        if (didDrag) { didDrag = false; return; } // skip click kalau baru drag
    });

    window.addEventListener('resize', () => {
        const rect = widget.getBoundingClientRect();
        const W = window.innerWidth, H = window.innerHeight;
        if (rect.right > W)  widget.style.left = (W - rect.width - 16) + 'px';
        if (rect.bottom > H) widget.style.top  = (H - rect.height - 16) + 'px';
        repositionPanel(parseFloat(widget.style.left));
    });
})();

// ══════════════════════════════════════════════
// PERFORMANCE MODE
// ══════════════════════════════════════════════
(function() {
    const btn  = document.getElementById('perf-btn');
    const body = document.body;
    const PERF_KEY = 'perf-mode';

    function applyPerf(on) {
        if (on) {
            body.classList.add('perf-mode');
            btn.classList.add('active');
            btn.title = 'Performance Mode: ON';
            // Matiin vanta
            if (window.vantaEffect) {
                window.vantaEffect.destroy();
                window.vantaEffect = null;
            }
        } else {
            body.classList.remove('perf-mode');
            btn.classList.remove('active');
            btn.title = 'Performance Mode: OFF';
            // Nyalain vanta lagi
            if (!window.vantaEffect && window.VANTA) {
                const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
                initVanta(isDark);
            }
        }
    }

    // Load saved state
    const saved = localStorage.getItem(PERF_KEY) === 'true';
    applyPerf(saved);

    btn.addEventListener('click', () => {
        const isOn = body.classList.contains('perf-mode');
        localStorage.setItem(PERF_KEY, !isOn);
        applyPerf(!isOn);
    });
})();