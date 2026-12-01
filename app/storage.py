import re
from pathlib import Path

from app.logger import logger


DOCS_DIR = Path('docs')
DOCS_DIR.mkdir(exist_ok=True)

# Substring -> term mappings (Russian stems match user queries, keep as is)
ACTION_KEYWORDS = {
    'get': ['получ', 'прочит', 'профиль', 'profile', 'данные о', 'информация о', 'посмотреть'],
    'create': ['созда', 'добав', 'новая', 'новый', 'сделать'],
    'delete': ['удали', 'удал', 'удаление', 'уничтож', 'remove'],
    'update': ['обнов', 'измени', 'измен', 'статус', 'редактируй', 'edit']
}

ENTITY_KEYWORDS = {
    'user': ['пользовател', 'user', 'юзер', 'аккаунт'],
    'task': ['задач', 'task', 'дело', 'todo'],
    'profile': ['профил', 'profile', 'личн', 'инфо о себе']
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
