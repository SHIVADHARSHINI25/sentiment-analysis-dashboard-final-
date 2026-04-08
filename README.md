Here is a concise `README.md` of my project.
# Sentiment Insight Dashboard

An interactive **sentiment analysis dashboard** that lets users upload a CSV of text data, run ML‑based sentiment analysis, and explore the results through rich visualizations.[1]

## Features

- **CSV upload workflow** – users upload a dataset of text (tweets/reviews/comments) before accessing analytics.[1]
- **Automatic sentiment analysis** – Python + Hugging Face transformers classify each row as POSITIVE or NEGATIVE with a confidence score.[1]
- **Interactive dashboards** built with Chart.js:
  - Sentiment distribution bar chart  
  - Score histogram  
  - Score vs text length scatter plot  
  - Sentiment over samples line chart[1]
- **Recent posts table** – shows analyzed posts with platform, language, sentiment badge, and text.[1]
- **Manual text analyzer** – single‑text input box to test the model and log results into a history table.[1]
- **Basic auth UI (frontend only)** – simple login/logout view to simulate a multi‑user app.[1]

## Tech Stack

- **Backend:** Python, Flask, Hugging Face `transformers`, pandas.[1]
- **Frontend:** HTML, CSS, vanilla JavaScript, Chart.js.[1]
- **Model:** Sentiment analysis pipeline from `transformers` (binary sentiment).[1]

## Dataset

- Designed to work with any CSV containing a text column such as `text`, `review`, `comment`, `message`, or `tweet`.[1]
- For demos, uses a Twitter sentiment CSV (`twitter_training_labeled.csv`) included under `data/`.[1]

## Project Structure

```text
project/
├─ app.py                 # Flask API (upload, analyze, overview, aggregate, posts)
├─ requirements.txt       # Python dependencies
├─ static/
│  ├─ index.html          # Main dashboard UI
│  ├─ style.css           # Styling
│  └─ app.js              # Frontend logic + charts
└─ data/
   └─ twitter_training_labeled.csv
```


## How to Run Locally

1. **Clone and install:**

```bash
git clone <your-repo-url>
cd project
python -m venv venv
venv\Scripts\activate  # Windows
# or source venv/bin/activate on Mac/Linux
pip install -r requirements.txt
```

2. **Start the backend:**

```bash
python app.py
```

The API runs at `http://127.0.0.1:5000`.[1]

3. **Open the frontend:**

- Open `static/index.html` directly in your browser, or  
- Serve it with a simple HTTP server (e.g., `python -m http.server` inside `static/`).

4. **Use the app:**

- Log in with any name/email (frontend only).  
- Go to **Upload dataset**, choose a CSV, and click **Upload**.  
- Explore sentiment charts and the sample rows table.[1]

## Future Improvements

- Deploy backend on Render and frontend on GitHub Pages.[2][3]
- Swap in a 3‑class sentiment model (positive/neutral/negative).[4]
- Add database persistence for uploaded runs and user history.


