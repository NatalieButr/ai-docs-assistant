import re
import json
from crewai import Agent, Task, Crew, LLM

from app.logger import logger
from app.settings import settings


# Model for documentation generation
llm = LLM(
    model=settings.OLLAMA_MODEL,
    base_url=settings.ollama_url,
    temperature=0.0,
    timeout=120.0,
    max_tokens=700,
    api_key=settings.API_KEY
)


review_llm = LLM(
    model=settings.OLLAMA_VALIDATOR_MODEL,
    base_url=settings.ollama_url,
    temperature=0,
    reasoning_effort='none',
    timeout=120,
    max_tokens=300,
    api_key=settings.API_KEY
)


def _create_generator_agent():
    return Agent(
        role='API documenter',
        goal='Generate documentation in a strict format.',
        backstory=(
            'You are an API specialist. Always write in English, even if the request is in another language. '
            'Generate documentation ONLY in this format:\n'
            '### METHOD /path\n'
            '**Description**: ... \n'
            '**Parameters**: ... \n'
            '**Response**:\n'
            '```json\n{...}\n```'
        ),
        llm=llm,
        verbose=False,
        allow_delegation=False,
        max_iter=2
    )


def _create_validator_agent():
    return Agent(
        role='Documentation validator',
        goal='Check that the document matches the original request.',
        backstory=(
            'You are a QA engineer. Compare the method, path, parameters and response against the requirements. '
            'Do not add requirements of your own and do not rewrite the document. '
            'If there are no discrepancies, answer valid. Otherwise answer invalid.'
        ),
        llm=review_llm,
        verbose=False,
        allow_delegation=False,
        max_iter=2
    )


def _reject_constant(value):
    raise ValueError(f'Invalid JSON value: {value}')


def check_document_format(content: str) -> bool:
    if not re.match(r'^### (GET|POST|PUT|PATCH|DELETE) /\S+\n', content):
        return False
    required = ['**Description**:', '**Response**:']
    if not all(section in content for section in required):
        return False
    if '**Parameters**:' not in content and '**Path parameters**:' not in content:
        return False
    block = re.search(r'```json\s*\n(.*?)\n```', content, re.DOTALL)
    if block is None:
        return False
    try:
        payload = json.loads(block.group(1), parse_constant=_reject_constant)
    except ValueError:
        return False
    return isinstance(payload, (dict, list))


def generate_and_validate_documentation(query: str) -> str | None:
    """
    Generate documentation, check its format and pass it to the validator model.
    Returns the text if all checks pass, or None if the document is rejected.
    """
    logger.info(f'Starting generation for query: {query}')

    # === Stage 1: Generation ===
    generator = _create_generator_agent()
    gen_task = Task(
        description=f'Create documentation for: {query}',
        expected_output='A document in the strict format. Nothing else.',
        agent=generator
    )
    gen_crew = Crew(agents=[generator], tasks=[gen_task], tracing=False)
    raw_content = str(gen_crew.kickoff()).strip()

    if not raw_content or not check_document_format(raw_content):
        logger.error(f'Generation returned an empty result or invalid format for query: {query}')
        return None

    # === Stage 2: Validation ===
    validator = _create_validator_agent()
    val_task = Task(
        description=f'Original request: {query}\n\nCheck the document:\n\n{raw_content}',
        expected_output='Only "valid" or "invalid", no explanations.',
        agent=validator
    )
    val_crew = Crew(agents=[validator], tasks=[val_task], tracing=False)
    validation_result = str(val_crew.kickoff()).strip().lower()

    if validation_result == 'valid':
        logger.info('Document passed validation')
        return raw_content
    else:
        logger.warning(f'Document failed validation: {validation_result} for query: {query}')
        return None
