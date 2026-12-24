
"""A tiny in-memory stand-in for Firestore, for testing service functions.

Supports:
- collection().document()
- get(), set(), update(), delete()
- where() with ==, !=, in and array_contains
- add()
- batch().update() and commit()

Not a full Firestore emulator.
"""

import copy
import itertools

from google.api_core.exceptions import AlreadyExists

from google.cloud.firestore_v1.transforms import ArrayRemove, ArrayUnion


class FakeSnapshot:
    def __init__(self, ref, data):
        self.reference = ref
        self.id = ref.id
        self._data = data
        self.exists = data is not None

    def to_dict(self):
        return copy.deepcopy(self._data)


class FakeDocument:
    def __init__(self, store, name, doc_id):
        self._store = store
        self._name = name
        self.id = doc_id

    def get(self):
        return FakeSnapshot(
            self,
            self._store[self._name].get(self.id)
        )

    def create(self, data):
        if self.id in self._store[self._name]:
            raise AlreadyExists("Document already exists")
        self.set(data)

    def set(self, data):
        self._store[self._name][self.id] = copy.deepcopy(data)

    def update(self, data):
        document = self._store[self._name][self.id]

        for field, value in copy.deepcopy(data).items():
            if "." in field:
                parent, key = field.split(".", 1)
                document.setdefault(parent, {})[key] = value
                continue

            current = document.get(field) or []

            if isinstance(value, ArrayUnion):
                document[field] = (
                    current
                    + [v for v in value.values if v not in current]
                )

            elif isinstance(value, ArrayRemove):
                document[field] = [
                    v for v in current if v not in value.values
                ]

            else:
                document[field] = value

    def delete(self):
        self._store[self._name].pop(self.id, None)


class FakeQuery:
    def __init__(self, store, name, filters=(), max_results=None):
        self._store = store
        self._name = name
        self._filters = tuple(filters)
        self._max_results = max_results

    def where(self, field, op, value):
        return FakeQuery(
            self._store,
            self._name,
            self._filters + ((field, op, value),),
            self._max_results
        )

    def limit(self, count):
        return FakeQuery(
            self._store,
            self._name,
            self._filters,
            count
        )

    def _matches(self, data):
        for field, op, value in self._filters:
            actual = data.get(field)

            if op == "==" and actual != value:
                return False

            if op == "!=" and actual == value:
                return False

            if op == "in" and actual not in value:
                return False

            if op == "array_contains" and value not in (actual or []):
                return False

        return True

    def stream(self):
        results = [
            FakeSnapshot(
                FakeDocument(self._store, self._name, doc_id),
                data
            )
            for doc_id, data in list(
                self._store[self._name].items()
            )
            if self._matches(data)
        ]

        if self._max_results is not None:
            return results[:self._max_results]

        return results


class FakeBatch:
    def __init__(self):
        self.operations = []

    def update(self, reference, data):
        self.operations.append((reference, data))

    def commit(self):
        for reference, data in self.operations:
            reference.update(data)

        self.operations.clear()


class FakeFirestore:
    def __init__(self, **collections):
        self._store = {
            name: copy.deepcopy(docs)
            for name, docs in collections.items()
        }

        self._ids = itertools.count(1)

    def collection(self, name):
        self._store.setdefault(name, {})
        return FakeCollection(self, name)

    def batch(self):
        return FakeBatch()


class FakeCollection(FakeQuery):
    def __init__(self, db, name):
        super().__init__(db._store, name)
        self._db = db

    def document(self, doc_id=None):
        return FakeDocument(
            self._store,
            self._name,
            doc_id or f"auto-{next(self._db._ids)}"
        )

    def add(self, data):
        reference = self.document()
        reference.set(data)

        return None, reference
