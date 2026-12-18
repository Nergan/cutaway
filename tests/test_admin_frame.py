from orchestrator.admin_frame import HOSTS, MONITOR, admin_document


def test_admin_frame_points_each_site_host_at_its_graph_card():
    page = admin_document()
    assert f"{MONITOR}?view=" in page
    assert "<h1" not in page
    assert '"nargan-projects.hf.space":"hf"' in page
    assert '"nargan.onrender.com":"render"' in page
    assert '"nargan.vercel.app":"vercel"' in page
    assert '"nergan.github.io":"pages"' in page
    assert '"naragan.gitlab.io":"glpages"' in page
    assert '"nargan.pages.dev":"nargan"' in page
    assert '"mitedj.pages.dev":"mitedj-pages"' in page
    assert '"nargan.tngl.sh":"tangled"' in page
    assert set(HOSTS) >= {
        "nargan-projects.hf.space",
        "nargan.onrender.com",
        "nargan.vercel.app",
        "nergan.github.io",
        "nargan.pages.dev",
        "mitedj.pages.dev",
    }
