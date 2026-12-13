from concurrent.futures import ThreadPoolExecutor

from app.database import connect


def test_connection_can_be_used_by_separate_request_worker(tmp_path):
    connection = connect(str(tmp_path / "threaded.sqlite3"))
    try:
        with ThreadPoolExecutor(max_workers=1) as workers:
            result = workers.submit(
                lambda: connection.execute("SELECT 1").fetchone()[0]
            ).result()
        assert result == 1
    finally:
        connection.close()
