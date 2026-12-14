#!/bin/bash
# Usage (run from inside the react-intensive repo folder):
#   bash organize.sh /path/to/folder/containing/your/IDE/folders
#
# Example:
#   bash organize.sh ~/ide-folders
#
# It copies each IDE folder into a numbered session folder,
# skipping node_modules and any nested .git folder.

SOURCE_DIR="$1"

if [ -z "$SOURCE_DIR" ] || [ ! -d "$SOURCE_DIR" ]; then
  echo "Please give the folder that contains your IDE folders."
  echo "Example: bash organize.sh ~/ide-folders"
  exit 1
fi

# Format: "ide-folder-name|new-session-folder-name"
# If an IDE folder has a different name, edit the left side.
SESSIONS=(
  "introduction-to-react-js|01-introduction-to-react-js"
  "components-and-props|02-components-and-props"
  "list-and-keys|03-list-and-keys"
  "state-and-events|04-state-and-events"
  "conditional-rendering|05-conditional-rendering"
  "state-hook-part-2|06-state-hook-part-2"
  "effect-hook-and-rules-of-hooks|07-effect-hook-and-rules-of-hooks"
  "effect-hooks-2|08-effect-hooks-2"
  "making-api-call-with-hooks|09-making-api-call-with-hooks"
  "schedulers-with-hooks|10-schedulers-with-hooks"
  "react-under-the-hood|11-react-under-the-hood"
  "routing-using-react-router|12-routing-using-react-router"
  "routing-using-react-router-part-2|13-routing-using-react-router-part-2"
  "authentication-and-authorization|14-authentication-and-authorization"
  "authentication-and-authorization-part-2|15-authentication-and-authorization-part-2"
  "authentication-and-authorization-part-3|16-authentication-and-authorization-part-3"
  "sorting-products|17-sorting-products"
  "react-context|18-react-context"
  "react-context-part-2|19-react-context-part-2"
  "react-context-part-3|20-react-context-part-3"
)

done_count=0
missing=()

for entry in "${SESSIONS[@]}"; do
  src="${entry%%|*}"
  dest="${entry##*|}"

  if [ ! -d "$SOURCE_DIR/$src" ]; then
    missing+=("$src")
    continue
  fi

  mkdir -p "$dest"
  cp -r "$SOURCE_DIR/$src/." "$dest/"

  # Clean out things that must not go to GitHub
  rm -rf "$dest/node_modules" "$dest/.git"

  echo "Done: $src -> $dest"
  done_count=$((done_count + 1))
done

echo ""
echo "Copied $done_count session folder(s)."

if [ ${#missing[@]} -gt 0 ]; then
  echo ""
  echo "These IDE folders were NOT found (check the names in organize.sh):"
  for m in "${missing[@]}"; do
    echo "  - $m"
  done
fi