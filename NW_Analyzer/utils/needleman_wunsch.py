import re

VALID_SEQUENCES = {
    "dna":     set("ATCGN"),
    "rna":     set("AUCGN"),
    "protein": set("ACDEFGHIKLMNPQRSTVWYBZXJUO"),
}

def validate_sequence(seq: str, seq_type: str) -> tuple[bool, str]:
    seq = seq.upper().strip()
    if not seq:
        return False, "Sequence cannot be empty."
    if len(seq) > 500:
        return False, "Sequence must be 500 characters or fewer."
    allowed = VALID_SEQUENCES.get(seq_type, set())
    invalid = set(seq) - allowed
    if invalid:
        return False, f"Invalid characters for {seq_type.upper()}: {', '.join(sorted(invalid))}"
    return True, seq


def needleman_wunsch(seq1: str, seq2: str, match: int, mismatch: int, gap: int) -> dict:
    """
    Full Needleman-Wunsch global alignment.
    Returns aligned sequences, score, matrix, traceback path and statistics.
    """
    n, m = len(seq1), len(seq2)

    # ── Initialise scoring matrix and traceback matrix
    score = [[0] * (m + 1) for _ in range(n + 1)]
    trace = [[''] * (m + 1) for _ in range(n + 1)]

    for i in range(1, n + 1):
        score[i][0] = i * gap
        trace[i][0] = 'U'          # Up
    for j in range(1, m + 1):
        score[0][j] = j * gap
        trace[0][j] = 'L'          # Left

    # ── Fill matrix
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            s = match if seq1[i - 1] == seq2[j - 1] else mismatch
            diag  = score[i-1][j-1] + s
            up    = score[i-1][j]   + gap
            left  = score[i][j-1]   + gap

            best = max(diag, up, left)
            score[i][j] = best

            if best == diag:
                trace[i][j] = 'D'  # Diagonal
            elif best == up:
                trace[i][j] = 'U'  # Up
            else:
                trace[i][j] = 'L'  # Left

    # ── Traceback
    aligned1, aligned2, path = [], [], []
    i, j = n, m
    while i > 0 or j > 0:
        path.append((i, j))
        t = trace[i][j]
        if t == 'D':
            aligned1.append(seq1[i - 1])
            aligned2.append(seq2[j - 1])
            i -= 1; j -= 1
        elif t == 'U':
            aligned1.append(seq1[i - 1])
            aligned2.append('-')
            i -= 1
        else:
            aligned1.append('-')
            aligned2.append(seq2[j - 1])
            j -= 1
    path.append((0, 0))
    path_set = set(path)

    aligned1 = ''.join(reversed(aligned1))
    aligned2 = ''.join(reversed(aligned2))

    # ── Build match line
    match_line = []
    matches = mismatches = gaps = 0
    for a, b in zip(aligned1, aligned2):
        if a == '-' or b == '-':
            match_line.append(' ')
            gaps += 1
        elif a == b:
            match_line.append('|')
            matches += 1
        else:
            match_line.append('.')
            mismatches += 1

    total = len(aligned1)
    identity = round((matches / total) * 100, 1) if total else 0.0

    # Serialise matrix for JSON (list of lists)
    matrix_data = []
    for i in range(n + 1):
        row = []
        for j in range(m + 1):
            row.append({
                "value":    score[i][j],
                "in_path":  (i, j) in path_set,
                "is_final": (i == n and j == m),
            })
        matrix_data.append(row)

    return {
        "aligned1":    aligned1,
        "aligned2":    aligned2,
        "match_line":  ''.join(match_line),
        "score":       score[n][m],
        "matrix":      matrix_data,
        "seq1_header": list(seq1),
        "seq2_header": list(seq2),
        "matches":     matches,
        "mismatches":  mismatches,
        "gaps":        gaps,
        "identity":    identity,
        "length":      total,
    }
