import sys
import types
from unittest.mock import MagicMock

# Tests must not need serviceAccountKey.json or touch the real database.
fake_firebase = types.ModuleType("app.core.firebase")
fake_firebase.db = MagicMock()
sys.modules["app.core.firebase"] = fake_firebase