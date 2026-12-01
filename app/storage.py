import re
from pathlib import Path

from app.logger import logger


DOCS_DIR = Path('docs')
DOCS_DIR.mkdir(exist_ok=True)

# Substring -> term mappings (Russian stems match user queries, keep as is)
ACTION_KEYWORDS = {
    'get': ['получ', 'прочит', 'профиль', 'profile', 'данные о', 'информация о', 'посмотреть',
            'get', 'fetch', 'retriev', 'list', 'read', 'view', 'show'],
    'create': ['созда', 'добав', 'новая', 'новый', 'сделать',
               'creat', 'add', 'new'],
    'delete': ['удали', 'удал', 'удаление', 'уничтож', 'remove',
               'delet', 'destroy'],
    'update': ['обнов', 'измени', 'измен', 'статус', 'редактируй', 'edit',
               'updat', 'modif', 'chang', 'patch']
}

# Checked in order: more specific entities first, so "tasks of a user" maps to task
ENTITY_KEYWORDS = {
    'task': ['задач', 'task', 'дело', 'todo'],
    'profile': ['профил', 'profile', 'личн', 'инфо о себе'],
    'user': ['пользовател', 'user', 'юзер', 'аккаунт', 'account']
}


def _slugify(text: str) -> str:
    """Convert a query into a file name of the form action_entity."""
    text = text.lower()

    # Detect the action
    action = 'api'
    for act, keywords in ACTION_KEYWORDS.items():
        if any(kw in text for kw in keywords):
            action = act
            break  # use the first match (priority logic can be changed)

    # Detect the entity
    entity = None
    for ent, keywords in ENTITY_KEYWORDS.items():
        if any(kw in text for kw in keywords):
            entity = ent
            break

    # Build the name
    if entity:
        return f"{action}_{entity}"
    return action


def save_document(content: str, query: str) -> str:
    base_name = _slugify(query)
    # Strip any unexpected characters
    base_name = re.sub(r'[^a-z0-9_]', '', base_name)
    if not base_name:
        base_name = 'api_doc'

    counter = 0
    while True:
        suffix = f'_{counter}' if counter else ''
        file_path = DOCS_DIR / f'{base_name}{suffix}.md'
        try:
            with file_path.open('x', encoding='utf-8') as f:
                f.write(content.strip())
            break
        except FileExistsError:
            counter += 1

    logger.info(f'Document saved: {file_path}')
    return str(file_path)


DOC_NAME_PATTERN = re.compile(r'^[A-Za-z0-9][A-Za-z0-9_-]{0,99}$')


def _doc_path(name: str) -> Path:
    """
    Resolve a document name (with or without .md) to a path inside docs/.
    Raises ValueError for names that could escape docs/ or contain unexpected characters.
    """
    stem = name[:-3] if name.endswith('.md') else name
    if not DOC_NAME_PATTERN.match(stem):
        raise ValueError(f'Invalid document name: {name}')
    return DOCS_DIR / f'{stem}.md'


def list_documents() -> list[dict]:
    """Return the name, title (first line) and size of every document in docs/, sorted by name."""
    documents = []
    for file_path in sorted(DOCS_DIR.glob('*.md')):
        content = file_path.read_text(encoding='utf-8')
        first_line = content.strip().splitlines()[0] if content.strip() else ''
        documents.append({
            'name': file_path.stem,
            'title': first_line.lstrip('#').strip(),
            'size': len(content.encode('utf-8'))
        })
    return documents


def read_document(name: str) -> tuple[str, str]:
    """
    Return (file_path, content) of an existing document.
    Raises ValueError for an invalid name and FileNotFoundError if it does not exist.
    """
    file_path = _doc_path(name)
    if not file_path.is_file():
        raise FileNotFoundError(str(file_path))
    return str(file_path), file_path.read_text(encoding='utf-8')


def update_document(name: str, content: str) -> str:
    """
    Overwrite an existing document and return its path.
    Raises ValueError for an invalid name and FileNotFoundError if it does not exist.
    """
    file_path = _doc_path(name)
    if not file_path.is_file():
        raise FileNotFoundError(str(file_path))
    file_path.write_text(content.strip(), encoding='utf-8')
    logger.info(f'Document updated: {file_path}')
    return str(file_path)
