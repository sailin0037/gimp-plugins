"""Review GitHub metadata and published downloads without editing the catalog."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import unquote, urlsplit
from urllib.request import Request, urlopen
import json
import os
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
PACKAGE_SUFFIXES = ('.exe', '.msi', '.zip', '.dmg', '.pkg', '.so', '.dll',
                    '.deb', '.rpm', '.appimage', '.tar.gz', '.tgz', '.tar.xz', '.7z')
TOKEN = os.getenv('GH_TOKEN') or os.getenv('GITHUB_TOKEN')


def github(repo, suffix=''):
    headers = {'Accept': 'application/vnd.github+json', 'User-Agent': 'gimpplugins-release-review'}
    if TOKEN:
        headers['Authorization'] = f'Bearer {TOKEN}'
    request = Request(f'https://api.github.com/repos/{repo}{suffix}', headers=headers)
    with urlopen(request, timeout=15) as response:
        return json.load(response)


def repository_metadata(repo):
    try:
        info = github(repo)
        try:
            release = github(repo, '/releases/latest')
        except HTTPError as error:
            if error.code != 404:
                raise
            release = None
        if repo == 'beckettharriman/openfill' and release and not re.match(r'^v\d', release['tag_name']):
            # OpenFill's repository also publishes PhotoCraft releases.
            release = next((item for item in github(repo, '/releases?per_page=30')
                            if not item['draft'] and not item['prerelease'] and re.match(r'^v\d', item['tag_name'])), None)
        return info, release, None
    except (URLError, TimeoutError, ValueError) as error:
        return None, None, str(error)


def named_package(name):
    return name.lower().endswith(PACKAGE_SUFFIXES)


def published_packages(plugin):
    return {unquote(urlsplit(asset['url']).path).rsplit('/', 1)[-1]
            for asset in plugin.get('releaseAssets', [])
            if '/releases/download/' in urlsplit(asset['url']).path}


def pinned_tags(plugin):
    urls = [plugin['dlUrl']] + [asset['url'] for asset in plugin.get('releaseAssets', [])]
    tags = set()
    for url in urls:
        match = re.search(r'/releases/(?:tag|download)/([^/]+)', urlsplit(url).path)
        if match:
            tags.add(unquote(match.group(1)))
    return tags


def release_notes(plugin, release):
    if release is None:
        return []
    tag = release['tag_name']
    published = (release.get('published_at') or '')[:10]
    tags = pinned_tags(plugin)
    notes = []
    if (tags and tag not in tags) or (not tags and published > plugin['upd']):
        notes.append(f"Stable release to review [{tag}]({release['html_url']}) ({published})")
    upstream = {asset['name'] for asset in release.get('assets', [])
                if asset.get('state') == 'uploaded' and named_package(asset['name'])}
    listed = {name for name in published_packages(plugin) if named_package(name)}
    if tags or listed:
        if upstream - listed:
            notes.append('Latest release packages absent from catalog: ' + ', '.join(sorted(upstream - listed)))
        if listed - upstream:
            notes.append('Catalog packages absent from latest release: ' + ', '.join(sorted(listed - upstream)))
    return notes


def check_link(url):
    headers = {'User-Agent': 'gimpplugins-release-review'}
    for method in ('HEAD', 'GET'):
        try:
            request = Request(url, headers=headers, method=method)
            with urlopen(request, timeout=10):
                return None
        except HTTPError as error:
            if method == 'HEAD' and error.code in (403, 404, 405, 410, 501):
                continue
            status = 'Broken' if error.code in (404, 410) else 'Check manually'
            return f'{status} (HTTP {error.code}): {url}'
        except (URLError, TimeoutError, ValueError) as error:
            return f'Check manually ({error}): {url}'


def main():
    plugins = json.loads((ROOT / 'data' / 'plugins.json').read_text(encoding='utf-8'))
    projects = {}
    links = set()
    for plugin in plugins:
        url = urlsplit(plugin['url'])
        repo = '/'.join(url.path.strip('/').split('/')[:2])
        if url.hostname == 'github.com' and re.fullmatch(r'[\w.-]+/[\w.-]+', repo):
            projects.setdefault(repo.lower(), []).append(plugin)
        links.add(plugin['dlUrl'].split('#', 1)[0])
        links.update(asset['url'] for asset in plugin.get('releaseAssets', []))
        if plugin.get('binaryUrl'):
            links.add(plugin['binaryUrl'])

    failures = []
    lines = [f'## Release review for {len(projects)} GitHub repositories',
             'Package differences are relative to catalog links. Confirm the OS and GIMP version before publishing.', '']
    with ThreadPoolExecutor(max_workers=4) as pool:
        metadata = pool.map(repository_metadata, projects)
        for repo, (info, release, error) in zip(projects, metadata):
            if error:
                failures.append(f'- Metadata unavailable for {repo}: {error}')
                continue
            license_id = (info.get('license') or {}).get('spdx_id')
            license_label = license_id if license_id and license_id != 'NOASSERTION' else 'unknown'
            latest = release['tag_name'] if release else 'no stable GitHub release'
            lines.append(f"- **{repo}** | {latest} | pushed {(info.get('pushed_at') or '')[:10]} | "
                         f"{info.get('stargazers_count', 0)} stars | license {license_label}")
            if info.get('archived'):
                lines.append('  - Upstream repository is archived.')
            for plugin in projects[repo]:
                if license_label != 'unknown' and plugin['lic'].removesuffix('-only') != license_label.removesuffix('-only'):
                    lines.append(f"  - {plugin['name']} license differs from catalog ({plugin['lic']}).")
                lines.extend(f"  - {plugin['name']}: {note}" for note in release_notes(plugin, release))
        link_findings = [result for result in pool.map(check_link, sorted(links)) if result]

    lines.extend(failures)
    lines.extend(['', f'## Download link checks for {len(links)} URLs', '',
                  *([f'- {finding}' for finding in link_findings] or ['All checked URLs responded successfully.'])])
    output = '\n'.join(lines) + '\n'
    if os.getenv('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'], 'a', encoding='utf-8') as summary:
            summary.write(output)
    print(output)
    return 1 if failures or any(finding.startswith('Broken') for finding in link_findings) else 0


if __name__ == '__main__':
    sys.exit(main())
