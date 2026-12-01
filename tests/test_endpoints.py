import pytest
from unittest.mock import patch
from fastapi.testclient import TestClient

from app.main import app


@pytest.fixture
def client():
    with patch('app.main.initialize_rag_from_docs'), patch('app.main.client.close'):
        with TestClient(app) as test_client:
            yield test_client


def test_search_existing(client):
    """Test: search for an existing document."""
    with patch('app.main.search_documentation', return_value='### GET /api/v1/profile'):
        response = client.post('/search', json={'query': 'user profile'})
    assert response.status_code == 200
    assert response.json()['found'] is True
    assert 'GET /api/v1/profile' in response.json()['content']


def test_search_not_found(client):
    """Test: search for a non-existent document."""
    with patch('app.main.search_documentation', return_value=None):
        response = client.post('/search', json={'query': 'find a document'})
    assert response.status_code == 200
    assert response.json()['found'] is False


def test_search_unavailable(client):
    with patch('app.main.search_documentation', side_effect=TimeoutError):
        response = client.post('/search', json={'query': 'profile'})
    assert response.status_code == 503


def test_generate_new(client):
    """Test: generate a new document (without writing to disk)."""
    with (
        patch('app.main.search_documentation', return_value=None),
        patch('app.main.generate_and_validate_documentation', return_value='### GET /api/v1/orders'),
        patch('app.main.save_document', return_value='docs/get_orders.md') as save,
        patch('app.main.add_document_to_index', return_value=True) as index
    ):
        response = client.post('/generate', json={'query': 'list of orders'})
    assert response.status_code == 200
    assert response.json()['success'] is True
    assert response.json()['file_path'] == 'docs/get_orders.md'
    save.assert_called_once()
    index.assert_called_once_with('docs/get_orders.md')


def test_generate_rejected(client):
    with (
        patch('app.main.search_documentation', return_value=None),
        patch('app.main.generate_and_validate_documentation', return_value=None),
        patch('app.main.save_document') as save,
        patch('app.main.add_document_to_index') as index
    ):
        response = client.post('/generate', json={'query': 'list of orders'})
    assert response.status_code == 200
    assert response.json()['success'] is False
    save.assert_not_called()
    index.assert_not_called()


def test_indexing_failed(client):
    with (
        patch('app.main.search_documentation', return_value=None),
        patch('app.main.generate_and_validate_documentation', return_value='### GET /api/v1/orders'),
        patch('app.main.save_document', return_value='docs/get_orders.md'),
        patch('app.main.add_document_to_index', return_value=False)
    ):
        response = client.post('/generate', json={'query': 'list of orders'})
    assert response.json()['success'] is False
    assert response.json()['file_path'] == 'docs/get_orders.md'


@pytest.mark.parametrize('status,code', [('healthy', 200), ('unhealthy', 503)])
def test_health_check(client, status, code):
    """Test: health check returns the report and an HTTP status based on the check results."""
    report = {'status': status, 'checks': {'qdrant': status == 'healthy'}}
    with patch('app.main.check_all_services', return_value=report):
        response = client.get('/health')
    assert response.status_code == code
    assert response.json() == report
