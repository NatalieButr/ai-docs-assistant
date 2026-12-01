### GET /api/v1/tasks
**Description**: Returns the list of tasks for the current user.
**Parameters**: `status` (optional, string: "pending", "completed")
**Response**:
```json
[{"id": 42, "title": "string", "status": "pending"}]
```
