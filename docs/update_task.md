### PATCH /api/v1/tasks/{id}
**Description**: Updates the task status.
**Parameters**: `id` (path), `status` (string: "pending", "completed")
**Response**:
```json
{"id": 42, "status": "completed"}
```
