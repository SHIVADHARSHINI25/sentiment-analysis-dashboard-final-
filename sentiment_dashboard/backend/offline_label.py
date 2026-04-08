import csv
from transformers import pipeline
from app import clean_text  # reuse your function

sentiment_pipeline = pipeline("sentiment-analysis")

INPUT = "sample_posts.csv"
OUTPUT = "sample_posts_labeled.csv"

rows = []
with open(INPUT, newline="", encoding="utf-8") as f:
    reader = csv.DictReader(f)
    for row in reader:
        text = row.get("text", "")
        cleaned = clean_text(text)
        result = sentiment_pipeline(cleaned)[0]
        row["cleaned_text"] = cleaned
        row["model_label"] = result["label"]
        row["model_score"] = result["score"]
        rows.append(row)

fieldnames = list(rows[0].keys())
with open(OUTPUT, "w", newline="", encoding="utf-8") as f:
    writer = csv.DictWriter(f, fieldnames=fieldnames)
    writer.writeheader()
    writer.writerows(rows)
