from transformers import pipeline
from flask import Flask, jsonify, request
from flask_cors import CORS
from pathlib import Path
import csv

BRAND_KEYWORDS = {
    "brandA": "borderlands",
    "brandB": "assassin",
    "brandC": "nvidia"
}

app = Flask(__name__)
CORS(app)  # allow frontend (different port) to call this API


# Same structure as your frontend dashboardData (but smaller)
DUMMY_DASHBOARD_DATA = {
    "brandA": {
        "all": {
            "healthScore": 82,
            "positive": 64,
            "negative": 21,
            "volume": "12.4k",
            "sentimentTrend": {
                "labels": ["Day -6", "Day -5", "Day -4", "Day -3", "Day -2", "Day -1", "Today"],
                "positive": [58, 60, 62, 64, 63, 65, 67],
                "negative": [25, 24, 23, 22, 21, 20, 19]
            },
            "languageSplit": [60, 25, 15],
            "emotions": [70, 25, 35, 30, 40, 20, 55, 45]
        }
    },
    "brandB": {
        "all": {
            "healthScore": 74,
            "positive": 52,
            "negative": 30,
            "volume": "9.6k",
            "sentimentTrend": {
                "labels": ["Day -6", "Day -5", "Day -4", "Day -3", "Day -2", "Day -1", "Today"],
                "positive": [50, 49, 51, 52, 53, 52, 52],
                "negative": [28, 29, 30, 31, 32, 31, 30]
            },
            "languageSplit": [55, 30, 15],
            "emotions": [55, 32, 45, 36, 38, 30, 42, 40]
        }
    }
}
BASE_DIR = Path(__file__).resolve().parent

POSTS_FILE = BASE_DIR / "data" / "twitter_training_labeled.csv"

DASHBOARD_POSTS = []
with open(POSTS_FILE, newline="", encoding="utf-8") as f:
    reader = csv.DictReader(f)
    for row in reader:
        topic = row.get("topic", "")
        DASHBOARD_POSTS.append({
            "time": row.get("id", ""),
            "platform": topic or "Twitter",
            "lang": "EN",
            "sentiment": row.get("model_label", "Neutral"),
            "text": row.get("text", ""),
            "topic": topic
        })

print("Sample topics:")
for p in DASHBOARD_POSTS[:20]:
    print(repr(p.get("topic")))


# Hugging Face sentiment pipeline (English only to start)
sentiment_pipeline = pipeline("sentiment-analysis")

import re

def clean_text(text: str) -> str:
    """
    Very simple cleaner for social posts:
    - remove URLs
    - remove @mentions and hashtags
    - lowercase
    - collapse extra spaces
    """
    if not isinstance(text, str):
        return ""

    text = text.lower()
    # remove urls
    text = re.sub(r"http\S+|www\.\S+", "", text)
    # remove @mentions and #hashtags
    text = re.sub(r"[@#]\w+", "", text)
    # remove extra spaces
    text = re.sub(r"\s+", " ", text).strip()
    return text

def analyze_posts_sentiment(posts):
    """
    posts: list of dicts with at least a 'text' field.
    Returns counts of POSITIVE/NEGATIVE/NEUTRAL.
    """
    MAX_CHARS = 300
    texts = []
    for p in posts:
        cleaned = clean_text(p["text"])
        if len(cleaned) > MAX_CHARS:
            cleaned = cleaned[:MAX_CHARS]
        texts.append(cleaned)

    results = sentiment_pipeline(texts)


    pos = neg = neu = 0
    for p, r in zip(posts, results):
        label = r["label"].upper()
        # Optional: attach model label to each post
        p["model_label"] = label
        p["model_score"] = float(r["score"])

        if "POS" in label:
            pos += 1
        elif "NEG" in label:
            neg += 1
        else:
            neu += 1

    total = max(len(posts), 1)
    return {
        "positive_pct": round(100 * pos / total),
        "negative_pct": round(100 * neg / total),
        "neutral_pct": round(100 * neu / total)
    }


@app.route("/api/overview", methods=["GET"])
def overview():
    brand = request.args.get("brand", "brandA")
    language = request.args.get("lang", "all")  # language param for future use

    brand_data = DUMMY_DASHBOARD_DATA.get(brand, DUMMY_DASHBOARD_DATA["brandA"])
    # For now only "all" is used; later you can add en/es/hi inside brand_data
    config = brand_data.get("all")

    return jsonify(config)
@app.route("/api/posts", methods=["GET"])
def posts():
    brand = request.args.get("brand", "brandA")
    lang = request.args.get("lang", "all")

    keyword = BRAND_KEYWORDS.get(brand)
    if keyword:
        filtered = [
            p for p in DASHBOARD_POSTS
            if keyword in (p.get("topic", "").lower() + " " + p.get("text", "").lower())
        ]
    else:
        filtered = DASHBOARD_POSTS

    print("brand:", brand, "keyword:", keyword, "filtered_count:", len(filtered))
    return jsonify(filtered[:200])


@app.route("/api/aggregate", methods=["GET"])
def aggregate():
    brand = request.args.get("brand", "brandA")
    lang = request.args.get("lang", "all")

    keyword = BRAND_KEYWORDS.get(brand)
    if keyword:
        posts = [
            p for p in DASHBOARD_POSTS
            if keyword in (p.get("topic", "").lower() + " " + p.get("text", "").lower())
        ]
    else:
        posts = DASHBOARD_POSTS

    posts = posts[:500]
    agg = analyze_posts_sentiment(posts)
    print("aggregate brand:", brand, "keyword:", keyword, "count:", len(posts))
    return jsonify(agg)


@app.route("/api/analyze", methods=["POST"])
def analyze():
    data = request.get_json()
    text = data.get("text", "")
    if not text.strip():
        return jsonify({"error": "text is required"}), 400

    cleaned = clean_text(text)
    result = sentiment_pipeline(cleaned)[0]
    return jsonify({
        "label": result["label"],
        "score": float(result["score"]),
        "cleaned_text": cleaned
    })

print("Registered routes:")
for rule in app.url_map.iter_rules():
    print(rule)
if __name__ == "__main__":
    app.run(debug=True, port=5000)
