#!/usr/bin/env bash
# Keep the latest two successful sets of images on this host.
set -euo pipefail
umask 077
revision=$1
[[ $(git rev-parse HEAD) == "$revision" ]]
project=$(docker inspect -f '{{index .Config.Labels "com.docker.compose.project"}}' "$(docker compose ps -q ozma)")
[[ $project =~ ^[a-z0-9][a-z0-9_-]*$ ]]
dir="$HOME/.local/state/ozma-deploy/$project"
mkdir -p "$dir"
manifest=$(mktemp "$dir/release.XXXXXXXX")
trap 'rm -f -- "$manifest"' EXIT
echo "revision $revision" > "$manifest"
for service in postgres keycloak redis ozmadb ozma-report-generator ozma; do
  container=$(docker compose ps -q "$service")
  [[ -n $container && $container != *$'\n'* ]]
  info=$(docker inspect -f '{{.State.Running}} {{.Image}} {{.Config.Image}}' "$container")
  read -r running image ref <<< "$info"
  [[ $running == true && $image == sha256:* ]]
  [[ $(docker image inspect -f '{{.Id}}' "$ref") == "$image" ]]
  echo "$service $image" >> "$manifest"
done

# Tags keep old locally built images from becoming dangling after compose build.
if [[ -f $dir/current ]]; then
  while read -r service image; do
    [[ $service == revision ]] || docker tag "$image" "ozma-release-$project-$service:previous"
  done < "$dir/current"
  cp "$dir/current" "$dir/previous"
fi
while read -r service image; do
  [[ $service == revision ]] || docker tag "$image" "ozma-release-$project-$service:current"
done < "$manifest"
mv "$manifest" "$dir/current"
echo "Verified image IDs in $dir/current"
