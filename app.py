from flask import Flask, render_template, request, redirect, url_for, jsonify
from dotenv import load_dotenv
import json, os, urllib.request, urllib.parse
from datetime import datetime

load_dotenv()
app = Flask(__name__)

# ── Helpers ──
def muat_data():
    if os.path.exists("tugas.json"):
        with open("tugas.json", "r") as f:
            try: return json.load(f)
            except: return []
    return []

def simpan_data(daftar):
    with open("tugas.json", "w") as f:
        json.dump(daftar, f, indent=4)

# ══════════════════════════════════════
# PROXY ROUTES — semua key aman di server
# ══════════════════════════════════════

@app.route('/api/search')
def api_search():
    query   = request.args.get('q', '').strip()
    api_key = os.getenv("YT_API_KEY", "")
    if not query:  return jsonify([])
    if not api_key: return jsonify({"error": "YT key tidak ditemukan"}), 500
    try:
        params = urllib.parse.urlencode({
            'part': 'snippet', 'type': 'video',
            'videoEmbeddable': 'true', 'maxResults': 8,
            'q': query, 'key': api_key
        })
        with urllib.request.urlopen(
            f"https://www.googleapis.com/youtube/v3/search?{params}", timeout=8
        ) as res:
            data = json.loads(res.read().decode())
        return jsonify([{
            'id':      i['id']['videoId'],
            'title':   i['snippet']['title'],
            'channel': i['snippet']['channelTitle'],
            'thumb':   i['snippet']['thumbnails'].get('medium', {}).get('url', '')
                       or i['snippet']['thumbnails'].get('default', {}).get('url', '')
        } for i in data.get('items', [])])
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/weather')
def api_weather():
    lat     = request.args.get('lat', '')
    lon     = request.args.get('lon', '')
    api_key = os.getenv("WEATHER_API_KEY", "")
    if not api_key: return jsonify({"error": "Weather key tidak ditemukan"}), 500
    try:
        params = urllib.parse.urlencode({
            'lat': lat, 'lon': lon, 'appid': api_key,
            'units': 'metric', 'lang': 'id'
        })
        with urllib.request.urlopen(
            f"https://api.openweathermap.org/data/2.5/weather?{params}", timeout=8
        ) as res:
            d = json.loads(res.read().decode())
        return jsonify({
            'city':        d.get('name', ''),
            'temp':        round(d['main']['temp']),
            'feels_like':  round(d['main']['feels_like']),
            'description': d['weather'][0]['description'].capitalize(),
            'icon':        d['weather'][0]['icon'],
            'humidity':    d['main']['humidity'],
            'wind':        round(d['wind']['speed'] * 3.6)
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/news')
def api_news():
    api_key = os.getenv("NEWS_API_KEY", "")
    if not api_key: return jsonify({"error": "News key tidak ditemukan"}), 500
    try:
        params = urllib.parse.urlencode({
            'country': 'id', 'pageSize': 10, 'apiKey': api_key
        })
        with urllib.request.urlopen(
            f"https://newsapi.org/v2/top-headlines?{params}", timeout=8
        ) as res:
            data = json.loads(res.read().decode())
        return jsonify([{
            'title':  a['title'],
            'source': a['source']['name'],
            'url':    a.get('url', '#')
        } for a in data.get('articles', [])
          if a.get('title') and a['title'] != '[Removed]'])
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/ai', methods=['POST'])
def api_ai():
    api_key   = os.getenv("GEMINI_API_KEY", "")
    if not api_key: return jsonify({"error": "Gemini key tidak ditemukan"}), 500
    body      = request.get_json() or {}
    user_msg  = body.get('message', '').strip()
    task_list = body.get('tasks', [])
    if not user_msg: return jsonify({"error": "Pesan kosong"}), 400
    try:
        task_summary = ""
        if task_list:
            task_summary = "Daftar tugas user saat ini:\n" + "\n".join(
                f"- [{'SELESAI' if t.get('status') else 'BELUM'}] {t.get('task','')} "
                f"(Prioritas: {t.get('priority','')}, Catatan: {t.get('caption','')})"
                for t in task_list
            )
        system_prompt = (
            "Kamu adalah asisten produktivitas pribadi yang friendly dan helpful. "
            "Kamu membantu user mengelola tugas, memberi saran prioritas, dan menjawab "
            "pertanyaan seputar produktivitas. "
            "Jawab dalam Bahasa Indonesia yang santai dan singkat (maks 3 kalimat kecuali diminta lebih panjang). "
            + task_summary
        )
        payload = json.dumps({
            "system_instruction": {"parts": [{"text": system_prompt}]},
            "contents": [{"parts": [{"text": user_msg}]}]
        }).encode()
        url = (
            "https://generativelanguage.googleapis.com/v1beta/"
            f"models/gemini-2.5-flash:generateContent?key={api_key}"
        )
        req = urllib.request.Request(
            url, data=payload, headers={"Content-Type": "application/json"}
        )
        with urllib.request.urlopen(req, timeout=15) as res:
            data = json.loads(res.read().decode())
        reply = data['candidates'][0]['content']['parts'][0]['text']
        return jsonify({"reply": reply})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# ══════════════════════════════════════
# FLASK ROUTES
# ══════════════════════════════════════

@app.route('/')
def home():
    msg = request.args.get('msg')
    return render_template('index.html', list_tugas=muat_data(), toast_msg=msg)

@app.route('/tambah', methods=['POST'])
def tambah():
    judul     = request.form.get('tugas_baru')
    note      = request.form.get('catatan_tugas')
    prioritas = request.form.get('priority', 'Medium')
    if judul:
        daftar = muat_data()
        new_id = max([t.get('id', 0) for t in daftar], default=0) + 1
        daftar.append({
            "id": new_id, "task": judul,
            "caption": note or "", "status": False,
            "priority": prioritas,
            "created_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        })
        simpan_data(daftar)
    return redirect(url_for('home', msg="Tugas baru berhasil ditambahkan!"))

@app.route('/status/<int:task_id>')
def status(task_id):
    daftar = muat_data()
    status_teks = "tidak diketahui"
    for t in daftar:
        if t.get('id') == task_id:
            t['status'] = not t.get('status', False)
            status_teks = "selesai" if t['status'] else "belum selesai"
            break
    simpan_data(daftar)
    return redirect(url_for('home', msg=f"Tugas ditandai {status_teks}!"))

@app.route('/edit/<int:task_id>', methods=['POST'])
def edit(task_id):
    daftar = muat_data()
    for t in daftar:
        if t.get('id') == task_id:
            if request.form.get('edit_tugas'): t['task'] = request.form.get('edit_tugas')
            if request.form.get('edit_catatan') is not None: t['caption'] = request.form.get('edit_catatan')
            if request.form.get('edit_priority'): t['priority'] = request.form.get('edit_priority')
            break
    simpan_data(daftar)
    return redirect(url_for('home', msg="Tugas berhasil diperbarui!"))

@app.route('/hapus/<int:task_id>')
def hapus(task_id):
    daftar = muat_data()
    nama_tugas = ""
    for i, t in enumerate(daftar):
        if t.get('id') == task_id:
            nama_tugas = t.get('task', 'Tugas')
            daftar.pop(i)
            break
    simpan_data(daftar)
    return redirect(url_for('home', msg=f"Tugas '{nama_tugas}' dihapus!"))


@app.route('/dashboard')
def dashboard():
    daftar = muat_data()
    total  = len(daftar)
    selesai = sum(1 for t in daftar if t.get('status'))
    belum   = total - selesai
    high    = sum(1 for t in daftar if t.get('priority') == 'High')
    medium  = sum(1 for t in daftar if t.get('priority') == 'Medium')
    low     = sum(1 for t in daftar if t.get('priority') == 'Low')

    # Completion by day (last 7 days)
    from collections import defaultdict
    daily = defaultdict(lambda: {'total': 0, 'done': 0})
    for t in daftar:
        day = t.get('created_at', '')[:10]
        if day:
            daily[day]['total'] += 1
            if t.get('status'): daily[day]['done'] += 1

    # Last 7 days
    from datetime import timedelta, date
    today = date.today()
    days7 = []
    for i in range(6, -1, -1):
        d = (today - timedelta(days=i)).strftime('%Y-%m-%d')
        days7.append({
            'date':  d,
            'label': (today - timedelta(days=i)).strftime('%d/%m'),
            'total': daily[d]['total'],
            'done':  daily[d]['done']
        })

    return render_template('dashboard.html',
        total=total, selesai=selesai, belum=belum,
        high=high, medium=medium, low=low,
        days7=days7, tasks=daftar
    )

if __name__ == '__main__':
    app.run(debug=True)