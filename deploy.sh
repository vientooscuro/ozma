#!/usr/bin/env bash
set -euo pipefail

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

ok()   { echo -e "${GREEN}[OK]${NC} $*"; }
fail() { echo -e "${RED}[FAIL]${NC} $*" >&2; exit 1; }
skip() { echo -e "${YELLOW}[SKIP]${NC} $*"; }
info() { echo -e "$*"; }

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"

# Defaults
DEPLOY_MODE=""       # "remote" or "local"
DEPLOY_HOST=""
ENV_FILE=""
DOMAIN=""
CADDY_ADDRESS=""
EXTERNAL_ORIGIN=""
HTTP_PORT=""
HTTPS_PORT=""
ADMIN_EMAIL=""
ADMIN_PASSWORD=""
OZMA_USER_EMAIL=""
OZMA_USER_PASSWORD=""
OZMADB_CLIENT_SECRET=""
extra_env_lines=""

# Run a command locally or on the server; stdin is passed through
run_on_server() {
  if [[ "$DEPLOY_MODE" == "remote" ]]; then
    ssh "$DEPLOY_HOST" "$@"
  else
    bash -c "$*"
  fi
}

compose_psql() {
  run_on_server 'cd ~/ozma && docker compose exec -T postgres psql -U postgres -d ozmadb -v ON_ERROR_STOP=1 --single-transaction'
}

# True when a local deploy runs from ~/ozma itself
is_in_place() {
  [[ "$DEPLOY_MODE" == "local" && "$SCRIPT_DIR" -ef "$HOME/ozma" ]]
}

parse_args() {
  while [[ $# -gt 0 ]]; do
    case "$1" in
      --remote)      DEPLOY_MODE="remote"; [[ -n "${2:-}" ]] || fail "--remote requires a host argument (user@host)"; DEPLOY_HOST="$2"; shift 2 ;;
      --local)       DEPLOY_MODE="local"; shift ;;
      --env)         [[ -n "${2:-}" ]] || fail "--env requires a file path"; ENV_FILE="$2"; shift 2 ;;
      --domain)      [[ -n "${2:-}" ]] || fail "--domain requires a domain name"; DOMAIN="$2"; shift 2 ;;
      --admin-email) [[ -n "${2:-}" ]] || fail "--admin-email requires an email address"; ADMIN_EMAIL="$2"; shift 2 ;;
      --admin-password) [[ -n "${2:-}" ]] || fail "--admin-password requires a password"; ADMIN_PASSWORD="$2"; shift 2 ;;
      --ozma-email)  [[ -n "${2:-}" ]] || fail "--ozma-email requires an email address"; OZMA_USER_EMAIL="$2"; shift 2 ;;
      --ozma-password) [[ -n "${2:-}" ]] || fail "--ozma-password requires a password"; OZMA_USER_PASSWORD="$2"; shift 2 ;;
      --ozmadb-client-secret) [[ -n "${2:-}" ]] || fail "--ozmadb-client-secret requires a value"; OZMADB_CLIENT_SECRET="$2"; shift 2 ;;
      *) fail "Unknown argument: $1" ;;
    esac
  done
}

load_env_file() {
  local line key value quote decoded i char next
  if [[ -z "$ENV_FILE" && -f "$SCRIPT_DIR/deploy.env" ]]; then
    ENV_FILE="$SCRIPT_DIR/deploy.env"
  fi
  [[ -n "$ENV_FILE" ]] || return 0
  [[ -f "$ENV_FILE" ]] || fail "Env file not found: $ENV_FILE"

  while IFS= read -r line || [[ -n "$line" ]]; do
    line=${line%$'\r'}
    [[ "$line" == *=* ]] || continue
    key="${line%%=*}"
    [[ "$key" =~ ^#.*$ || -z "$key" ]] && continue
    case "$key" in
      COMPOSE_PROJECT_NAME|KEYCLOAK_BRAND_NAME|KEYCLOAK_LOCALES|KEYCLOAK_DEFAULT_LOCALE|OZMADB_JS_HTTP_ENABLED|OZMADB_JS_HTTP_ALLOWED_HOST)
        # Preserve Compose dotenv syntax, including quotes, escapes and comments.
        extra_env_lines+=$'\n'"$line"
        continue
        ;;
      DEPLOY_HOST|DOMAIN|CADDY_ADDRESS|EXTERNAL_ORIGIN|HTTP_PORT|HTTPS_PORT|ADMIN_EMAIL|ADMIN_PASSWORD|OZMA_USER_EMAIL|OZMA_USER_PASSWORD|OZMADB_CLIENT_SECRET) ;;
      *) continue ;;
    esac
    value="${line#*=}"
    value="${value#"${value%%[![:space:]]*}"}"   # trim leading whitespace
    # Decode once. Keep variable references literal and never evaluate shell code.
    if [[ "$value" == \"* || "$value" == \'* ]]; then
      quote=${value:0:1}
      decoded=
      i=1
      while :; do
        if (( i == ${#value} )); then
          IFS= read -r line || [[ -n "$line" ]] || fail "Unterminated quote for $key"
          decoded+=$'\n'
          value=${line%$'\r'}
          i=0
          continue
        fi
        char=${value:i:1}
        i=$((i + 1))
        [[ $char != "$quote" ]] || break
        next=${value:i:1}
        if [[ $char == \\ && $next == "$quote" ]]; then
          char=$quote
          i=$((i + 1))
        elif [[ $quote == '"' && $char == \\ ]]; then
          case "$next" in
            \\) char=\\ ;;
            n) char=$'\n' ;;
            r) char=$'\r' ;;
            t) char=$'\t' ;;
            *) decoded+=$char; continue ;;
          esac
          i=$((i + 1))
        fi
        decoded+=$char
      done
      [[ ${value:i} =~ ^[[:space:]]*(#.*)?$ ]] || fail "Unexpected text after quote for $key"
      value=$decoded
    else
      value="${value%%[[:space:]]#*}"
      value="${value%"${value##*[![:space:]]}"}"
      quote=
    fi
    if [[ $quote != "'" ]]; then
      value="${value//\$\$/\$}"
    fi
    # Only set if not already set via CLI
    if [[ -z "${!key}" ]]; then
      printf -v "$key" "%s" "$value"
    fi
  done < "$ENV_FILE"
}

prompt_if_missing() {
  local varname="$1"
  local prompt="$2"
  local secret="${3:-false}"
  local value
  if [[ -z "${!varname}" && -t 0 ]]; then
    if [[ "$secret" == "true" ]]; then
      read -rsp "$prompt: " value; echo
    else
      read -rp "$prompt: " value
    fi
    printf -v "$varname" '%s' "$value"
  fi
}

# Validate all required variables are set
validate_required() {
  local missing=()
  [[ -z "$DEPLOY_MODE" ]]         && missing+=("--local or --remote user@host")
  [[ -z "$DOMAIN" ]]              && missing+=("--domain / DOMAIN")
  [[ -z "$ADMIN_EMAIL" ]]         && missing+=("--admin-email / ADMIN_EMAIL")
  [[ -z "$ADMIN_PASSWORD" ]]      && missing+=("--admin-password / ADMIN_PASSWORD")
  [[ -z "$OZMA_USER_EMAIL" ]]     && missing+=("--ozma-email / OZMA_USER_EMAIL")
  [[ -z "$OZMA_USER_PASSWORD" ]]  && missing+=("--ozma-password / OZMA_USER_PASSWORD")
  if [[ "$DEPLOY_MODE" == "remote" && -z "$DEPLOY_HOST" ]]; then
    missing+=("SSH target (user@host) for --remote")
  fi
  if [[ ${#missing[@]} -gt 0 ]]; then
    echo -e "${RED}Missing required configuration (deploy.env, --env FILE or flags):${NC}" >&2
    printf '  - %s\n' "${missing[@]}" >&2
    exit 1
  fi
}

load_config() {
  parse_args "$@"
  load_env_file

  if [[ -z "$DEPLOY_MODE" && -n "$DEPLOY_HOST" ]]; then
    DEPLOY_MODE="remote"
  fi

  prompt_if_missing DEPLOY_MODE      "Mode (remote/local)"
  if [[ "$DEPLOY_MODE" == "remote" ]]; then
    prompt_if_missing DEPLOY_HOST "SSH target (user@host)"
  fi
  prompt_if_missing DOMAIN           "Domain (e.g. example.com)"
  prompt_if_missing ADMIN_EMAIL      "Keycloak admin email"
  prompt_if_missing ADMIN_PASSWORD   "Keycloak admin password" true
  prompt_if_missing OZMA_USER_EMAIL  "ozma user email"
  prompt_if_missing OZMA_USER_PASSWORD "ozma user password" true

  validate_required

  # Stage 4 replaces this file, so it cannot also hold the deploy settings.
  if [[ "$DEPLOY_MODE" == "local" && -n "$ENV_FILE" && "$ENV_FILE" -ef "$HOME/ozma/.env" ]]; then
    fail "$HOME/ozma/.env is generated by this script. Move your settings to deploy.env."
  fi

  : "${CADDY_ADDRESS:=$DOMAIN}"
  : "${EXTERNAL_ORIGIN:=https://$DOMAIN}"
  : "${HTTP_PORT:=80}"
  : "${HTTPS_PORT:=443}"
  set_api_url
}

# A local deploy talks to the published port directly, so it needs no DNS or NAT loopback.
set_api_url() {
  CURL_OPTS=(-fsS --connect-timeout 10)
  if [[ "$DEPLOY_MODE" == "remote" ]]; then
    API_URL="$EXTERNAL_ORIGIN"
    return
  fi

  local address="${CADDY_ADDRESS%%[, ]*}"
  local scheme=https
  local port="${HTTPS_PORT##*:}"
  if [[ "$address" == http://* || "$address" == *:80 ]]; then
    scheme=http
    port="${HTTP_PORT##*:}"
  fi
  local host="${address#*://}"
  host="${host%%:*}"
  host="${host:-localhost}"
  API_URL="$scheme://$host:$port"
  CURL_OPTS+=(--resolve "$host:$port:127.0.0.1")
}

stage_preflight() {
  info "\n==> Stage 1: Preflight"

  if [[ "$DEPLOY_MODE" == "remote" ]]; then
    ssh -o BatchMode=yes -o ConnectTimeout=10 "$DEPLOY_HOST" 'echo ok' > /dev/null 2>&1 \
      || fail "Cannot connect to $DEPLOY_HOST via SSH. Check your SSH config."
    ok "SSH connection to $DEPLOY_HOST"
  else
    ok "Local mode, no SSH needed"
  fi

  local tool
  for tool in curl git node corepack python3 rsync tar; do
    command -v "$tool" > /dev/null || fail "$tool is required on the local machine"
  done
  RELEASE_SHA=$(git -C "$SCRIPT_DIR" rev-parse --verify HEAD)
  git -C "$SCRIPT_DIR" diff --quiet HEAD -- || fail "Commit tracked changes before deploying."
  node -e 'if (!globalThis.WebSocket) process.exit(1)' || fail "Use Node 24 with WebSocket support."
  ok "Preflight complete"
}

stage_docker_install() {
  info "\n==> Stage 2: Docker install"

  if run_on_server 'docker version > /dev/null 2>&1'; then
    skip "Docker already installed"
    return
  fi

  info "Installing Docker..."
  run_on_server 'curl -fsSL https://get.docker.com | sh > /dev/null'

  # Re-check
  run_on_server 'docker version > /dev/null 2>&1' \
    || fail "Docker installation failed"

  ok "Docker installed"
}

# The server builds the same branch of the same repository as this checkout.
stage_deploy_repo() {
  info "\n==> Stage 3: Deploy repo"

  if is_in_place; then
    skip "Deploying from ~/ozma itself, the checkout is left as it is"
    return
  fi

  local repo_url repo_branch
  repo_url="${OZMA_REPO_URL:-$(git -C "$SCRIPT_DIR" remote get-url origin)}"
  # Servers usually have no GitHub SSH key.
  if [[ "$repo_url" == git@github.com:* ]]; then
    repo_url="https://github.com/${repo_url#git@github.com:}"
  fi
  # Tokens saved in the local remote must not end up on the server.
  if [[ "$repo_url" =~ ^(https?://)[^/@]*@(.*)$ ]]; then
    repo_url="${BASH_REMATCH[1]}${BASH_REMATCH[2]}"
  fi
  repo_branch="$(git -C "$SCRIPT_DIR" symbolic-ref --short HEAD)" \
    || fail "Check out a branch first: the server deploys the same branch."

  if [[ "$DEPLOY_MODE" == "remote" ]]; then
    info "Pushing branch '$repo_branch' to origin..."
    git -C "$SCRIPT_DIR" push origin "$repo_branch" \
      || fail "git push failed. Make sure you have push access."
    ok "Pushed to origin"
  fi

  {
    printf 'repo_url=%q\nrepo_branch=%q\n' "$repo_url" "$repo_branch"
    printf 'release_sha=%q\n' "$RELEASE_SHA"
    cat << 'REMOTE_SCRIPT'
    set -euo pipefail
    if [ -d "$HOME/ozma/.git" ]; then
      echo "Repo exists, updating..."
      cd "$HOME/ozma"
      git diff --quiet HEAD -- || { echo "Server has tracked changes." >&2; exit 1; }
      git fetch "$repo_url" "$repo_branch"
      [[ $(git rev-parse FETCH_HEAD) == "$release_sha" ]] || exit 1
      git checkout "$repo_branch" 2>/dev/null || git checkout -b "$repo_branch" FETCH_HEAD
      git merge --ff-only FETCH_HEAD
    else
      echo "Cloning repo..."
      git clone --branch "$repo_branch" "$repo_url" "$HOME/ozma"
    fi
    [[ $(git -C "$HOME/ozma" rev-parse HEAD) == "$release_sha" ]] || { echo "Server revision mismatch." >&2; exit 1; }
REMOTE_SCRIPT
  } | run_on_server bash -s

  ok "Repo deployed"
}

compose_env_value() {
  local value="$1"
  value="${value//\\/\\\\}"
  value="${value//\"/\\\"}"
  value="${value//\$/\$\$}"
  value="${value//$'\n'/\\n}"
  value="${value//$'\r'/\\r}"
  value="${value//$'\t'/\\t}"
  printf '"%s"' "$value"
}

stage_write_env() {
  info "\n==> Stage 4: Env setup"

  # COMPOSE_FILE turns off the automatic override lookup, so list the override explicitly.
  local compose_files override
  compose_files=docker-compose.yml:docker/compose.prebuilt.yml
  override=$(run_on_server 'cd ~/ozma && for f in compose.override.yml compose.override.yaml docker-compose.override.yml docker-compose.override.yaml; do if [ -f "$f" ]; then echo "$f"; break; fi; done')
  if [[ -n "$override" ]]; then
    info "Including $override"
    compose_files+=":$override"
  fi

  run_on_server 'umask 077; cd ~/ozma && cat > .env.new && if [ -f .env ] && [ ! -e .env.bak ] && ! cmp -s .env .env.new; then mv .env .env.bak && chmod 600 .env.bak && echo "Previous .env saved as ~/ozma/.env.bak"; fi && mv -f .env.new .env' << ENV
ADMIN_EMAIL=$(compose_env_value "$ADMIN_EMAIL")
ADMIN_PASSWORD=$(compose_env_value "$ADMIN_PASSWORD")
CADDY_ADDRESS=$(compose_env_value "$CADDY_ADDRESS")
EXTERNAL_ORIGIN=$(compose_env_value "$EXTERNAL_ORIGIN")
HTTP_PORT=$(compose_env_value "$HTTP_PORT")
HTTPS_PORT=$(compose_env_value "$HTTPS_PORT")
OZMADB_CLIENT_SECRET=$(compose_env_value "$OZMADB_CLIENT_SECRET")
COMPOSE_FILE=$(compose_env_value "$compose_files")${extra_env_lines}
ENV

  ok ".env written to ~/ozma/.env"
}

stage_build_frontend() (
  info "\n==> Stage 4b: Build frontend from $RELEASE_SHA"
  local work target
  work=$(mktemp -d)
  trap 'rm -rf -- "$work"' EXIT
  git -C "$SCRIPT_DIR" archive "$RELEASE_SHA" | tar -xf - -C "$work"
  (
    cd "$work"
    unset OUTDIR CONFIG NODE_ENV
    export YARN_NODE_LINKER=node-modules HUSKY=0
    corepack yarn install --immutable
    corepack yarn build
    test -s dist/index.html
    printf '%s\n' "$RELEASE_SHA" > dist/revision.txt
  )
  target="$HOME/ozma/dist/"
  if [[ "$DEPLOY_MODE" == "remote" ]]; then
    target="$DEPLOY_HOST:ozma/dist/"
  fi
  rsync -az --delete "$work/dist/" "$target" || fail "rsync of dist/ failed"
  ok "Frontend built"
)

# Covers Caddy with its certificate as well as the service behind it
wait_for() {
  local url="$API_URL$1"
  local attempt error
  info "Waiting for $url..."
  for ((attempt = 0; attempt < 120; attempt++)); do
    if error=$(curl "${CURL_OPTS[@]}" --max-time 15 -o /dev/null "$url" 2>&1); then
      ok "$url is ready"
      return
    fi
    sleep 5
  done
  fail "$url did not become ready: $error. Check: cd ~/ozma && docker compose logs"
}

stage_docker_compose() {
  info "\n==> Stage 5: Docker Compose"

  run_on_server 'cd ~/ozma && docker compose pull --ignore-buildable && docker compose build --pull && docker compose up -d' \
    || fail "Docker Compose failed"
  ok "Docker Compose started"

  wait_for /auth/realms/ozma
  wait_for /api/ping
  local served
  served=$(curl "${CURL_OPTS[@]}" --max-time 15 "$API_URL/revision.txt") || fail "Cannot read UI revision"
  [[ "$served" == "$RELEASE_SHA" ]] || fail "Served UI revision differs from $RELEASE_SHA"
}

# Prints a field of a JSON object or of the first object in an array; nothing when it is missing
json_field() {
  python3 -c '
import json, sys
body = sys.stdin.read()
if not body:
    sys.exit(1)  # curl failed and has already printed the reason
data = json.loads(body)
if isinstance(data, list):
    data = data[0] if data else {}
print(data.get(sys.argv[1]) or "")
' "$1"
}

# kc_token REALM CLIENT_ID [CLIENT_SECRET]: prints an access token of the admin user
kc_token() {
  local args=(-d grant_type=password -d "client_id=$2")
  if [[ -n "${3:-}" ]]; then
    args+=(--data-urlencode "client_secret=$3")
  fi
  local token
  token=$(curl "${CURL_OPTS[@]}" --retry 3 "${args[@]}" \
    --data-urlencode "username=${ADMIN_EMAIL}" \
    --data-urlencode "password=${ADMIN_PASSWORD}" \
    "$API_URL/auth/realms/$1/protocol/openid-connect/token" | json_field access_token) \
    && [[ -n "$token" ]] \
    || fail "$ADMIN_EMAIL could not sign in to the Keycloak realm '$1'. Check ADMIN_EMAIL and ADMIN_PASSWORD."
  echo "$token"
}

# kc_admin PATH [CURL_ARGS...]: Keycloak admin API of the ozma realm
kc_admin() {
  local path="$1"
  shift
  curl "${CURL_OPTS[@]}" \
    -H "Authorization: Bearer ${KC_ADMIN_TOKEN}" \
    -H "Content-Type: application/json" \
    "$@" "$API_URL/auth/admin/realms/ozma$path"
}

# --import-realm skips a realm that already exists, so add what older realms lack.
stage_upgrade_realm() {
  info "\n==> Stage 6a: Keycloak realm"
  KC_ADMIN_TOKEN=$(kc_token master admin-cli)

  local client
  client=$(kc_admin '/clients?clientId=ozmadb' --retry 3 | json_field id) \
    || fail "Failed to query the ozmadb Keycloak client"
  if [[ -n "$client" ]]; then
    skip "Client ozmadb already exists"
  else
    EXTERNAL_ORIGIN="$EXTERNAL_ORIGIN" OZMADB_CLIENT_SECRET="$OZMADB_CLIENT_SECRET" python3 -c '
import json, os, sys
source = sys.stdin.read().replace("{EXTERNAL_ORIGIN}", os.environ["EXTERNAL_ORIGIN"])
client = next(c for c in json.loads(source)["clients"] if c["clientId"] == "ozmadb")
del client["id"]
if os.environ["OZMADB_CLIENT_SECRET"]:
    client["secret"] = os.environ["OZMADB_CLIENT_SECRET"]
json.dump(client, sys.stdout)
' < "$SCRIPT_DIR/docker/keycloak-realm.json" | kc_admin /clients -d @- \
      || fail "Failed to create the ozmadb Keycloak client"
    ok "Client ozmadb created"
  fi

  local theme
  theme=$(kc_admin '' --retry 3 | json_field loginTheme) || fail "Failed to query the ozma realm"
  if [[ -n "$theme" ]]; then
    skip "Login theme is already set to $theme"
  else
    kc_admin '' -X PUT -d '{"loginTheme":"ozma"}' || fail "Failed to set the login theme"
    ok "Login theme set to ozma"
  fi
}

check_realtime() {
  local result status
  result=$(curl "${CURL_OPTS[@]}" --no-fail --max-time 15 -w '%{http_code}' \
    -H "Authorization: Bearer $1" -X POST "$API_URL/api/views/realtime-ticket") \
    || fail "Cannot reach realtime ticket endpoint"
  status=${result: -3}
  if [[ "$status" == 404 && "${REQUIRE_REALTIME:-0}" != 1 ]]; then
    skip "Backend has no realtime ticket endpoint. Live updates unavailable."
    return
  fi
  [[ "$status" == 200 ]] || fail "Realtime ticket request failed (HTTP $status)"
  printf '%s' "${result%???}" | node "$SCRIPT_DIR/docker/check-realtime.mjs" "$API_URL" "$DEPLOY_MODE" \
    || fail "Realtime subscription check failed"
  ok "Realtime subscription verified"
}

stage_provision_users() {
  info "\n==> Stage 6b: User provisioning"

  local encoded_email user_id
  encoded_email=$(python3 -c 'import sys, urllib.parse; print(urllib.parse.quote(sys.argv[1], safe=""))' "$OZMA_USER_EMAIL")
  user_id=$(kc_admin "/users?email=${encoded_email}&exact=true" --retry 3 | json_field id) \
    || fail "Failed to query Keycloak users"

  if [[ -n "$user_id" ]]; then
    skip "Keycloak user ${OZMA_USER_EMAIL} already exists, the password is left as it is"
  else
    OZMA_USER_EMAIL="$OZMA_USER_EMAIL" OZMA_USER_PASSWORD="$OZMA_USER_PASSWORD" python3 -c '
import json, os
email = os.environ["OZMA_USER_EMAIL"]
print(json.dumps({
  "username": email,
  "email": email,
  "enabled": True,
  "emailVerified": True,
  "credentials": [{"type": "password", "value": os.environ["OZMA_USER_PASSWORD"], "temporary": False}]
}))
' | kc_admin /users -d @- || fail "Failed to create Keycloak user"
    ok "Keycloak user ${OZMA_USER_EMAIL} created"
  fi

  # The public `ozma` client does not accept passwords, so use the confidential one.
  local client_secret ozma_token
  client_secret=$(kc_admin '/clients?clientId=ozmadb' --retry 3 | json_field secret) \
    || fail "Failed to query the ozmadb Keycloak client"
  [[ -n "$client_secret" ]] || fail "The ozmadb Keycloak client has no secret"
  ozma_token=$(kc_token ozma ozmadb "$client_secret")

  local response row_count
  response=$(python3 -c '
import json, sys
print(json.dumps({
  "query": "{ $name string }: SELECT id FROM public.users WHERE name = $name LIMIT 1",
  "args": {"name": sys.argv[1]}
}))
' "$OZMA_USER_EMAIL" | curl "${CURL_OPTS[@]}" \
    -H "Authorization: Bearer ${ozma_token}" \
    -H "Content-Type: application/json" \
    -d @- "$API_URL/api/views/anonymous/entries") \
    || fail "Failed to query ozma users"
  # The anonymous view above checks the authenticated query path too.
  check_realtime "$ozma_token"
  row_count=$(python3 -c 'import json, sys; print(len(json.load(sys.stdin)["result"]["rows"]))' <<< "$response")

  if [[ "$row_count" -gt 0 ]]; then
    skip "ozma DB user ${OZMA_USER_EMAIL} already exists"
  else
    python3 -c '
import json, sys
print(json.dumps({
  "operations": [{
    "type": "insert",
    "entity": {"schema": "public", "name": "users"},
    "fields": {
      "name": sys.argv[1],
      "description": "",
      "is_enabled": True,
      "is_root": False,
      "metadata": {}
    }
  }]
}))
' "$OZMA_USER_EMAIL" | curl "${CURL_OPTS[@]}" -o /dev/null \
      -H "Authorization: Bearer ${ozma_token}" \
      -H "Content-Type: application/json" \
      -d @- "$API_URL/api/transaction" \
      || fail "Failed to insert ozma user"
    ok "ozma DB user ${OZMA_USER_EMAIL} created"
  fi
}

# The seed only adds missing themes, so colours edited by an admin survive.
stage_seed_themes() {
  info "\n==> Stage 7: Seed color themes"

  compose_psql < "$SCRIPT_DIR/ozmadb/seed_color_themes.sql" || fail "Theme seeding failed"

  ok "Color themes seeded"
}

main() {
  load_config "$@"
  stage_preflight
  stage_docker_install
  stage_deploy_repo
  stage_write_env
  # Inspect the actual Compose volume without stopping the current database.
  run_on_server 'cd ~/ozma && docker compose run --rm --no-deps -T postgres --check-only' \
    || fail "PostgreSQL 19 preflight failed. See docs/postgres-upgrade.md."
  stage_build_frontend
  stage_docker_compose
  stage_upgrade_realm
  stage_provision_users
  stage_seed_themes
  run_on_server "cd ~/ozma && bash docker/save-release.sh $RELEASE_SHA" \
    || fail "Could not verify running images and record the release"
  ok "Verified deployment $RELEASE_SHA"
}

if [[ "${BASH_SOURCE[0]}" == "$0" ]]; then
  main "$@"
fi
