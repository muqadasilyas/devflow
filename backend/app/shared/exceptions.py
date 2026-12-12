
class DevFlowException(Exception):
    def __init__(
        self,
        message: str,
        error_code: str,
        status_code: int
    ):
        self.message = message
        self.error_code = error_code
        self.status_code = status_code

        super().__init__(message)


class ResourceNotFoundException(DevFlowException):
    def __init__(self, message="Resource not found"):
        super().__init__(
            message=message,
            error_code="RESOURCE_NOT_FOUND",
            status_code=404
        )


class PermissionDeniedException(DevFlowException):
    def __init__(self, message="You do not have permission"):
        super().__init__(
            message=message,
            error_code="PERMISSION_DENIED",
            status_code=403
        )


class ConflictException(DevFlowException):
    def __init__(self, message="Resource already exists"):
        super().__init__(
            message=message,
            error_code="RESOURCE_CONFLICT",
            status_code=409
        )
