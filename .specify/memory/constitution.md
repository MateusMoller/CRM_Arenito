<!--
Sync Impact Report
Version change: template -> 1.0.0
Modified principles:
- Placeholder principles -> I. Arenitos Moller CRM Scope
- Placeholder principles -> II. WhatsApp-First Client Communication
- Placeholder principles -> III. Order, Production, and Stock Integrity
- Placeholder principles -> IV. Secure Multi-User Access
- Placeholder principles -> V. Auditable Incremental Delivery
Added sections:
- Product Constraints
- Development Workflow
Removed sections:
- Placeholder Section 2
- Placeholder Section 3
Templates requiring updates:
- .specify/templates/plan-template.md: updated
- .specify/templates/spec-template.md: updated
- .specify/templates/tasks-template.md: updated
- .specify/templates/commands/*.md: not present
Follow-up TODOs:
- Fix encoding/parsing issue in .specify/extensions/git/scripts/powershell/initialize-repo.ps1
-->
# CRM Arenito Constitution

## Core Principles

### I. Arenitos Moller CRM Scope

The system MUST serve Arenitos Moller as a company-specific operational CRM,
not as a generic multi-tenant SaaS. Features MUST support the company's client
relationships, WhatsApp conversations, orders, production flow, and inventory
decisions. Generic abstractions are allowed only when they simplify this scope
without hiding business rules that users need to understand.

Rationale: The product is intended for one business, so domain clarity and
operational fit are more important than broad configurability.

### II. WhatsApp-First Client Communication

Client communication MUST be centered on WhatsApp. Every relevant client record
MUST be linkable to a WhatsApp phone number, conversation history, and orders
created from or referenced by that conversation. Incoming and outgoing messages
MUST preserve direction, timestamp, customer association when known, and external
provider identifiers when available.

Rationale: WhatsApp is the primary communication channel with customers and must
remain connected to CRM and order workflows.

### III. Order, Production, and Stock Integrity

Orders MUST be tied to customers and MUST move through a controlled production
sequence represented by kanban states. Inventory reservations, releases, and
final stock deductions MUST be transactionally consistent with order item and
order status changes. The system MUST block or clearly surface any order action
that would exceed available stock or compromise committed customer orders.

Rationale: Production planning and customer commitments depend on reliable stock
availability and status transitions.

### IV. Secure Multi-User Access

The application MUST require authenticated access for all operational modules.
Users MUST be assigned either ADMIN or Colaborador roles. ADMIN users MAY manage
users, configuration, inventory corrections, and privileged operational actions.
Colaborador users MAY perform daily CRM, chat, order, production, and stock
operations only within the permissions explicitly granted by policy. Database
policies, server routes, and UI affordances MUST enforce the same authorization
model.

Rationale: Multiple employees will use the app, and security cannot rely on UI
visibility alone.

### V. Auditable Incremental Delivery

Every feature MUST be delivered as a testable business slice with clear user
journeys, acceptance criteria, and verification steps. Changes that touch
authentication, authorization, WhatsApp integration, order status transitions,
or inventory accounting MUST include focused validation of the affected workflow.
Operational failures SHOULD produce actionable error messages and preserve enough
context for troubleshooting.

Rationale: The CRM affects customer communication and production commitments, so
small verified increments reduce operational risk.

## Product Constraints

The primary application MUST be a web CRM with authenticated routes for dashboard,
customers, WhatsApp chat, orders/production kanban, and inventory. The UI MUST use
Portuguese business terminology suitable for Arenitos Moller. Customer, order,
message, product, and stock data MUST be persisted in the project database.

WhatsApp integration MUST isolate provider credentials on the server side and
MUST validate webhook inputs before persisting messages. Any outbound WhatsApp
operation MUST record the intended message locally even when the provider call
fails, while surfacing the delivery failure to the user or logs.

Inventory availability MUST be computed from total stock minus reserved stock.
Production kanban changes MUST not silently bypass inventory reservation,
release, or deduction rules. Cancelled and delivered orders MUST have explicit
stock effects.

## Development Workflow

Specifications MUST prioritize independently testable user stories in this order
unless a documented exception is approved: secure access and roles; customer and
WhatsApp communication; order creation and production kanban; inventory control;
dashboard and reporting.

Implementation plans MUST document the real project structure, Supabase schema
or migrations affected, client/server boundaries, authorization gates, and
verification commands. Tasks MUST separate foundational security and schema work
from user-facing slices so that no operational module is implemented before
authentication, roles, and row-level security expectations are addressed.

Before release or handoff, the responsible agent or developer MUST run the
available static checks and, when a web UI is changed, perform a browser
verification of the affected route.

## Governance

This constitution supersedes conflicting project guidance for CRM scope,
security, WhatsApp communication, order production flow, and inventory integrity.
Amendments require a documented rationale, an explicit semantic version change,
and updates to any affected Spec Kit templates or runtime guidance.

Versioning policy:
- MAJOR: Removes or redefines a core principle or changes the security model.
- MINOR: Adds a principle, product constraint, or mandatory workflow gate.
- PATCH: Clarifies wording without changing obligations.

Compliance review is required during specification, planning, task generation,
implementation review, and before deployment. Any intentional violation MUST be
listed in the implementation plan with the business reason, risk, and simpler
alternative considered.

**Version**: 1.0.0 | **Ratified**: 2026-06-11 | **Last Amended**: 2026-06-11
