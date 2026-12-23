from orchestrator.admin_frame import HOSTS
from orchestrator.first_party import FIRST_PARTY_HOSTS, is_first_party


def _scope(**headers: str) -> dict:
    return {
        "type": "http",
        "headers": [(name.encode("latin-1"), value.encode("latin-1")) for name, value in headers.items()],
    }


def test_first_party_hosts_match_the_published_site_list():
    assert FIRST_PARTY_HOSTS == frozenset(HOSTS)


def test_owner_sites_are_first_party():
    assert is_first_party(_scope(origin="https://mitedj.pages.dev"))
    assert is_first_party(_scope(origin="https://nargan.pages.dev"))
    assert is_first_party(_scope(origin="https://nergan.github.io"))
    assert is_first_party(_scope(origin="https://nargan.tngl.sh"))
    assert is_first_party(_scope(origin="https://naragan.gitlab.io"))
    assert is_first_party(_scope(origin="https://nargan.vercel.app"))
    assert is_first_party(_scope(origin="https://nargan.onrender.com"))
    assert is_first_party(_scope(origin="https://nargan-projects.hf.space"))
    assert is_first_party(_scope(referer="https://mitedj.pages.dev/shlapa"))
    assert is_first_party(_scope(referer="https://nargan-projects.hf.space/mitedj/room"))
    assert is_first_party(_scope(referer="https://huggingface.co/spaces/Nargan/projects"))
    assert is_first_party(_scope(**{"x-forwarded-host": "nargan.vercel.app"}))
    assert is_first_party(
        _scope(host="nargan-projects.hf.space", **{"sec-fetch-site": "same-origin"})
    )
    assert is_first_party(
        _scope(host="nargan-projects.hf.space", **{"sec-fetch-mode": "navigate"})
    )


def test_strangers_stay_on_the_request_rate_limit():
    assert not is_first_party(_scope())
    assert not is_first_party(_scope(host="nargan-projects.hf.space"))
    assert not is_first_party(_scope(**{"x-forwarded-host": "nargan-projects.hf.space"}))
    assert not is_first_party(_scope(origin="https://evil.example"))
    assert not is_first_party(
        _scope(origin="https://evil.example", referer="https://nargan-projects.hf.space/mitedj/")
    )
    assert not is_first_party(_scope(referer="https://evil.example/page"))
    assert not is_first_party(
        _scope(host="nargan-projects.hf.space", **{"sec-fetch-site": "cross-site"})
    )
