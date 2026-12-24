#!/bin/sh
set -eu

SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
REPO_DIR=$(CDPATH= cd -- "${SCRIPT_DIR}/.." && pwd)
OUT_DIR="${1:-${REPO_DIR}/dist-deb}"

if [ ! -f "${REPO_DIR}/dist/index.html" ]; then
    echo "E: ${REPO_DIR}/dist/index.html not found. Run 'pnpm build' first." >&2
    exit 1
fi

RAW_VERSION=$(node -e "console.log(require(process.argv[1]).version)" "${REPO_DIR}/package.json" 2>/dev/null || \
    python3 -c "import json,sys; print(json.load(open(sys.argv[1]))['version'])" "${REPO_DIR}/package.json")
BUILD_DATE=$(date -u +%Y%m%d)
GIT_SHA=$(git -C "${REPO_DIR}" rev-parse --short HEAD 2>/dev/null || echo "nogit")
DEB_VERSION="${RAW_VERSION}+${BUILD_DATE}+${GIT_SHA}"
# Sanitize: ensure only [0-9A-Za-z.+~] and starts with a digit
DEB_VERSION=$(printf '%s' "${DEB_VERSION}" | tr -c '0-9A-Za-z.+~' '.')
case "${DEB_VERSION}" in
    [0-9]*) ;;
    *) DEB_VERSION="0~${DEB_VERSION}" ;;
esac

mkdir -p "${OUT_DIR}"
STAGE=$(mktemp -d)
chmod 755 "${STAGE}"
trap 'rm -rf "${STAGE}"' EXIT INT TERM

mkdir -p "${STAGE}/DEBIAN" "${STAGE}/usr/share/vyos/localui"
cp -a "${REPO_DIR}/dist/." "${STAGE}/usr/share/vyos/localui/"
chmod -R u=rwX,go=rX "${STAGE}/usr/share/vyos/localui"

cat <<EOF > "${STAGE}/DEBIAN/control"
Package: vyos-local-ui
Version: ${DEB_VERSION}
Section: web
Priority: optional
Architecture: all
Maintainer: hyunrealshadow <hyunrealshadow@users.noreply.github.com>
Description: VyOS Local Web UI
 Static web frontend for VyOS Local UI installed to /usr/share/vyos/localui.
EOF

OUT_DEB="${OUT_DIR}/vyos-local-ui_${DEB_VERSION}_all.deb"
dpkg-deb --root-owner-group --build "${STAGE}" "${OUT_DEB}"
echo "I: Built ${OUT_DEB}"
