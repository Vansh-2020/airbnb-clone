from rest_framework.views import exception_handler


def api_exception_handler(exc, context):
    """Wrap DRF errors in a predictable shape: {"detail": str, "errors": {...}}.

    The frontend shows `detail` in a toast and maps `errors` onto form fields.
    """
    response = exception_handler(exc, context)
    if response is None:
        return None

    data = response.data
    if isinstance(data, dict) and "detail" in data and len(data) == 1:
        response.data = {"detail": str(data["detail"]), "errors": {}}
    elif isinstance(data, dict):
        first_message = _first_message(data)
        response.data = {"detail": first_message or "Something went wrong.", "errors": data}
    elif isinstance(data, list):
        response.data = {"detail": str(data[0]) if data else "Something went wrong.", "errors": {}}
    return response


def _first_message(data):
    for key, value in data.items():
        if isinstance(value, list) and value:
            msg = value[0]
            if isinstance(msg, dict):
                return _first_message(msg)
            return str(msg) if key == "non_field_errors" else f"{key.replace('_', ' ').capitalize()}: {msg}"
        if isinstance(value, str):
            return value
        if isinstance(value, dict):
            return _first_message(value)
    return None
