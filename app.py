from flask import Flask, render_template, request, redirect, session
from tensorflow.keras.models import load_model
from tensorflow.keras.preprocessing import image
import numpy as np
import os
import sqlite3

app = Flask(__name__)
app.secret_key = "mysmartfarmkey123"  # Needed for sessions

# ✅ SQLite Database Setup
DB = "users.db"

def init_db():
    conn = sqlite3.connect(DB)
    c = conn.cursor()
    c.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT,
            phone TEXT,
            location TEXT,
            farm_size TEXT,
            password TEXT
        )
    ''')
    conn.commit()
    conn.close()

init_db()

# ✅ Load trained model
MODEL_PATH = "best_model.h5"
model = load_model(MODEL_PATH)

# ✅ Folder for uploaded images
UPLOAD_FOLDER = os.path.join("static", "uploads")
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
app.config["UPLOAD_FOLDER"] = UPLOAD_FOLDER

# ✅ Update these with your real class names
CLASS_NAMES = ['early_blight', 'healthy', 'leaf_mold']


# ----------------------------------------------------
# ✅ MAIN WEBSITE PAGES  
# ----------------------------------------------------

@app.route('/')
def home():
    return render_template('index.html')

@app.route('/signup')
def signup():
    return render_template('signup.html')

@app.route('/about')
def about():
    return render_template('form.html')

@app.route('/contact')
def contact():
    return render_template('contact.html')

@app.route('/schemes')
def schemes_page():
    return render_template('schemes.html')

@app.route("/guidance")
def guidance():
    return render_template("user_guidance.html")
# ----------------------------------------------------
# ✅ SIGNUP BACKEND  
# ----------------------------------------------------

@app.route('/signup', methods=['POST'])
def signup_post():
    name = request.form['name']
    phone = request.form['phone']
    location = request.form['location']
    farm_size = request.form['farm_size']
    password = request.form['password']

    conn = sqlite3.connect(DB)
    c = conn.cursor()

    # ✅ Insert user into database
    c.execute("INSERT INTO users (name, phone, location, farm_size, password) VALUES (?, ?, ?, ?, ?)",
              (name, phone, location, farm_size, password))

    conn.commit()
    conn.close()

    return redirect('/login')


# ----------------------------------------------------
# ✅ LOGIN BACKEND  
# ----------------------------------------------------

@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        phone = request.form['phone']
        password = request.form['password']

        conn = sqlite3.connect(DB)
        cur = conn.cursor()

        cur.execute("SELECT * FROM users WHERE phone=? AND password=?", (phone, password))
        user = cur.fetchone()

        conn.close()

        if user:
            return redirect('/')  # Login success
        else:
            return "Invalid phone or password"

    return render_template('login.html')


# ----------------------------------------------------
# ✅ ADMIN — VIEW ALL USERS  
# Visit:  /admin/users
# ----------------------------------------------------

@app.route('/admin/users')
def view_users():
    conn = sqlite3.connect(DB)
    c = conn.cursor()
    c.execute("SELECT * FROM users")
    users = c.fetchall()
    conn.close()

    return render_template('admin_users.html', users=users)


# ----------------------------------------------------
# ✅ FEATURE PAGES
# ----------------------------------------------------

@app.route('/crop')
def crop_page():
    return render_template('crop.html')

@app.route('/weather')
def weather_page():
    return render_template('weather.html')

@app.route('/market')
def market_page():
    return render_template('market_trends.html')


# ----------------------------------------------------
# ✅ DISEASE / PEST DETECTION
# ----------------------------------------------------

@app.route('/detect')
def detect():
    return render_template('detect.html')

@app.route('/predict', methods=['POST'])
def predict():
    if 'file' not in request.files:
        return "No file part"

    file = request.files['file']
    if file.filename == '':
        return "No selected file"

    if file:
        filepath = os.path.join(app.config["UPLOAD_FOLDER"], file.filename)
        file.save(filepath)

        img = image.load_img(filepath, target_size=(224, 224))
        x = image.img_to_array(img)
        x = np.expand_dims(x, axis=0) / 255.0

        preds = model.predict(x)
        pred_class = CLASS_NAMES[np.argmax(preds[0])]
        confidence = round(float(np.max(preds[0]) * 100), 2)

        img_url = f"/static/uploads/{file.filename}"

        return render_template(
            'detect.html',
            prediction=pred_class,
            confidence=confidence,
            image_path=img_url
        )

    return "Error during upload"


# ----------------------------------------------------
# ✅ RUN APP
# ----------------------------------------------------
if __name__ == "__main__":
    app.run(debug=True)
