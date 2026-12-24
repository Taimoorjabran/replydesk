import pytest

from app.chunking import chunk_text


def test_short_text_is_one_chunk():
    assert chunk_text("Hello world.") == ["Hello world."]


def test_chunks_respect_max_size():
    text = "\n\n".join(f"Paragraph {i}. " + "word " * 60 for i in range(20))
    chunks = chunk_text(text, max_chars=500, overlap=100)
    assert len(chunks) > 1
    assert all(len(c) <= 500 for c in chunks)


def test_long_paragraph_is_split():
    text = "x" * 2500
    chunks = chunk_text(text, max_chars=1000, overlap=0)
    assert [len(c) for c in chunks] == [1000, 1000, 500]


def test_overlap_must_be_smaller_than_max():
    with pytest.raises(ValueError):
        chunk_text("abc", max_chars=100, overlap=100)
