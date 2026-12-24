class DevFlowException(Exception):
    """Base class for expected errors.

    Invariant: status_code is a 4xx or 5xx HTTP status.
    """

    def __init__(self, message: str, status_code: int, error_code: str = "REQUEST_FAILED"):
        assert 400 <= status_code < 600, "status_code must be an HTTP error"
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.error_code = error_code
