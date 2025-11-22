# Nebula Notification Service

A Clean Architecture notification service for the Nebula chat system that handles room membership events and sends email and web push notifications.

## Architecture

This service follows **Clean Architecture** principles with clear separation of concerns:

- **Domain Layer**: Pure business logic, entities, and use cases
- **Application Layer**: Interfaces (ports) and use case orchestration
- **Infrastructure Layer**: Concrete implementations of ports (PostgreSQL, RabbitMQ, Resend, Web Push)
- **Interface Layer**: HTTP server and queue consumers
- **Composition Root**: Dependency injection and application startup

## Features

- **Event-Driven**: Consumes room membership events from RabbitMQ
- **Multi-Channel Notifications**: Sends both email (via Resend) and web push notifications
- **JWT Authentication**: Secure web push subscription endpoint
- **Clean Architecture**: Testable, maintainable code with dependency inversion
- **TypeScript**: Full type safety and modern ES modules

## Prerequisites

- Bun runtime
- PostgreSQL database
- RabbitMQ message broker
- Resend API key (for email)
- VAPID keys (for web push)

## Setup

### 1. Install Dependencies

```bash
bun install
```

### 2. Environment Configuration

Copy `.env.example` to `.env` and configure your environment variables:

```bash
cp .env.example .env
```

Required environment variables:
- `DATABASE_URL`: PostgreSQL connection string
- `JWT_SECRET`: Secret for JWT token verification
- `RABBIT_URL`: RabbitMQ connection string
- `RESEND_API_KEY`: Resend API key for email
- `FROM_EMAIL`: Sender email address
- `WEBPUSH_VAPID_PUBLIC_KEY`: VAPID public key
- `WEBPUSH_VAPID_PRIVATE_KEY`: VAPID private key
- `WEBPUSH_VAPID_SUBJECT`: VAPID subject email

### 3. Generate VAPID Keys (for Web Push)

```bash
bunx web-push generate-vapid-keys
```

Add the generated keys to your `.env` file.

### 4. Database Setup

Ensure your PostgreSQL database has the required schema:

```sql
CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username        TEXT NOT NULL UNIQUE,
    email           TEXT NOT NULL UNIQUE,
    password_hash   TEXT NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    webpush_endpoint TEXT,
    webpush_p256dh   TEXT,
    webpush_auth     TEXT
);

CREATE TABLE rooms (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name            TEXT NOT NULL,
    visibility      TEXT NOT NULL DEFAULT 'public',
    password_hash   TEXT NULL,
    created_by      UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT chk_room_visibility
        CHECK (visibility IN ('public', 'private'))
);

CREATE TABLE room_members (
    room_id     UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role        TEXT NOT NULL DEFAULT 'member',
    joined_at   TIMESTAMPTZ NOT NULL DEFAULT now(),

    PRIMARY KEY (room_id, user_id),

    CONSTRAINT chk_room_member_role
        CHECK (role IN ('owner', 'member'))
);
```

## Usage

### Development

```bash
bun run dev
```

### Production

```bash
bun run start
```

### Type Checking

```bash
bun run type-check
```

### Testing

The project includes a comprehensive test suite using Bun's built-in test runner:

```bash
# Run all tests
bun test

# Run tests in watch mode
bun run test:watch

# Run only unit tests
bun run test:unit

# Run only integration tests
bun run test:integration

# Run tests with coverage
bun run test:coverage
```

#### Test Structure

```
tests/
├── setup.ts              # Global test configuration
├── unit/                  # Unit tests
│   ├── models.test.ts     # Domain model and mapper tests
│   ├── *.test.ts          # Use case and infrastructure unit tests
└── integration/           # Integration tests
    └── http.test.ts       # HTTP endpoint integration tests
```

#### Clean Architecture Benefits for Testing

The modular design makes testing straightforward:

- **Unit Tests**: Can easily mock repository interfaces and external dependencies
- **Domain Logic**: Pure functions that can be tested in isolation
- **Use Cases**: Business logic tested with mocked infrastructure
- **Integration Tests**: Real HTTP server and database interactions
- **Fast Execution**: Unit tests run in milliseconds with Bun's fast runtime

## API Endpoints

### POST /webpush/subscribe

Register or update a web push subscription for the authenticated user.

**Authentication**: Bearer JWT token in `Authorization` header

**Request Body**:
```json
{
  "subscription": {
    "endpoint": "https://fcm.googleapis.com/fcm/send/...",
    "keys": {
      "p256dh": "base64-encoded-public-key",
      "auth": "base64-encoded-auth-key"
    }
  }
}
```

**Response**:
```json
{
  "status": "ok"
}
```

### GET /health

Health check endpoint.

**Response**:
```json
{
  "status": "ok",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

## Event Processing

The service consumes room membership events from RabbitMQ queue `room_member.notifications`.

**Event Format**:
```json
{
  "user_id": "<uuid>",
  "room_id": "<uuid>",
  "action": "joinedroom" | "leftroom"
}
```

For each event, the service:
1. Validates the event and maps it to domain models
2. Fetches the actor user and room
3. Finds all room members except the actor
4. Sends email notifications to all members
5. Sends web push notifications to members with active subscriptions

## Project Structure

```
src/
  config/           # Environment configuration
  domain/
    models.ts       # Domain entities and DTOs
    ports.ts        # Repository and service interfaces
    usecases/       # Business logic use cases
  infra/
    db/             # PostgreSQL repositories
    email/          # Resend email adapter
    webpush/        # Web Push adapter
    queue/          # RabbitMQ consumer
    auth/           # JWT authentication
    http/           # HTTP server and routes
  app/              # Application module and dependency injection
  main.ts           # Application entry point
```

## License

This project was created using `bun init` in bun v1.2.16. [Bun](https://bun.sh) is a fast all-in-one JavaScript runtime.
