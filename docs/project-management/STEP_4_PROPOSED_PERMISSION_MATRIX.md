# RasaLanka 2.0 — Proposed Admin Role-Permission Matrix (pending owner approval)

Status: PROPOSED ONLY. No permissions granted.

## Roles

- super_admin
- content_admin
- support_admin
- customer (no admin permissions)

## Proposed permissions (not granted)

- recipes.view, recipes.create, recipes.update, recipes.archive, recipes.publish
- ingredients.view, ingredients.create, ingredients.update
- categories.view, categories.update_display
- media.view, media.upload, media.publish
- customers.view, customers.suspend
- dashboard.view
- settings.view, settings.update
- audit.view

## Proposed mapping

- super_admin: all listed
- content_admin: recipe/ingredient/category/media permissions
- support_admin: customers.view, dashboard.view, audit.view

Owner approval required before granting.
