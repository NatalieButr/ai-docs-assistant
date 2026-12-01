from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient

from app import storage
from app.main import app
from app.rag import SearchHit
from app.settings import settings


VALID_DOC = (
    '### GET /api/v1/orders\n'
    '**Description**: Returns the list of orders.\n'
    '**Parameters**: none\n'
    '**Response**:\n'
    '```json\n'
    '[{"id": 1, "status": "new"}]\n'
    '```'
)


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setattr(settings, 'HISTORY_DB_PATH', str(tmp_path / 'history.db'))
    docs_dir = tmp_path / 'docs'
    docs_dir.mkdir()
    (docs_dir / 'get_orders.md').write_text(VALID_DOC, encoding='utf-8')
    monkeypatch.setattr(storage, 'DOCS_DIR', docs_dir)
    with patch('app.main.initialize_rag_from_docs'), patch('app.main.client.close'):
        with TestClient(app) as test_client:
            yield test_client


# === History ===

def test_history_is_empty_on_start(client):
    response = client.get('/history')
    assert response.status_code == 200
    assert response.json() == []


def test_search_is_recorded_with_score(client):
    hit = SearchHit(content=VALID_DOC, source='docs/get_orders.md', score=0.83)
    with patch('app.main.search_with_score', return_value=hit):
        client.post('/search', json={'query': 'list of orders'})
    with patch('app.main.search_with_score', return_value=None):
        client.post('/search', json={'query': 'unknown endpoint'})

    items = client.get('/history').json()
    assert [item['query'] for item in items] == ['unknown endpoint', 'list of orders']
    assert items[0]['result'] is None and items[0]['score'] is None
    assert items[1]['type'] == 'search'
    assert items[1]['result'] == VALID_DOC
    assert items[1]['score'] == pytest.approx(0.83)
    assert items[1]['created_at']


def test_generate_is_recorded(client):
    with (
        patch('app.main.search_with_score', return_value=None),
        patch('app.main.generate_and_validate_documentation', return_value=VALID_DOC),
        patch('app.main.save_document', return_value='docs/get_orders.md'),
        patch('app.main.add_document_to_index', return_value=True)
    ):
        client.post('/generate', json={'query': 'list of orders'})
    with (
        patch('app.main.search_with_score', return_value=None),
        patch('app.main.generate_and_validate_documentation', return_value=None)
    ):
        client.post('/generate', json={'query': 'bad request'})

    items = client.get('/history', params={'type': 'generate'}).json()
    assert len(items) == 2
    assert items[0]['result'] == 'The document did not pass validation.'
    assert items[1]['result'] == VALID_DOC


def test_history_filter_and_limit(client):
    with patch('app.main.search_with_score', return_value=None):
        for i in range(3):
            client.post('/search', json={'query': f'query {i}'})
    assert len(client.get('/history', params={'limit': 2}).json()) == 2
    assert client.get('/history', params={'type': 'generate'}).json() == []
    assert client.get('/history', params={'type': 'other'}).status_code == 422


def test_history_failure_does_not_break_search(client, monkeypatch):
    monkeypatch.setattr(settings, 'HISTORY_DB_PATH', '/nonexistent/dir/\0/history.db')
    with patch('app.main.search_with_score', return_value=None):
        response = client.post('/search', json={'query': 'profile'})
    assert response.status_code == 200


# === Documents ===

def test_list_documents(client):
    response = client.get('/documents')
    assert response.status_code == 200
    assert response.json() == [{'name': 'get_orders', 'title': 'GET /api/v1/orders', 'size': len(VALID_DOC)}]


@pytest.mark.parametrize('name', ['get_orders', 'get_orders.md'])
def test_get_document(client, name):
    response = client.get(f'/documents/{name}')
    assert response.status_code == 200
    assert response.json()['name'] == 'get_orders'
    assert response.json()['content'] == VALID_DOC


def test_get_missing_document(client):
    assert client.get('/documents/missing').status_code == 404


@pytest.mark.parametrize('name', ['..%2F.env', '.hidden', 'a%20b'])
def test_invalid_document_name(client, name):
    assert client.get(f'/documents/{name}').status_code in (400, 404)


def test_update_document_reindexes(client):
    new_content = VALID_DOC.replace('Returns the list of orders.', 'Returns all orders of the user.')
    with patch('app.main.add_document_to_index', return_value=True) as index:
        response = client.put('/documents/get_orders', json={'content': new_content + '\n\n'})
    assert response.status_code == 200
    assert response.json()['content'] == new_content
    assert (storage.DOCS_DIR / 'get_orders.md').read_text(encoding='utf-8') == new_content
    index.assert_called_once_with(str(storage.DOCS_DIR / 'get_orders.md'))


def test_update_document_rejects_invalid_format(client):
    with patch('app.main.add_document_to_index') as index:
        response = client.put('/documents/get_orders', json={'content': 'just some text'})
    assert response.status_code == 422
    assert (storage.DOCS_DIR / 'get_orders.md').read_text(encoding='utf-8') == VALID_DOC
    index.assert_not_called()


def test_update_document_rejects_broken_json(client):
    broken = VALID_DOC.replace('"new"}]', '"new"')
    with patch('app.main.add_document_to_index') as index:
        response = client.put('/documents/get_orders', json={'content': broken})
    assert response.status_code == 422
    index.assert_not_called()


def test_update_missing_document(client):
    with patch('app.main.add_document_to_index') as index:
        response = client.put('/documents/missing', json={'content': VALID_DOC})
    assert response.status_code == 404
    index.assert_not_called()


def test_update_document_indexing_failed(client):
    with patch('app.main.add_document_to_index', return_value=False):
        response = client.put('/documents/get_orders', json={'content': VALID_DOC})
    assert response.status_code == 503
