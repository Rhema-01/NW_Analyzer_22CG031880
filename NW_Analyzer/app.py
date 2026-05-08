from flask import Flask, render_template, request, jsonify, session
from utils.needleman_wunsch import validate_sequence, needleman_wunsch
import json

app = Flask(__name__)
app.secret_key = "nw-analyzer-secret-2024"


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/about")
def about():
    return render_template("about.html")


@app.route("/analyze", methods=["POST"])
def analyze():
    data = request.get_json()

    seq1_raw  = data.get("sequence1", "").strip().upper()
    seq2_raw  = data.get("sequence2", "").strip().upper()
    seq_type  = data.get("seq_type", "dna").lower()

    try:
        match    = int(data.get("match", 1))
        mismatch = int(data.get("mismatch", -1))
        gap      = int(data.get("gap", -2))
    except (ValueError, TypeError):
        return jsonify({"error": "Scoring parameters must be integers."}), 400

    # Clamp values
    if not (-20 <= match <= 20 and -20 <= mismatch <= 0 and -20 <= gap <= 0):
        return jsonify({"error": "Scoring values out of allowed range (-20 to 20)."}), 400

    ok1, result1 = validate_sequence(seq1_raw, seq_type)
    if not ok1:
        return jsonify({"error": f"Sequence 1: {result1}"}), 400

    ok2, result2 = validate_sequence(seq2_raw, seq_type)
    if not ok2:
        return jsonify({"error": f"Sequence 2: {result2}"}), 400

    seq1, seq2 = result1, result2

    if len(seq1) * len(seq2) > 200 * 200:
        return jsonify({"error": "Sequences too long. Max 200 characters each for matrix display."}), 400

    result = needleman_wunsch(seq1, seq2, match, mismatch, gap)
    result["seq1_input"] = seq1
    result["seq2_input"] = seq2
    result["seq_type"]   = seq_type
    result["params"]     = {"match": match, "mismatch": mismatch, "gap": gap}

    return jsonify(result)


if __name__ == "__main__":
    app.run(debug=True, port=5000)
