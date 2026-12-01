import logging
from pathlib import Path


# Create the logs directory if it does not exist
log_dir = Path('logs')
log_dir.mkdir(exist_ok=True)

# Formatter
formatter = logging.Formatter(
    '%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)

# Main logger
logger = logging.getLogger('ai-docs-assistant')
logger.setLevel(logging.INFO)
logger.propagate = False

# 1. File handler (all logs)
app_handler = logging.FileHandler(log_dir / 'app.log', encoding='utf-8')
app_handler.setLevel(logging.INFO)
app_handler.setFormatter(formatter)

# 2. Error file handler (errors only)
error_handler = logging.FileHandler(log_dir / 'errors.log', encoding='utf-8')
error_handler.setLevel(logging.ERROR)
error_handler.setFormatter(formatter)

# 3. Console handler (all logs)
console_handler = logging.StreamHandler()
console_handler.setLevel(logging.INFO)
console_handler.setFormatter(formatter)

# Attach all handlers
logger.addHandler(app_handler)
logger.addHandler(error_handler)
logger.addHandler(console_handler)
