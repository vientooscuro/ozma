import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest


ROOT = Path(__file__).resolve().parents[1]
DOCKER = shutil.which('docker')

# Sourced deploy.sh code sees only these versions of the commands that could deploy something.
STUBBED = ('docker', 'ssh', 'scp', 'rsync', 'git', 'curl', 'node', 'yarn', 'corepack')
STUB = '#!/bin/sh\necho "unexpected: ${0##*/} $*" | tee -a "$STUB_LOG" >&2\nexit 97\n'

SECRETS = ('ADMIN_PASSWORD', 'OZMA_USER_PASSWORD', 'OZMADB_CLIENT_SECRET')
DEFAULTS = 'DOMAIN=example.com\nADMIN_EMAIL=a@example.com\nOZMA_USER_EMAIL=u@example.com\n'
DUMP = r"""printf '%s\0' "$ADMIN_PASSWORD" "$OZMA_USER_PASSWORD" "$OZMADB_CLIENT_SECRET" """

# Raw dotenv value and what both deploy.sh and Compose must read from it
CASES = [
    (r'"ab\"cd # ef" # "comment"', 'ab"cd # ef'),
    (r"'it\'s # ok'", "it's # ok"),
    (r'"path\\to\\file"', r'path\to\file'),
    (r'"end\\"', 'end\\'),
    (r'"quote\" slash\\ dollar$$VALUE and # hash"', 'quote" slash\\ dollar$VALUE and # hash'),
    (r"'$VALUE $$ \t'", r'$VALUE $$ \t'),
    ('abc#def # comment', 'abc#def'),
    ('"abc # def"', 'abc # def'),
]
# Values Compose reads differently or cannot print on one line
DEPLOY_ONLY_CASES = [
    (r'"a\nb\rc\td\n"', 'a\nb\rc\td\n'),
    ("'line one\nline two'", 'line one\nline two'),
    (r'"a\\\"b"', 'a\\"b'),
    (r'"$VALUE $(false)"', '$VALUE $(false)'),
]


class DeployEnvTest(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.root = Path(directory.name)
        self.ozma = self.root / 'ozma'
        self.ozma.mkdir()
        self.source = self.root / 'input.env'
        self.stub_log = self.root / 'stub.log'
        stubs = self.root / 'stubs'
        stubs.mkdir()
        for name in STUBBED:
            (stubs / name).write_text(STUB)
            (stubs / name).chmod(0o755)
        self.env = {key: value for key, value in os.environ.items()
                    if key not in (*SECRETS, 'VALUE', 'COMPOSE_FILE', 'COMPOSE_PROJECT_NAME')}

    def run_command(self, args, **kwargs):
        options = {'cwd': self.root, 'env': self.env, 'check': True, **kwargs}
        return subprocess.run(args, stdin=subprocess.DEVNULL, capture_output=True, **options)

    def deploy(self, script, *args, **kwargs):
        """Sources deploy.sh, loads the configuration from args and runs script."""
        # $0 must never equal the script path: main would start.
        env = dict(self.env, HOME=str(self.root), DEPLOY_SCRIPT=str(ROOT / 'deploy.sh'),
                   STUB_LOG=str(self.stub_log), PATH=f"{self.root / 'stubs'}:{self.env['PATH']}")
        result = self.run_command(
            ['bash', '-c', 'source "$DEPLOY_SCRIPT"; load_config "$@"; ' + script,
             'deploy-test', '--local', *args], env=env, **kwargs)
        self.assertFalse(self.stub_log.exists(), 'deploy.sh ran a stubbed command')
        return result

    def write_source(self, extra=''):
        self.source.write_text(DEFAULTS + 'ADMIN_PASSWORD=p\nOZMA_USER_PASSWORD=p\n' + extra)

    def compose_environment(self, path):
        (self.root / 'probe.yaml').write_text('services:\n  probe:\n    image: example\n')
        result = self.run_command([DOCKER, 'compose', '--env-file', str(path),
                                   '-f', 'probe.yaml', 'config', '--environment'])
        return dict(line.split('=', 1) for line in result.stdout.decode().splitlines()
                    if '=' in line)

    def test_realtime_smoke_check(self):
        self.write_source()
        for code, strict, succeeds in [('200', 1, True), ('404', 1, False), ('404', 0, True), ('500', 0, False)]:
            with self.subTest(code=code, strict=strict):
                script = f"""
                curl() {{ printf '%s' '{{"ticket":"test"}}{code}'; }}
                node() {{ grep -qx '{{"ticket":"test"}}'; }}
                REQUIRE_REALTIME={strict} check_realtime test
                """
                result = self.deploy(script, '--env', str(self.source), check=False)
                self.assertEqual(result.returncode == 0, succeeds)

    def test_frontend_revision(self):
        self.write_source()
        for revision in ['expected', 'stale']:
            with self.subTest(revision=revision):
                script = f"""
                run_on_server() {{ :; }}
                wait_for() {{ :; }}
                curl() {{ echo {revision}; }}
                RELEASE_SHA=expected stage_docker_compose
                """
                result = self.deploy(script, '--env', str(self.source), check=False)
                self.assertEqual(result.returncode == 0, revision == 'expected')

    def test_release_history(self):
        script = """
        git() { echo "$REV"; }
        docker() {
            case "$1 $2" in
                "compose ps") echo container ;;
                "inspect -f")
                    if [[ $3 == *Labels* ]]; then echo "demo"; else echo "true sha256:$REV local"; fi ;;
                "image inspect") echo "sha256:$REV" ;;
                "tag "*) : ;;
                *) exit 2 ;;
            esac
        }
        export -f git docker
        for rev in first second; do REV="$rev" bash "$1" "$rev"; done
        """
        self.run_command(['bash', '-ec', script, 'test', str(ROOT / 'docker/save-release.sh')],
                         env=dict(self.env, HOME=str(self.root)))
        path = self.root / '.local/state/ozma-deploy/demo'
        self.assertIn('ozma sha256:first', (path / 'previous').read_text())
        self.assertIn('ozma sha256:second', (path / 'current').read_text())

    def test_sourcing_does_not_deploy(self):
        self.write_source()
        result = self.deploy('echo sourced', '--env', str(self.source))
        self.assertEqual(result.stdout, b'sourced\n')

    def test_stubs_are_loud(self):
        self.write_source()
        for name in STUBBED:
            with self.subTest(name=name):
                with self.assertRaisesRegex(AssertionError, 'stubbed command'):
                    self.deploy(f'{name} probe', '--env', str(self.source), check=False)
                self.assertEqual(self.stub_log.read_text(), f'unexpected: {name} probe\n')
                self.stub_log.unlink()

    def test_values_roundtrip(self):
        for raw, expected in CASES + DEPLOY_ONLY_CASES:
            with self.subTest(raw=raw):
                self.source.write_text(DEFAULTS + ''.join(f'{key}={raw}\n' for key in SECRETS))
                result = self.deploy('stage_write_env >/dev/null; ' + DUMP, '--env', str(self.source))
                self.assertEqual(result.stdout, (expected.encode() + b'\0') * 3)

                generated = self.root / 'copy.env'
                generated.write_bytes((self.ozma / '.env').read_bytes())
                result = self.deploy(DUMP, '--env', str(generated), '--domain', 'example.com',
                                     '--ozma-email', 'u@example.com', '--ozma-password', 'test')
                self.assertEqual(result.stdout, f'{expected}\0test\0{expected}\0'.encode())

    def test_values_match_compose(self):
        for raw, expected in CASES:
            with self.subTest(raw=raw):
                self.source.write_text(DEFAULTS + ''.join(f'{key}={raw}\n' for key in SECRETS))
                self.deploy('stage_write_env', '--env', str(self.source))
                before = self.compose_environment(self.source)
                after = self.compose_environment(self.ozma / '.env')
                for key in ('ADMIN_PASSWORD', 'OZMADB_CLIENT_SECRET'):
                    self.assertEqual(before[key], expected)
                    self.assertEqual(after[key], expected)

    def test_flag_overrides_file(self):
        password = 'quote" slash\\ dollar$VALUE and # hash'
        self.write_source()
        self.deploy('stage_write_env', '--env', str(self.source), '--admin-password', password)
        self.assertEqual(self.compose_environment(self.ozma / '.env')['ADMIN_PASSWORD'], password)

    def test_malformed_values_are_rejected(self):
        for raw in ['"unfinished', "'unfinished", '"closed"junk']:
            with self.subTest(raw=raw):
                self.source.write_text(DEFAULTS + f'ADMIN_PASSWORD={raw}\nOZMA_USER_PASSWORD=test\n')
                result = self.deploy('', '--env', str(self.source), check=False)
                self.assertNotEqual(result.returncode, 0)
                self.assertNotIn(raw.encode(), result.stdout + result.stderr)

    def test_api_url(self):
        cases = [
            ('', 'https://example.com:443 example.com:443:127.0.0.1'),
            ('CADDY_ADDRESS=:80\nHTTP_PORT=9080\n', 'http://localhost:9080 localhost:9080:127.0.0.1'),
            ('CADDY_ADDRESS=http://a.example.com\n', 'http://a.example.com:80 a.example.com:80:127.0.0.1'),
            ('HTTPS_PORT=127.0.0.1:9443\n', 'https://example.com:9443 example.com:9443:127.0.0.1'),
        ]
        script = 'echo "$API_URL ${CURL_OPTS[*]: -1}"'
        for extra, expected in cases:
            with self.subTest(extra=extra):
                self.write_source(extra)
                result = self.deploy(script, '--env', str(self.source))
                self.assertEqual(result.stdout.decode().strip(), expected)

        self.write_source()
        result = self.deploy('echo "$API_URL"', '--env', str(self.source), '--remote', 'user@host')
        self.assertEqual(result.stdout.decode().strip(), 'https://example.com')

    def test_generated_env_is_not_an_input(self):
        self.write_source()
        generated = self.ozma / '.env'
        generated.write_bytes(self.source.read_bytes())
        result = self.deploy('', '--env', str(generated), check=False)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn(b'Move your settings to deploy.env', result.stderr)

    def test_previous_env_is_kept_once(self):
        self.write_source()
        (self.ozma / '.env').write_text('CUSTOM=1\n')
        for password in ('one', 'two'):
            self.deploy('stage_write_env', '--env', str(self.source), '--admin-password', password)
        backup = self.ozma / '.env.bak'
        self.assertEqual(backup.read_text(), 'CUSTOM=1\n')
        for path in (backup, self.ozma / '.env'):
            self.assertEqual(path.stat().st_mode & 0o777, 0o600)

    def test_compose_files(self):
        (self.ozma / 'docker').mkdir()
        for name in ('docker-compose.yml', 'docker/compose.prebuilt.yml'):
            (self.ozma / name).write_bytes((ROOT / name).read_bytes())

        def services(*args):
            result = self.run_command([DOCKER, 'compose', '--project-directory', str(self.ozma),
                                       *args, 'config', '--format', 'json'], cwd=self.ozma)
            return json.loads(result.stdout)['services']

        # The default is the published image.
        (self.ozma / '.env').write_text('ADMIN_PASSWORD=p\n')
        self.assertRegex(services()['ozma']['image'], r'^ozmaio/ozma@sha256:[a-f0-9]{64}$')
        self.assertNotIn('build', services()['ozma'])

        self.write_source()
        self.deploy('stage_write_env', '--env', str(self.source))
        self.assertEqual(services()['ozma']['build']['target'], 'prebuilt')

        # The user's override still applies on top.
        (self.ozma / 'docker-compose.override.yml').write_text(
            'services:\n  ozma:\n    environment:\n      PROBE: override\n')
        self.deploy('stage_write_env', '--env', str(self.source))
        ozma = services()['ozma']
        self.assertEqual(ozma['environment']['PROBE'], 'override')
        self.assertEqual(ozma['build']['target'], 'prebuilt')


if __name__ == '__main__':
    unittest.main()
