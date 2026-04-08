from transformers import pipeline
from flask import Flask, jsonify, request
from flask_cors import CORS
from pathlib import Path
import csv
import io
import pandas as pd  # pip install pandas
import re


BRAND_KEYWORDS = {
    "brandA": "borderlands",
    "brandB": "assassin",
    "brandC": "nvidia"
}

# Global state for uploaded dataset (demo only, resets when server restarts)
UPLOADED_DF = None
UPLOADED_AGG = None
UPLOADED_POSTS = None

app = Flask(__name__)
CORS(app)  # allow frontend (different port) to call this API


# Demo dashboard data used before any CSV is uploaded
DUMMY_DASHBOARD_DATA = {
    "brandA": {
        "all": {
            "healthScore": 82,
            "positive": 64,
            "negative": 21,
            "volume": "12.4k",
            "sentimentTrend": {
                "labels": ["Day -6", "Day -5", "Day -4", "Day -3",
                           "Day -2", "Day -1", "Today"],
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
                "labels": ["Day -6", "Day -5", "Day -4", "Day -3",
                           "Day -2", "Day -1", "Today"],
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
    text = re.sub(r"http\S+|www\.\S+", "", text)
    text = re.sub(r"[@#]\w+", "", text)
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
    global UPLOADED_AGG, UPLOADED_DF

    brand = request.args.get("brand", "brandA")
    language = request.args.get("lang", "all")

    # If CSV uploaded, drive overview from uploaded data
    if UPLOADED_AGG is not None and UPLOADED_DF is not None:
        total_rows = len(UPLOADED_DF)
        health = max(
            0,
            min(100, UPLOADED_AGG["positive_pct"] - UPLOADED_AGG["negative_pct"] // 2)
        )

        scores = UPLOADED_DF["sentiment_score"].tolist()
        idxs = list(range(len(scores)))

        config = {
            "healthScore": health,
            "positive": UPLOADED_AGG["positive_pct"],
            "negative": UPLOADED_AGG["negative_pct"],
            "volume": str(total_rows),
            "sentimentTrend": {
                "labels": [f"Sample {i}" for i in idxs],
                "positive": [int(s * 100) for s in scores],
                "negative": [100 - int(s * 100) for s in scores],
            },
            "languageSplit": [100, 0, 0],
            "emotions": [60, 20, 30, 25, 35, 15, 40, 30]
        }
        return jsonify(config)

    # fallback demo config
    brand_data = DUMMY_DASHBOARD_DATA.get(brand, DUMMY_DASHBOARD_DATA["brandA"])
    config = brand_data.get("all")
    return jsonify(config)


@app.route("/api/posts", methods=["GET"])
def posts():
    global UPLOADED_DF
    brand = request.args.get("brand", "brandA")
    lang = request.args.get("lang", "all")

    # Use uploaded dataset if present
    if UPLOADED_DF is not None:
        rows = []
        text_col = UPLOADED_DF["source_text_col"].iloc[0]
        for idx, row in UPLOADED_DF.iterrows():
            rows.append({
                "time": int(idx),
                "platform": "CSV",
                "lang": "EN",
                "sentiment": str(row.get("sentiment_label", "NEUTRAL")).title(),
                "text": str(row[text_col]),
                "topic": ""
            })
        return jsonify(rows[:200])

    # default demo posts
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
    global UPLOADED_AGG

    brand = request.args.get("brand", "brandA")
    lang = request.args.get("lang", "all")

    if UPLOADED_AGG is not None:
        return jsonify(UPLOADED_AGG)

    keyword = BRAND_KEYWORDS.get(brand)
    if keyword:
        posts_list = [
            p for p in DASHBOARD_POSTS
            if keyword in (p.get("topic", "").lower() + " " + p.get("text", "").lower())
        ]
    else:
        posts_list = DASHBOARD_POSTS

    posts_list = posts_list[:500]
    agg = analyze_posts_sentiment(posts_list)
    print("aggregate brand:", brand, "keyword:", keyword, "count:", len(posts_list))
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


@app.route("/api/upload_csv", methods=["POST"])
def upload_csv():
    global UPLOADED_DF, UPLOADED_AGG, UPLOADED_POSTS

    file = request.files.get("file")
    if not file:
        return jsonify({"error": "file is required"}), 400

    try:
        stream = io.StringIO(file.stream.read().decode("utf-8", errors="ignore"))
        df = pd.read_csv(stream)
    except Exception as e:
        return jsonify({"error": f"could not read CSV: {e}"}), 400

    possible_cols = ["text", "review", "comment", "message", "tweet"]
    text_col = None
    for col in df.columns:
        if col.lower() in possible_cols:
            text_col = col
            break

    if not text_col:
        return jsonify({
            "error": "CSV must contain a text-like column (text/review/comment/message/tweet)"
        }), 400

    sample_df = df.dropna(subset=[text_col]).head(300)
    if sample_df.empty:
        return jsonify({"error": "No non-empty text rows found"}), 400

    posts_for_csv = [{"text": t} for t in sample_df[text_col].tolist()]
    agg = analyze_posts_sentiment(posts_for_csv)

    # per-row scores
    cleaned_texts = [clean_text(p["text"]) for p in posts_for_csv]
    results = sentiment_pipeline(cleaned_texts)

    labels = []
    scores = []
    for r in results:
        label = r["label"].upper()           # POSITIVE / NEGATIVE / ...
        score = float(r["score"])
        labels.append(label)
        scores.append(score)

    sample_df = sample_df.head(len(scores)).copy()
    sample_df["sentiment_label"] = labels
    sample_df["sentiment_score"] = scores
    sample_df["text_len"] = sample_df[text_col].astype(str).str.len()
    sample_df["idx"] = range(len(sample_df))

    UPLOADED_DF = sample_df.copy()
    UPLOADED_DF["source_text_col"] = text_col
    UPLOADED_AGG = agg
    UPLOADED_POSTS = posts_for_csv.copy()

    # build samples for frontend drill‑down and filters
    samples = []
    for _, row in sample_df.iterrows():
        samples.append({
            "label": str(row["sentiment_label"]),      # "POSITIVE"/"NEGATIVE"/"NEUTRAL"
            "score": float(row["sentiment_score"]),    # 0–1
            "text": str(row[text_col])
        })

    # line chart (index vs score)
    line_x = sample_df["idx"].tolist()
    line_y = sample_df["sentiment_score"].tolist()

    # histogram of scores
    hist_bins = [0.0, 0.25, 0.5, 0.75, 1.0]
    hist_counts = []
    for i in range(len(hist_bins) - 1):
        lo, hi = hist_bins[i], hist_bins[i + 1]
        mask = (sample_df["sentiment_score"] >= lo) & (sample_df["sentiment_score"] < hi)
        hist_counts.append(int(mask.sum()))

    scatter_x = sample_df["text_len"].tolist()
    scatter_y = sample_df["sentiment_score"].tolist()

    return jsonify({
        "positive_pct": agg["positive_pct"],
        "negative_pct": agg["negative_pct"],
        "neutral_pct": agg["neutral_pct"],
        "line": {"x": line_x, "y": line_y},
        "histogram": {
            "bins": ["0-0.25", "0.25-0.5", "0.5-0.75", "0.75-1.0"],
            "counts": hist_counts
        },
        "scatter": {"x": scatter_x, "y": scatter_y},
        "samples": samples
    })


print("Registered routes:")
for rule in app.url_map.iter_rules():
    print(rule)


if __name__ == "__main__":
    app.run(debug=True, port=5000)
