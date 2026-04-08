import csv
from pathlib import Path
from transformers import pipeline
from app import clean_text  # reuse your function

BASE_DIR = Path(__file__).resolve().parent
INPUT_FILE = BASE_DIR / "data" / "twitter_training.csv"
OUTPUT_FILE = BASE_DIR / "data" / "twitter_training_labeled.csv"

sentiment_pipe = pipeline("sentiment-analysis",model="distilbert/distilbert-base-uncased-finetuned-sst-2-english")

rows_out = []

with open(INPUT_FILE, newline="", encoding="utf-8") as f:
    reader = csv.reader(f)
    for row in reader:
        if len(row) < 4:
            continue
        tweet_id = row[0]
        topic = row[1]
        kaggle_label = row[2]   # Positive / Negative / Neutral / Irrelevant
        text = row[3]

        cleaned = clean_text(text)
        # Truncate very long tweets to avoid 512‑token limit
        MAX_CHARS = 300
        if len(cleaned) > MAX_CHARS:
            cleaned = cleaned[:MAX_CHARS]
        result = sentiment_pipe(cleaned)[0]


        rows_out.append({
            "id": tweet_id,
            "topic": topic,
            "kaggle_label": kaggle_label,
            "text": text,
            "cleaned_text": cleaned,
            "model_label": result["label"],
            "model_score": result["score"]
        })

fieldnames = ["id", "topic", "kaggle_label", "text", "cleaned_text", "model_label", "model_score"]

with open(OUTPUT_FILE, "w", newline="", encoding="utf-8") as f:
    writer = csv.DictWriter(f, fieldnames=fieldnames)
    writer.writeheader()
    writer.writerows(rows_out)

print("Saved:", OUTPUT_FILE)
