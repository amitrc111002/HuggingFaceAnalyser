from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from transformers import pipeline
from sentence_transformers import SentenceTransformer, util
import numpy as np

from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="Hugging Face Analysis Dashboard")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

print("Loading models...please wait...")

summarizer = pipeline("summarization", model = "facebook/bart-large-cnn")
classifier = pipeline("sentiment-analysis", model="distilbert-base-uncased-finetuned-sst-2-english")
ner_tagger = pipeline("ner", aggregation_strategy = "simple")
similarity_model = SentenceTransformer('all-MiniLM-L6-v2')

print("The models have been loaded!!!")

class TextRequest(BaseModel):
    text: str

class SimilarityRequest(BaseModel):
    text: str

GENERIC_GREETINGS = ["hi", "hello", "hey", "how are you", "greetings", "good morning", "good afternoon", "good evening"]
GREETING_RESPONSE = "Hello! I am your Hugging Face Analysis Assistant. How can I help you today? Please provide a longer text for a detailed summary and sentiment analysis."
SHORT_TEXT_PROMPT = "The text you provided is quite short. Could you please provide a longer paragraph or sentence so I can perform a meaningful analysis for you?"

@app.post("/analyze")
async def analyze_text(request: TextRequest):
    content = request.text.strip()
    content_lower = content.lower().rstrip("?.!")

    if content_lower in GENERIC_GREETINGS:
        return {
            "summary": GREETING_RESPONSE,
            "sentiment": {"label": "NEUTRAL", "score": 1.0},
            "entities": []
        }

    words = content.split()
    if len(words) < 5:
        return {
            "summary": SHORT_TEXT_PROMPT,
            "sentiment": {"label": "NEUTRAL", "score": 1.0},
            "entities": []
        }

    summary = summarizer(content, max_length = 130, min_length = 30, do_sample = False)
    sentiment = classifier(content)
    entities = ner_tagger(content)

    clean_entities = [
        {"word": e["word"], "entity": e["entity_group"], "score": round(float(e["score"]),2)}
        for e in entities
    ]

    return {
        "summary": summary[0]["summary_text"],
        "sentiment": sentiment[0],
        "entities": clean_entities
    }

@app.post("/similarity")
async def check_similarity(request: SimilarityRequest):
    segments = [s.strip() for s in request.text.split(",") if s.strip()]
    
    if len(segments) < 2:
        raise HTTPException(status_code=400, detail="Please provide at least two sentences or questions separated by commas.")

    is_questions = all(s.endswith('?') for s in segments)
    
    embeddings = similarity_model.encode(segments, convert_to_tensor=True)
    cosine_scores = util.cos_sim(embeddings, embeddings)
    
    num_segments = len(segments)
    scores_matrix = cosine_scores.cpu().numpy()
    
    results = {
        "is_questions": is_questions,
        "segments": segments,
        "most_similar": None,
        "most_unrelated": None,
        "similar_pairs": []
    }

    # Find most similar pair
    max_score = -1
    most_similar_pair = (None, None)
    
    for i in range(num_segments):
        for j in range(i + 1, num_segments):
            score = float(scores_matrix[i][j])
            if score > max_score:
                max_score = score
                most_similar_pair = (segments[i], segments[j])
            
            if is_questions and score > 0.95:
                results["similar_pairs"].append({
                    "pair": (segments[i], segments[j]),
                    "score": round(score, 4)
                })

    results["most_similar"] = {
        "pair": most_similar_pair,
        "score": round(max_score, 4)
    }

    # Find most unrelated (minimum average similarity to all others)
    avg_similarities = []
    for i in range(num_segments):
        others_scores = [scores_matrix[i][j] for j in range(num_segments) if i != j]
        avg_similarities.append(np.mean(others_scores))
    
    min_avg_idx = np.argmin(avg_similarities)
    results["most_unrelated"] = {
        "text": segments[min_avg_idx],
        "score": round(float(avg_similarities[min_avg_idx]), 4)
    }

    return results

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)