from unittest.mock import MagicMock, patch

import pytest
from langchain_core.documents import Document

from app import rag


def _candidates():
    return [
        (Document(page_content='### GET /api/v1/users', metadata={'source': 'docs/get_users.md'}), 0.80),
        (Document(page_content='### GET /api/v1/profile', metadata={'source': 'docs/get_profile.md'}), 0.78),
    ]


@pytest.fixture
def store():
    vector_store = MagicMock()
    vector_store.similarity_search_with_score.return_value = _candidates()
    with patch.object(rag, 'vector_store', vector_store):
        yield vector_store


def test_reranker_changes_top_result(store):
    """Test: the reranker's best candidate wins over the best vector score."""
    ranker = MagicMock()
    ranker.rerank.return_value = [{'id': 1, 'score': 0.97}, {'id': 0, 'score': 0.12}]
    with patch.object(rag, '_get_ranker', return_value=ranker):
        result = rag.search_documentation('user profile')
    assert result == '### GET /api/v1/profile'
    _, kwargs = store.similarity_search_with_score.call_args
    assert kwargs['k'] == rag.settings.RERANK_CANDIDATES


def test_falls_back_to_vector_order_when_reranker_unavailable(store):
    with patch.object(rag, '_get_ranker', return_value=None):
        result = rag.search_documentation('list users')
    assert result == '### GET /api/v1/users'


def test_falls_back_to_vector_order_when_reranker_fails(store):
    ranker = MagicMock()
    ranker.rerank.side_effect = RuntimeError('model error')
    with patch.object(rag, '_get_ranker', return_value=ranker):
        result = rag.search_documentation('list users')
    assert result == '### GET /api/v1/users'


def test_nothing_above_threshold(store):
    store.similarity_search_with_score.return_value = []
    ranker = MagicMock()
    with patch.object(rag, '_get_ranker', return_value=ranker):
        assert rag.search_documentation('unknown endpoint') is None
    ranker.rerank.assert_not_called()


def test_single_candidate_skips_reranker(store):
    store.similarity_search_with_score.return_value = _candidates()[:1]
    ranker = MagicMock()
    with patch.object(rag, '_get_ranker', return_value=ranker):
        assert rag.search_documentation('list users') == '### GET /api/v1/users'
    ranker.rerank.assert_not_called()
