"""Split documents into overlapping chunks for embedding."""

import re
from typing import List


def chunk_text(text: str, max_chars: int = 1200, overlap: int = 200) -> List[str]:
    """Split text on paragraph boundaries into chunks of at most ``max_chars``.

    Paragraphs longer than ``max_chars`` are split on sentence boundaries, then hard-cut.
    Consecutive chunks share up to ``overlap`` trailing characters so context is not lost.
    """
    if overlap >= max_chars:
        raise ValueError("overlap must be smaller than max_chars")

    paragraphs = [p.strip() for p in re.split(r"\n\s*\n", text) if p.strip()]
    pieces: List[str] = []
    for p in paragraphs:
        if len(p) <= max_chars:
            pieces.append(p)
            continue
        for sentence in re.split(r"(?<=[.!?])\s+", p):
            while len(sentence) > max_chars:
                pieces.append(sentence[:max_chars])
                sentence = sentence[max_chars:]
            if sentence:
                pieces.append(sentence)

    chunks: List[str] = []
    current = ""
    for piece in pieces:
        candidate = f"{current}\n\n{piece}" if current else piece
        if len(candidate) <= max_chars:
            current = candidate
            continue
        chunks.append(current)
        tail = current[-overlap:] if overlap else ""
        fits = tail and len(tail) + len(piece) + 2 <= max_chars
        current = f"{tail}\n\n{piece}" if fits else piece
    if current:
        chunks.append(current)
    return chunks
