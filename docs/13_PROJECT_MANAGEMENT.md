# Project management

The guest editor starts with a blank Page 1, a project/event title field, a plus control and an empty-canvas Add Device action. The File control advertises export/import/new/reset in a tooltip. The attempted File click did not complete. Page tab tooltips describe open, double-click rename and drag reorder. Guest Share opens a Cloud Diagrams sign-in gate. E02, E09, E10.

End-to-end creation, rename, duplicate, delete, save, autosave, reopen, recovery, import, page add/reorder and cloud project management remain unresolved. There was no reference synthetic diagram with committed nodes or connections.

## Proposed workflow

Give each local draft an ID and each graph mutation a revision. Name and page changes use the same transaction/history model as graph changes. Clone a project to a new draft with new project and entity IDs and remap internal references. Add import preview and clear validation errors. Confirm destructive changes when current recovery history would be lost. List user-owned projects by last edited with a recoverable failure state. Use a consistent revision contract for rename, import, duplicate and delete. See [persistence](14_PERSISTENCE_AND_STORAGE.md), [contracts](11_OBSERVABLE_API_CONTRACTS.md) and [acceptance](23_ACCEPTANCE_CRITERIA.md).
