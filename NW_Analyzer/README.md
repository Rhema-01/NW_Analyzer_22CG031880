# Needleman-Wunsch Sequence Analyzer

A full-stack web application for global biological sequence alignment using the **Needleman-Wunsch algorithm**, built with Flask and Bootstrap 5.

---

## Features

- **Global alignment** of DNA, RNA, and protein sequences
- Interactive **scoring matrix** with traceback path highlighted
- Colour-coded alignment display (matches, mismatches, gaps)
- Alignment statistics: matches, mismatches, gaps, identity %
- Copy alignment to clipboard
- Download result as `.txt`
- Dark / light mode toggle
- Fully responsive layout

---

## Project Structure

```
project/
├── app.py                     # Flask routes
├── requirements.txt
├── README.md
├── utils/
│   └── needleman_wunsch.py    # Algorithm implementation
├── templates/
│   ├── base.html
│   ├── index.html
│   ├── about.html
└── static/
    ├── css/style.css
    └── js/script.js
```

---

## Setup & Run

```bash
# 1. Clone or download the project
cd project

# 2. (Optional) create a virtual environment
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate

# 3. Install dependencies
pip install -r requirements.txt

# 4. Run the app
python app.py
```

Open your browser at **http://localhost:5000**

---

## Usage

1. Enter two sequences in the text areas
2. Select the sequence type (DNA / RNA / Protein)
3. Set match score, mismatch penalty, and gap penalty
4. Click **Analyze Sequences**
5. View the alignment, scoring matrix, and statistics

### Quick Samples
Use the **DNA / RNA / Protein** quick-sample buttons to auto-fill example sequences.

---

## Algorithm Details

The Needleman-Wunsch algorithm (1970) uses dynamic programming to find the **globally optimal alignment** between two sequences.

| Step | Description |
|------|-------------|
| Initialisation | Fill row 0 and column 0 with cumulative gap penalties |
| Matrix fill | Each cell = max(diagonal + match/mismatch, up + gap, left + gap) |
| Traceback | Follow pointers from bottom-right to (0,0) to reconstruct alignment |

**Complexity:** O(mn) time and space, where m and n are sequence lengths.

---

## Scoring Parameters

| Parameter | Typical Value | Meaning |
|-----------|--------------|---------|
| Match     | +1 to +2     | Reward for identical residues |
| Mismatch  | -1 to -3     | Penalty for substitution |
| Gap       | -2 to -8     | Penalty for insertion/deletion |

---

## License

MIT — free to use, modify, and distribute.
