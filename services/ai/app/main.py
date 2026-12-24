from typing import List, Optional

from fastapi import Depends, FastAPI
from pydantic import BaseModel, Field

from app.chunking import chunk_text
from app.llm import ChatModel, model_from_env

app = FastAPI(title="ReplyDesk AI service", version="0.1.0")


class IngestRequest(BaseModel):
    workspace_id: str
    document_id: str
    text: str = Field(min_length=1)


class IngestResponse(BaseModel):
    document_id: str
    chunks: int


class AnswerRequest(BaseModel):
    workspace_id: str
    question: str = Field(min_length=1, max_length=4000)
    # Until retrieval from pgvector is wired up, callers may pass context directly.
    context: Optional[List[str]] = None


class AnswerResponse(BaseModel):
    answer: str
    handoff: bool


def get_model() -> ChatModel:
    return model_from_env()


@app.get("/health")
def health() -> dict:
    return {"status": "ok"}


@app.post("/ingest", response_model=IngestResponse)
def ingest(req: IngestRequest) -> IngestResponse:
    chunks = chunk_text(req.text)
    # TODO: embed each chunk and insert into public.kb_chunks for req.workspace_id.
    return IngestResponse(document_id=req.document_id, chunks=len(chunks))


@app.post("/answer", response_model=AnswerResponse)
def answer(req: AnswerRequest, model: ChatModel = Depends(get_model)) -> AnswerResponse:
    # TODO: embed the question and call public.match_kb_chunks for req.workspace_id.
    context = req.context or []
    if not context:
        return AnswerResponse(
            answer="I'm not sure about that one. A team member will follow up shortly.",
            handoff=True,
        )
    text = model.answer(req.question, context)
    return AnswerResponse(answer=text, handoff="not sure" in text.lower())
