# Nebula Notification Service

A microservice that handles real-time notifications for the Nebula chat system. It processes room membership events and sends email and web push notifications to users.

## Features

- Processes room member notifications (join/leave events) from RabbitMQ
- Sends email notifications using Resend API
- Sends web push notifications using VAPID keys
- REST API endpoint for web push subscription management
- JWT-based authentication for secure endpoint access
- Built with TypeScript and Bun runtime

## Architecture

Clean Architecture implementation with clear separation of concerns:

- **Domain Layer**: Business logic and models
- **Application Layer**: Use cases for notification handling
- **Infrastructure Layer**: External integrations (database, email, web push, queue)
- **Interface Layer**: HTTP server and message queue consumer

## Technology Stack

- **Runtime**: Bun 1.1.37+
- **Language**: TypeScript
- **Database**: PostgreSQL
- **Message Queue**: RabbitMQ
- **Email Service**: Resend API
- **Web Push**: Web Push API with VAPID
- **Authentication**: JWT

## Environment Variables

Required environment variables:

```env
# Database
DATABASE_URL=postgres://user:password@localhost:5432/database

# JWT
JWT_SECRET=your-secret-key

# RabbitMQ
RABBIT_URL=amqp://user:password@localhost:5672/vhost
RABBIT_QUEUE=room_member_notifications

# Email (Resend)
RESEND_API_KEY=your-resend-api-key
FROM_EMAIL=noreply@example.com

# Web Push VAPID
WEBPUSH_VAPID_PUBLIC_KEY=your-public-key
WEBPUSH_VAPID_PRIVATE_KEY=your-private-key
WEBPUSH_VAPID_SUBJECT=mailto:admin@example.com

# Server
HTTP_PORT=3010
DEV_MODE=false
```

## Installation

Local development:
```bash
# Install dependencies
bun install

# Copy environment variables
cp .env.example .env

# Start development server
bun run dev
```

## Docker Usage

Pull and run the Docker image:
```bash
# Pull from Docker Hub
docker pull esteban1930/nebula-notification-service:latest

# Run with environment file
docker run --env-file .env esteban1930/nebula-notification-service:latest

# Or run with specific environment variables
docker run \
  -e DATABASE_URL=postgres://... \
  -e JWT_SECRET=... \
  -e RABBIT_URL=... \
  -e RABBIT_QUEUE=room_member_notifications \
  -e RESEND_API_KEY=... \
  -e FROM_EMAIL=noreply@example.com \
  -e WEBPUSH_VAPID_PUBLIC_KEY=... \
  -e WEBPUSH_VAPID_PRIVATE_KEY=... \
  -e WEBPUSH_VAPID_SUBJECT=mailto:admin@example.com \
  -p 3010:3010 \
  esteban1930/nebula-notification-service:latest
```

Docker Compose (for testing):
```bash
docker-compose -f docker-compose.test.yml up --build
```

## API Endpoints

### POST /webpush/subscribe
Register a new web push subscription for a user.

Headers:
- `Authorization: Bearer <jwt_token>`

Body:
```json
{
  "subscription": {
    "endpoint": "https://fcm.googleapis.com/fcm/send/...",
    "keys": {
      "p256dh": "base64-encoded-public-key",
      "auth": "base64-encoded-auth-secret"
    }
  }
}
```

### GET /health
Health check endpoint to verify service status.

## Message Format

The service expects JSON messages on the RabbitMQ queue with the following format:

```json
{
  "user_id": "uuid",
  "room_id": "uuid",
  "action": "joinedroom" | "leftroom"
}
```

## Database Schema

The service requires the `users` table to have these additional columns for web push:

```sql
ALTER TABLE users ADD COLUMN IF NOT EXISTS webpush_endpoint TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS webpush_p256dh TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS webpush_auth TEXT;
```

## VAPID Keys

Generate VAPID keys for web push:
```bash
bunx web-push generate-vapid-keys
```

## Testing

Run unit tests:
```bash
bun test            # or npm run test
bun test:unit       # only unit tests (mocked, no external services)
```

Testing:
- Unit: `bun test`
- Integration (starts Postgres/RabbitMQ via Compose, runs tests locally, then tears down): `bun run test:integration:docker`

## Production Deployment

1. Set all required environment variables
2. Ensure PostgreSQL and RabbitMQ are running
3. Deploy the Docker image
4. Configure your backend service to publish messages to the `room_member_notifications` queue

## License

Private software - Copyright © 2025
