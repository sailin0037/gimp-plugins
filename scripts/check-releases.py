"""Report new upstream releases for review before publishing download changes."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlsplit, unquote
from xml.etree import ElementTree
import json
import os
import re
import subprocess
import sys


def check_repo(repo):
    try:
        response = subprocess.run(
            ['curl', '--fail', '--silent', '--show-error', '--location', '--retry', '2',
             '--max-time', '20', f'https://github.com/{repo}/releases.atom'],
            capture_output=True, check=True,
        )
        root = ElementTree.fromstring(response.stdout)
        if root.tag != '{http://www.w3.org/2005/Atom}feed':
            raise ValueError('Expected Atom feed')
        releases = []
        for entry in root.findall('{*}entry'):
            link = entry.find('{*}link').attrib['href']
            if not link.lower().startswith(f'https://github.com/{repo}/releases/tag/'.lower()):
                raise ValueError('Unexpected release link')
            tag = unquote(link.split('/releases/tag/', 1)[1])
            if repo.lower() == 'beckettharriman/openfill' and not re.match(r'^v\d', tag):
                continue
            releases.append((link, entry.findtext('{*}updated')[:10]))
        return releases
    except (subprocess.CalledProcessError, ElementTree.ParseError, ValueError, AttributeError, KeyError, TypeError):
        return None


def main():
    catalog = Path(__file__).resolve().parents[1] / 'data' / 'plugins.json'
    projects = {}
    for plugin in json.loads(catalog.read_text(encoding='utf-8')):
        url = urlsplit(plugin['url'])
        if url.hostname == 'github.com':
            repo = '/'.join(url.path.strip('/').split('/')[:2])
            projects.setdefault(repo, []).append(plugin)

    report = []
    failures = []
    with ThreadPoolExecutor(max_workers=4) as pool:
        for repo, releases in zip(projects, pool.map(check_repo, projects)):
            if releases is None:
                failures.append(repo)
                continue
            if not releases:
                continue
            latest, changed = releases[0]
            for plugin in projects[repo]:
                sources = [plugin['dlUrl'], *(s['url'] for s in plugin.get('sources', []))]
                pinned = [url for url in sources if '/releases/tag/' in url]
                if latest in pinned or (not pinned and changed <= plugin['upd']):
                    continue
                report.append(f"- {plugin['name']} · {changed} · {latest}")
    lines = [f'## Release review · {len(projects)} GitHub repositories',
             'Feed changes may include prereleases or edited notes. Check the GIMP build before updating.', '',
             *(report or ['No new release candidates found in readable feeds.']),
             *(f'- Feed unavailable for {name}' for name in failures)]
    output = '\n'.join(lines) + '\n'
    print(output)
    if os.getenv('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'], 'a', encoding='utf-8') as summary:
            summary.write(output)
    return 1 if failures else 0


if __name__ == '__main__':
    sys.exit(main())
