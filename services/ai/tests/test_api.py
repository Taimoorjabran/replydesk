from typing import List

from fastapi.testclient import TestClient

from app.main import app, get_model


class FakeModel:
    def answer(self, question: str, context: List[str]) -> str:
        return f"We open at 8am [1]. ({len(context)} sources)"


app.dependency_overrides[get_model] = lambda: FakeModel()
client = TestClient(app)


def test_health():
    assert client.get("/health").json() == {"status": "ok"}


def test_ingest_counts_chunks():
    res = client.post(
        "/ingest", json={"workspace_id": "w", "document_id": "d", "text": "One.\n\nTwo."}
    )
    assert res.status_code == 200
    assert res.json() == {"document_id": "d", "chunks": 1}


def test_answer_without_context_hands_off():
    res = client.post("/answer", json={"workspace_id": "w", "question": "Refund?"})
    assert res.json()["handoff"] is True


def test_answer_with_context_uses_model():
    res = client.post(
        "/answer",
        json={"workspace_id": "w", "question": "When do you open?", "context": ["Open 8am-6pm"]},
    )
    body = res.json()
    assert body["handoff"] is False
    assert "8am" in body["answer"]
