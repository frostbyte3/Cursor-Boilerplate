# BuzBiz Platform – Docker and app orchestration
# Use: make [target]. Default: make help
# Requires Docker Compose V2 (docker compose).

.PHONY: help up down build logs ps full-up full-down migrate migrate-deploy studio run install clean

# Default: show help
help:
	@echo "BuzBiz Platform – make targets"
	@echo ""
	@echo "Docker (database only by default):"
	@echo "  make up          Start Postgres in the background"
	@echo "  make down        Stop and remove Postgres (keeps volume)"
	@echo "  make build       Build the app image"
	@echo "  make logs        Tail db logs"
	@echo "  make ps          List running compose services"
	@echo ""
	@echo "Full stack (app + db):"
	@echo "  make full-up     Start db + app (profile: full)"
	@echo "  make full-down   Stop full stack"
	@echo ""
	@echo "Database:"
	@echo "  make migrate     Run Prisma migrations (dev)"
	@echo "  make migrate-deploy  Apply migrations (production/CI)"
	@echo "  make studio      Open Prisma Studio"
	@echo ""
	@echo "App:"
	@echo "  make run         Run app locally (npm start)"
	@echo "  make install    npm install"
	@echo "  make clean       Remove node_modules, dist, .env from gitignore list"

# Docker: start Postgres only
up:
	docker compose up -d

# Docker: stop Postgres
down:
	docker compose down

# Docker: build AI server image
build:
	docker compose build ai

# Docker: db logs
logs:
	docker compose logs -f db

# Docker: list services
ps:
	docker compose ps

# Full stack: start db + app
full-up:
	docker compose --profile full up -d

# Full stack: stop
full-down:
	docker compose --profile full down

# Prisma: migrate dev
migrate:
	npm run db:migrate

# Prisma: migrate deploy (CI/production)
migrate-deploy:
	npm run db:migrate:deploy

# Prisma: Studio
studio:
	npm run db:studio

# Run app locally (expects db via make up and DATABASE_URL in .env)
run:
	npm start

# Install dependencies
install:
	npm install

# Clean build artifacts (optional)
clean:
	rm -rf node_modules dist
